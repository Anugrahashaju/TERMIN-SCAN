import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { runLocalScan } from "@/lib/scanner";
import { buildCacheKey, lookupFinding } from "@/lib/nvd";

export const runtime = "nodejs";
export const maxDuration = 120;
export const dynamic = "force-dynamic";

const NVD_LOOKUP_BUDGET = 10;
const NVD_DELAY_MS = 450;
const CACHE_MAX_AGE_DAYS = 30;

function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}

function isFreshCacheRow(row) {
  if (!row?.cached_at) return false;
  const cachedAt = new Date(row.cached_at).getTime();
  if (Number.isNaN(cachedAt)) return false;
  return Date.now() - cachedAt < CACHE_MAX_AGE_DAYS * 24 * 60 * 60 * 1000;
}

export async function POST(request) {
  let requestedTarget = "";
  try {
    const body = await request.json();
    requestedTarget = typeof body?.target === "string" ? body.target : "";
  } catch {
    requestedTarget = "";
  }

  const supabase = await createClient();

  if (!supabase) {
    return NextResponse.json(
      {
        error:
          "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_ANON_KEY to .env.local.",
      },
      { status: 503 }
    );
  }

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const scanResult = await runLocalScan({ target: requestedTarget });

  if (!scanResult.ok) {
    return NextResponse.json(
      {
        error: scanResult.error,
        lines: scanResult.lines,
      },
      { status: 403 }
    );
  }

  const { targets, findings: rawFindings, lines } = scanResult;

  const memo = new Map();
  let nvdCalls = 0;

  async function enrich(service, version) {
    const key = buildCacheKey(service, version) || `${service}|${(version || "").slice(0, 160)}`;
    if (memo.has(key)) return memo.get(key);

    try {
      const { data: cached } = await supabase
        .from("cve_cache")
        .select("query_key, cpe_name, cve_id, description, cvss_score, severity, cached_at")
        .eq("query_key", key)
        .maybeSingle();

      if (cached && isFreshCacheRow(cached)) {
        const cachedResult = {
          cache_key: key,
          cpe_name: cached.cpe_name || null,
          cve_id: cached.cve_id || null,
          description: cached.description || null,
          cvss_score: Number(cached.cvss_score || 0),
          severity: cached.severity || "Low",
          cache_hit: true,
        };
        memo.set(key, cachedResult);
        return cachedResult;
      }
    } catch {
      // Ignore cache read failures on older schemas and continue with live NVD data.
    }

    if (nvdCalls >= NVD_LOOKUP_BUDGET) {
      const v = {
        cache_key: key,
        cpe_name: null,
        cve_id: null,
        description: null,
        cvss_score: 0,
        severity: "Low",
      };
      memo.set(key, v);
      return v;
    }
    nvdCalls += 1;
    await sleep(NVD_DELAY_MS);
    const nvd = {
      ...(await lookupFinding(service, version)),
      cache_key: key,
    };

    try {
      await supabase.from("cve_cache").upsert(
        {
          query_key: key,
          cpe_name: nvd.cpe_name,
          cve_id: nvd.cve_id,
          description: nvd.description || "",
          cvss_score: nvd.cvss_score || 0,
          severity: nvd.severity || "Low",
          cached_at: new Date().toISOString(),
        },
        { onConflict: "query_key" }
      );
    } catch {
      // Ignore cache write failures on older schemas and continue with the scan result.
    }

    memo.set(key, nvd);
    return nvd;
  }

  const enriched = [];
  for (const f of rawFindings) {
    const nvd = await enrich(f.service, f.version);
    enriched.push({
      host: f.host,
      port: f.port,
      service: f.service,
      version: f.version || null,
      cpe_name: nvd.cpe_name || null,
      cvss_score: Number(nvd.cvss_score || 0),
      severity: nvd.severity || "Low",
      cve_id: nvd.cve_id,
      cache_hit: Boolean(nvd.cache_hit),
    });
  }

  const targetIp = targets.join(", ").slice(0, 500);
  const { data: scanRow, error: scanErr } = await supabase
    .from("scans")
    .insert({ user_id: user.id, target_ip: targetIp })
    .select("id")
    .single();

  if (scanErr || !scanRow) {
    return NextResponse.json(
      { error: scanErr?.message || "Failed to save scan" },
      { status: 500 }
    );
  }

  if (enriched.length) {
    const rows = enriched.map((e) => ({
      scan_id: scanRow.id,
      port: e.port,
      service: e.host ? `${e.host}:${e.service}` : e.service,
      version: e.version,
      severity: e.severity,
      cve_id: e.cve_id,
    }));

    const { error: insErr } = await supabase.from("findings").insert(rows);
    if (insErr) {
      await supabase.from("scans").delete().eq("id", scanRow.id);
      return NextResponse.json(
        { error: insErr.message || "Failed to save findings" },
        { status: 500 }
      );
    }
  }

  const outLines = [
    ...lines,
    `[✓] Scan persisted · id ${scanRow.id}`,
  ];

  return NextResponse.json({
    scanId: scanRow.id,
    targets,
    findings: enriched,
    lines: outLines,
  });
}
