import Link from "next/link";
import { notFound } from "next/navigation";
import { ShieldCheck, Globe2 } from "lucide-react";
import { createAdminClient } from "@/lib/supabase/admin";

export const metadata = {
  title: "Shared report",
};

function variantClass(severity) {
  if (severity === "Critical") return "text-rose-300 border-rose-400/20 bg-rose-950/20";
  if (severity === "High") return "text-amber-200 border-amber-400/20 bg-amber-950/20";
  if (severity === "Medium") return "text-yellow-200 border-yellow-400/20 bg-yellow-950/20";
  return "text-sky-200 border-sky-400/20 bg-sky-950/20";
}

export default async function SharedScanPage({ params }) {
  const admin = createAdminClient();
  if (!admin) {
    notFound();
  }

  const scanId = params?.scanId;
  const { data: scan } = await admin
    .from("scans")
    .select("id, target_ip, agent_id, created_at, share_enabled")
    .eq("id", scanId)
    .eq("share_enabled", true)
    .maybeSingle();

  if (!scan) {
    notFound();
  }

  const { data: findings } = await admin
    .from("findings")
    .select("port, service, version, severity, cve_id, description, cvss_score")
    .eq("scan_id", scan.id)
    .order("port", { ascending: true });

  return (
    <div className="min-h-screen bg-black px-4 py-8 text-white sm:px-6">
      <div className="mx-auto max-w-5xl">
        <header className="rounded-2xl border border-[#00FF41]/18 bg-[#031108] p-6 shadow-[0_0_35px_rgba(0,255,65,0.05)]">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.28em] text-[#00FF41]/65">
                TerminScan shared report
              </p>
              <h1 className="mt-3 text-3xl font-semibold text-white">
                Read-only vulnerability audit
              </h1>
            </div>
            <div className="rounded-full border border-[#00FF41]/20 bg-black/40 px-4 py-2 font-mono text-xs uppercase tracking-[0.2em] text-[#00FF41]">
              <Globe2 className="mr-2 inline h-3.5 w-3.5" />
              Shared link
            </div>
          </div>

          <div className="mt-6 grid gap-3 sm:grid-cols-3">
            <div className="rounded-xl border border-white/5 bg-black/25 p-4">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-500">
                Targets
              </p>
              <p className="mt-2 text-sm text-zinc-100">{scan.target_ip}</p>
            </div>
            <div className="rounded-xl border border-white/5 bg-black/25 p-4">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-500">
                Agent
              </p>
              <p className="mt-2 text-sm text-zinc-100">{scan.agent_id}</p>
            </div>
            <div className="rounded-xl border border-white/5 bg-black/25 p-4">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-zinc-500">
                Created
              </p>
              <p className="mt-2 text-sm text-zinc-100">
                {new Date(scan.created_at).toLocaleString()}
              </p>
            </div>
          </div>
        </header>

        <main className="mt-6 space-y-4">
          {(findings || []).length ? (
            findings.map((finding, index) => (
              <article
                key={`${finding.cve_id || "finding"}-${index}`}
                className={`rounded-2xl border p-5 ${variantClass(finding.severity)}`}
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="font-mono text-xs uppercase tracking-[0.2em] opacity-80">
                      {finding.severity}
                    </p>
                    <h2 className="mt-2 text-lg font-semibold text-white">
                      {finding.service} : {finding.port}
                    </h2>
                    <p className="mt-2 text-sm text-zinc-200/85">
                      {finding.cve_id || "No CVE ID"} {finding.cvss_score ? `| CVSS ${Number(finding.cvss_score).toFixed(1)}` : ""}
                    </p>
                  </div>
                  <div className="rounded-full border border-white/10 bg-black/30 px-3 py-1 font-mono text-xs uppercase tracking-[0.18em] text-white/75">
                    {finding.version || "Unknown version"}
                  </div>
                </div>
                <p className="mt-4 text-sm leading-7 text-zinc-100/85">
                  {finding.description || "No description was stored for this finding."}
                </p>
              </article>
            ))
          ) : (
            <div className="rounded-2xl border border-white/10 bg-black/30 p-6 text-zinc-300">
              This shared scan does not have stored CVE findings yet.
            </div>
          )}
        </main>

        <footer className="mt-8 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/5 bg-black/20 px-5 py-4 text-sm text-zinc-400">
          <span className="inline-flex items-center gap-2">
            <ShieldCheck className="h-4 w-4 text-[#00FF41]" />
            This page is read-only and does not expose the owner&apos;s account settings.
          </span>
          <Link href="/" className="font-mono text-xs uppercase tracking-[0.18em] text-[#00FF41]">
            Open TerminScan
          </Link>
        </footer>
      </div>
    </div>
  );
}
