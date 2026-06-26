import { getMockVulnerabilities } from "./mock-vulns";

const NVD_CVE_BASE = "https://services.nvd.nist.gov/rest/json/cves/2.0";
const NVD_CPE_BASE = "https://services.nvd.nist.gov/rest/json/cpes/2.0";

function getNvdHeaders() {
  const apiKey = process.env.NVD_API_KEY || "";
  return apiKey ? { apiKey } : {};
}

function normalizeKeywordPart(value) {
  return String(value || "")
    .replace(/[_:/]/g, " ")
    .replace(/[^\w.\- ]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function extractVersionCandidate(value) {
  const match = String(value || "").match(/\d+(?:\.\d+){1,3}/);
  return match ? match[0] : "";
}

function buildLookupKeyword(service, version) {
  const keyword = [normalizeKeywordPart(service), normalizeKeywordPart(version)]
    .filter(Boolean)
    .join(" ")
    .trim()
    .slice(0, 160);

  return keyword;
}

export function buildCacheKey(service, version) {
  return buildLookupKeyword(service, version).toLowerCase();
}

function parseCvss(vuln) {
  const metrics = vuln.metrics || {};
  const v31 = metrics.cvssMetricV31?.[0]?.cvssData;
  const v30 = metrics.cvssMetricV30?.[0]?.cvssData;
  const v2 = metrics.cvssMetricV2?.[0]?.cvssData;
  const base = v31?.baseScore ?? v30?.baseScore ?? v2?.baseScore;
  if (base == null) return null;
  return Number(base);
}

export function scoreToSeverity(score) {
  const value = Number(score || 0);
  if (value >= 9.0) return "Critical";
  if (value >= 7.0) return "High";
  if (value >= 4.0) return "Medium";
  return "Low";
}

function pickCveId(vuln) {
  return vuln.id || null;
}

function pickDescription(vuln) {
  const list = vuln.descriptions || [];
  const english = list.find((item) => item.lang === "en");
  return (english || list[0])?.value?.slice(0, 2000) || "";
}

async function fetchJson(url) {
  const response = await fetch(url, {
    headers: getNvdHeaders(),
    cache: "no-store",
  });

  if (!response.ok) {
    return { error: `NVD ${response.status}`, json: null };
  }

  const json = await response.json();
  return { error: null, json };
}

export async function searchNvd(keyword) {
  const q = buildLookupKeyword(keyword, "");
  if (!q) return { error: null, results: [] };

  const params = new URLSearchParams({
    keywordSearch: q,
    resultsPerPage: "10",
  });

  const { error, json } = await fetchJson(`${NVD_CVE_BASE}?${params}`);
  if (error || !json) {
    return { error: error || "NVD lookup failed", results: [] };
  }

  const vulnerabilities = json.vulnerabilities || [];
  const results = vulnerabilities
    .map((wrap) => wrap.cve)
    .filter(Boolean)
    .map((vuln) => {
      const score = parseCvss(vuln);
      return {
        cve_id: pickCveId(vuln),
        description: pickDescription(vuln),
        cvss_score: score,
        severity: scoreToSeverity(score),
      };
    });

  return { error: null, results };
}

async function searchCpeMatches(service, version) {
  const keyword = buildLookupKeyword(service, version);
  if (!keyword) {
    return { error: null, cpeName: null };
  }

  const params = new URLSearchParams({
    keywordSearch: keyword,
    resultsPerPage: "10",
  });

  const { error, json } = await fetchJson(`${NVD_CPE_BASE}?${params}`);
  if (error || !json) {
    return { error: error || "NVD CPE lookup failed", cpeName: null };
  }

  const products = json.products || [];
  const versionHint = extractVersionCandidate(version) || extractVersionCandidate(service);

  const candidates = products
    .map((item) => item?.cpe)
    .filter(Boolean)
    .map((cpe) => cpe.cpeName)
    .filter(Boolean)
    .filter((cpeName) => cpeName.startsWith("cpe:2.3:a:"));

  if (!candidates.length) {
    return { error: null, cpeName: null };
  }

  const exactVersion = versionHint
    ? candidates.find((cpeName) => cpeName.includes(`:${versionHint}:`))
    : null;

  return { error: null, cpeName: exactVersion || candidates[0] };
}

async function searchCvesByCpe(cpeName) {
  if (!cpeName) {
    return { error: null, results: [] };
  }

  const params = new URLSearchParams({
    cpeName,
    resultsPerPage: "20",
  });

  const { error, json } = await fetchJson(`${NVD_CVE_BASE}?${params}`);
  if (error || !json) {
    return { error: error || "NVD CVE lookup failed", results: [] };
  }

  const vulnerabilities = json.vulnerabilities || [];
  const results = vulnerabilities
    .map((wrap) => wrap.cve)
    .filter(Boolean)
    .map((vuln) => {
      const score = parseCvss(vuln);
      return {
        cve_id: pickCveId(vuln),
        description: pickDescription(vuln),
        cvss_score: score,
        severity: scoreToSeverity(score),
      };
    })
    .sort((a, b) => (b.cvss_score || 0) - (a.cvss_score || 0));

  return { error: null, results };
}

export async function lookupFinding(service, version) {
  const result = await lookupVulnerabilities(service, version);
  return {
    cache_key: result.cache_key,
    cpe_name: result.cpe_name,
    ...(result.vulnerabilities[0] || {
      cve_id: null,
      description: result.error || null,
      cvss_score: 0,
      severity: "Low",
    }),
  };
}

export async function lookupVulnerabilities(service, version) {
  const cacheKey = buildCacheKey(service, version);
  if (!cacheKey) {
    return {
      cache_key: "",
      cpe_name: null,
      vulnerabilities: [],
      source: "none",
      error: null,
    };
  }

  const mockRows = getMockVulnerabilities(service, version);
  const fallbackRows = mockRows.map((row) => ({
    cve_id: row.cve_id,
    description: row.description,
    cvss_score: row.cvss_score,
    severity: scoreToSeverity(row.cvss_score),
  }));

  if (!process.env.NVD_API_KEY) {
    return {
      cache_key: cacheKey,
      cpe_name: mockRows[0]?.cpe_name || null,
      vulnerabilities: fallbackRows,
      source: "mock",
      error: fallbackRows.length ? null : "NVD API key is missing.",
    };
  }

  const cpeMatch = await searchCpeMatches(service, version);
  if (cpeMatch.cpeName) {
    const byCpe = await searchCvesByCpe(cpeMatch.cpeName);
    if (byCpe.results.length) {
      return {
        cache_key: cacheKey,
        cpe_name: cpeMatch.cpeName,
        vulnerabilities: byCpe.results.slice(0, 3),
        source: "nvd",
        error: null,
      };
    }
  }

  const fallback = await searchNvd([service, version].filter(Boolean).join(" "));
  if (fallback.results.length) {
    return {
      cache_key: cacheKey,
      cpe_name: cpeMatch.cpeName,
      vulnerabilities: fallback.results.slice(0, 3),
      source: "keyword",
      error: null,
    };
  }

  return {
    cache_key: cacheKey,
    cpe_name: cpeMatch.cpeName,
    vulnerabilities: fallbackRows,
    source: fallbackRows.length ? "mock" : "none",
    error: cpeMatch.error || fallback.error || null,
  };
}
