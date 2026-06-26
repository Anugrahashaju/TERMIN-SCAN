import { buildCacheKey, lookupVulnerabilities, scoreToSeverity } from "@/lib/nvd";
import {
  sanitizeAgentId,
  sanitizeOptionalText,
  sanitizePort,
  sanitizeScore,
  sanitizeText,
} from "@/lib/security";

const NVD_LOOKUP_BUDGET = 10;
const NVD_DELAY_MS = 450;
const CACHE_MAX_AGE_DAYS = 30;

function sleep(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function isFreshCacheRow(row) {
  if (!row?.cached_at) return false;
  const cachedAt = new Date(row.cached_at).getTime();
  if (Number.isNaN(cachedAt)) return false;
  return Date.now() - cachedAt < CACHE_MAX_AGE_DAYS * 24 * 60 * 60 * 1000;
}

export function sanitizeAgentFinding(row) {
  const port = sanitizePort(row?.port);
  if (!port) return null;

  return {
    host: sanitizeOptionalText(row?.host, 64),
    port,
    service: sanitizeText(row?.service || "tcp", 80) || "tcp",
    version: sanitizeOptionalText(row?.version, 256),
    banner: sanitizeOptionalText(row?.banner, 512),
  };
}

export async function enrichFindings({
  supabase,
  rawFindings,
  onAnalysis,
}) {
  const memo = new Map();
  let nvdCalls = 0;
  const enriched = [];
  const analysis = [];

  async function enrich(service, version) {
    const key =
      buildCacheKey(service, version) || `${service}|${(version || "").slice(0, 160)}`;
    if (memo.has(key)) return memo.get(key);

    try {
      const { data: cached } = await supabase
        .from("cve_cache")
        .select(
          "query_key, cpe_name, cve_id, description, cvss_score, severity, cached_at, payload"
        )
        .eq("query_key", key)
        .maybeSingle();

      if (cached && isFreshCacheRow(cached)) {
        const cachedResult = {
          cache_key: key,
          cpe_name: cached.cpe_name || null,
          vulnerabilities: Array.isArray(cached.payload)
            ? cached.payload
            : cached.cve_id
              ? [
                  {
                    cve_id: cached.cve_id || null,
                    description: cached.description || null,
                    cvss_score: Number(cached.cvss_score || 0),
                    severity: cached.severity || "Low",
                  },
                ]
              : [],
          cache_hit: true,
          source: "cache",
        };
        memo.set(key, cachedResult);
        return cachedResult;
      }
    } catch {
      // Continue with a live lookup if cache reads fail on an older schema.
    }

    if (nvdCalls >= NVD_LOOKUP_BUDGET) {
      const budgetResult = {
        cache_key: key,
        cpe_name: null,
        vulnerabilities: [],
        cache_hit: false,
        source: "budget",
      };
      memo.set(key, budgetResult);
      return budgetResult;
    }

    nvdCalls += 1;
    await sleep(NVD_DELAY_MS);

    const liveResult = {
      ...(await lookupVulnerabilities(service, version)),
      cache_key: key,
      cache_hit: false,
    };

    try {
      const top = liveResult.vulnerabilities[0] || {};
      await supabase.from("cve_cache").upsert(
        {
          query_key: key,
          cpe_name: liveResult.cpe_name,
          cve_id: top.cve_id || null,
          description: top.description || "",
          cvss_score: top.cvss_score || 0,
          severity: top.severity || "Low",
          cached_at: new Date().toISOString(),
          payload: liveResult.vulnerabilities,
        },
        { onConflict: "query_key" }
      );
    } catch {
      // Continue even if cache writes fail; the scan itself remains usable.
    }

    memo.set(key, liveResult);
    return liveResult;
  }

  for (const finding of rawFindings) {
    const vulnGroup = await enrich(finding.service, finding.version);
    const vulnerabilities = vulnGroup.vulnerabilities || [];
    const analysisRow = {
      host: finding.host,
      port: finding.port,
      service: finding.service,
      version: finding.version || null,
      label: `${finding.service} ${finding.version || ""}`.trim(),
      source: vulnGroup.source || "nvd",
      cache_hit: Boolean(vulnGroup.cache_hit),
      count: vulnerabilities.length,
      vulnerabilities,
    };

    analysis.push(analysisRow);
    if (typeof onAnalysis === "function") {
      await onAnalysis(analysisRow);
    }

    for (const item of vulnerabilities) {
      enriched.push({
        host: finding.host,
        port: finding.port,
        service: finding.service,
        version: finding.version || null,
        cpe_name: vulnGroup.cpe_name || null,
        cvss_score: sanitizeScore(item.cvss_score),
        severity: item.severity || scoreToSeverity(item.cvss_score),
        cve_id: item.cve_id || null,
        description: item.description || "",
        cache_hit: Boolean(vulnGroup.cache_hit),
      });
    }
  }

  return {
    enriched,
    analysis,
  };
}

export async function persistScanRecord({
  supabase,
  userId,
  agentId,
  targetIp,
  rawFindings,
  onAnalysis,
}) {
  const cleanFindings = rawFindings.map(sanitizeAgentFinding).filter(Boolean);
  const { enriched, analysis } = await enrichFindings({
    supabase,
    rawFindings: cleanFindings,
    onAnalysis,
  });

  const safeTargetIp = sanitizeText(targetIp || "127.0.0.1", 500) || "127.0.0.1";
  const safeAgentId = sanitizeAgentId(agentId) || "browser-local";

  const { data: scanRow, error: scanError } = await supabase
    .from("scans")
    .insert({
      user_id: userId,
      agent_id: safeAgentId,
      target_ip: safeTargetIp,
    })
    .select("id, user_id, agent_id, target_ip, created_at, share_enabled")
    .single();

  if (scanError || !scanRow) {
    throw new Error(scanError?.message || "Failed to save scan");
  }

  if (enriched.length) {
    const rows = enriched.map((row) => ({
      scan_id: scanRow.id,
      port: row.port,
      service: row.host ? `${row.host}:${row.service}` : row.service,
      version: row.version,
      severity: row.severity,
      cve_id: row.cve_id,
      description: row.description,
      cvss_score: row.cvss_score,
    }));

    const { error: findingsError } = await supabase.from("findings").insert(rows);
    if (findingsError) {
      await supabase.from("scans").delete().eq("id", scanRow.id);
      throw new Error(
        findingsError.message ||
          "Failed to save findings. Rerun supabase/schema.sql if you changed the schema."
      );
    }
  }

  return {
    scan: scanRow,
    enriched,
    analysis,
    rawFindings: cleanFindings,
  };
}
