import { NextResponse } from "next/server";
import { createClient } from "@/lib/supabase/server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const supabase = await createClient();

  if (!supabase) {
    return NextResponse.json(
      {
        error:
          "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and a public Supabase key to .env.local.",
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

  const { data: latestScan, error: scanError } = await supabase
    .from("scans")
    .select("id, target_ip, created_at")
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (scanError) {
    return NextResponse.json({ error: scanError.message }, { status: 500 });
  }

  if (!latestScan) {
    return NextResponse.json(
      { error: "No scans available to export yet." },
      { status: 404 }
    );
  }

  const { data: findings, error: findingsError } = await supabase
    .from("findings")
    .select("port, service, version, severity, cve_id, description, cvss_score")
    .eq("scan_id", latestScan.id)
    .order("port", { ascending: true });

  if (findingsError) {
    return NextResponse.json({ error: findingsError.message }, { status: 500 });
  }

  const cveIds = [...new Set((findings || []).map((row) => row.cve_id).filter(Boolean))];
  let cacheRows = [];

  if (cveIds.length) {
    const { data: cache, error: cacheError } = await supabase
      .from("cve_cache")
      .select("cve_id, description, cvss_score")
      .in("cve_id", cveIds);

    if (cacheError) {
      return NextResponse.json({ error: cacheError.message }, { status: 500 });
    }

    cacheRows = cache || [];
  }

  const cacheMap = new Map(cacheRows.map((row) => [row.cve_id, row]));
  const report = {
    generated_at: new Date().toISOString(),
    owner_user_id: user.id,
    scan: latestScan,
    findings: (findings || []).map((row) => ({
      ...row,
      description: row.description || cacheMap.get(row.cve_id)?.description || "",
      cvss_score:
        row.cvss_score ?? cacheMap.get(row.cve_id)?.cvss_score ?? null,
      cve: row.cve_id ? cacheMap.get(row.cve_id) || null : null,
    })),
  };

  return NextResponse.json(report, {
    headers: {
      "Content-Disposition": `attachment; filename="terminscan-report-${latestScan.id}.json"`,
    },
  });
}
