"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Copy, Download, Globe2, KeyRound, LoaderCircle, MonitorSmartphone, ShieldCheck } from "lucide-react";

function fmtDate(value) {
  if (!value) return "Never";
  try {
    return new Date(value).toLocaleString();
  } catch {
    return String(value);
  }
}

export default function SettingsConsole({
  email,
  initialAgents = [],
  initialScans = [],
}) {
  const [agents, setAgents] = useState(initialAgents);
  const [scans, setScans] = useState(initialScans);
  const [pendingKey, setPendingKey] = useState("");
  const [pendingAgent, setPendingAgent] = useState(null);
  const [busyKey, setBusyKey] = useState(false);
  const [busyShareId, setBusyShareId] = useState("");
  const [status, setStatus] = useState("");
  const [shareBase, setShareBase] = useState("");

  useEffect(() => {
    if (typeof window === "undefined") return "";
    setShareBase(window.location.origin);
  }, []);

  async function copy(text) {
    if (!text) return;
    try {
      await navigator.clipboard.writeText(text);
      setStatus("Copied to clipboard.");
    } catch {
      setStatus("Copy failed. Select and copy the text manually.");
    }
  }

  async function generateAgentKey() {
    setBusyKey(true);
    setStatus("");
    try {
      const res = await fetch("/api/settings/agent-key", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ label: `Remote agent ${agents.length + 1}` }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus(json.error || "Could not generate an agent key.");
        return;
      }

      setPendingKey(json.agentKey || "");
      setPendingAgent(json.agent || null);
      if (json.agent) {
        setAgents((prev) => [json.agent, ...prev]);
      }
      setStatus("New agent key generated. Save it now because it is shown only once.");
    } catch (error) {
      setStatus(error?.message || "Could not generate an agent key.");
    } finally {
      setBusyKey(false);
    }
  }

  async function toggleShare(scanId, nextValue) {
    setBusyShareId(scanId);
    setStatus("");
    try {
      const res = await fetch(`/api/share/${scanId}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ share: nextValue }),
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        setStatus(json.error || "Could not update the share state.");
        return;
      }

      setScans((prev) =>
        prev.map((scan) =>
          scan.id === scanId
            ? {
                ...scan,
                share_enabled: nextValue,
                share_url: json.shareUrl || null,
              }
            : scan
        )
      );
      setStatus(nextValue ? "Share link enabled." : "Share link disabled.");
    } catch (error) {
      setStatus(error?.message || "Could not update the share state.");
    } finally {
      setBusyShareId("");
    }
  }

  const ingestEndpoint = shareBase
    ? `${shareBase}/api/ingest`
    : "https://your-app.example.com/api/ingest";
  const desktopSnippet = `npm install
npm run desktop:dev
npm run desktop:pack

Desktop client config:
AGENT_KEY=${pendingKey || "paste-generated-key-here"}
AGENT_ID=${pendingAgent?.agent_id || "my-laptop"}
INGEST_ENDPOINT=${ingestEndpoint}`;

  return (
    <div className="space-y-6">
      <div className="rounded-2xl border border-[#00FF41]/20 bg-[#041109] p-6 shadow-[0_0_40px_rgba(0,255,65,0.06)]">
        <p className="font-mono text-xs uppercase tracking-[0.3em] text-[#00FF41]/60">
          Multi-tenant settings
        </p>
        <h1 className="mt-3 text-3xl font-semibold text-white">Remote agents and share links</h1>
        <p className="mt-3 max-w-3xl text-sm leading-7 text-[#9deab2]">
          This dashboard is backed by one shared Supabase project. Your session and Row Level
          Security keep each user&apos;s data isolated, while the remote agent keys below let
          downloaded local agents upload scans from each user&apos;s own machine safely.
        </p>
        <div className="mt-4 rounded-xl border border-[#00FF41]/15 bg-black/30 px-4 py-3 font-mono text-sm text-[#00FF41]">
          Signed in as {email || "unknown user"}
        </div>
      </div>

      <div className="grid gap-6 xl:grid-cols-[1.05fr_0.95fr]">
        <section className="rounded-2xl border border-[#00FF41]/18 bg-[#031108] p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.24em] text-[#00FF41]/65">
                Agent keys
              </p>
              <h2 className="mt-2 text-xl font-semibold text-white">
                Generate credentials for remote scan uploads
              </h2>
            </div>
            <button
              type="button"
              onClick={generateAgentKey}
              disabled={busyKey}
              className="inline-flex items-center gap-2 rounded-lg bg-[#00FF41] px-4 py-2 font-mono text-xs uppercase tracking-[0.2em] text-black disabled:opacity-70"
            >
              {busyKey ? <LoaderCircle className="h-4 w-4 animate-spin" /> : <KeyRound className="h-4 w-4" />}
              Generate key
            </button>
          </div>

          {pendingKey ? (
            <div className="mt-5 rounded-xl border border-amber-400/25 bg-amber-950/20 p-4">
              <p className="font-mono text-xs uppercase tracking-[0.2em] text-amber-200/80">
                Save this now
              </p>
              <p className="mt-2 text-sm leading-6 text-amber-50/85">
                This raw key is only shown once. Keep it in a password manager or an
                environment file on the machine that will run the remote agent.
              </p>
              <div className="mt-4 rounded-lg border border-amber-300/15 bg-black/40 p-3 font-mono text-sm text-amber-100 break-all">
                {pendingKey}
              </div>
              <div className="mt-3 flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() => copy(pendingKey)}
                  className="inline-flex items-center gap-2 rounded-lg border border-amber-300/25 px-3 py-2 font-mono text-xs uppercase tracking-[0.18em] text-amber-100"
                >
                  <Copy className="h-3.5 w-3.5" />
                  Copy key
                </button>
                {pendingAgent?.agent_id ? (
                  <button
                    type="button"
                    onClick={() => copy(pendingAgent.agent_id)}
                    className="inline-flex items-center gap-2 rounded-lg border border-amber-300/25 px-3 py-2 font-mono text-xs uppercase tracking-[0.18em] text-amber-100"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy agent id
                  </button>
                ) : null}
              </div>
            </div>
          ) : null}

          <div className="mt-6 rounded-xl border border-cyan-500/20 bg-cyan-950/10 p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-300/80">
                  Desktop client
                </p>
                <p className="mt-2 text-sm leading-6 text-cyan-100/80">
                  TerminScan Desktop is the downloadable GUI client for end users. It runs the
                  scan on their own machine, enforces private-target rules locally, and uploads
                  the result into this hosted dashboard with the agent key you generate here.
                </p>
              </div>
              <div className="inline-flex items-center gap-2 rounded-lg border border-cyan-300/25 px-4 py-2 font-mono text-xs uppercase tracking-[0.18em] text-cyan-100">
                <MonitorSmartphone className="h-4 w-4" />
                Package from desktop-client
              </div>
            </div>
            <pre className="mt-4 overflow-x-auto rounded-lg border border-cyan-400/10 bg-black/40 p-4 text-xs leading-7 text-cyan-100">
              {desktopSnippet}
            </pre>
            <div className="mt-3 flex flex-wrap gap-3">
              <Link
                href="/download"
                className="inline-flex items-center gap-2 rounded-lg border border-cyan-300/20 px-3 py-2 font-mono text-xs uppercase tracking-[0.18em] text-cyan-100"
              >
                <Download className="h-3.5 w-3.5" />
                Desktop download guide
              </Link>
              <button
                type="button"
                onClick={() =>
                  copy(
                    ingestEndpoint
                  )
                }
                className="inline-flex items-center gap-2 rounded-lg border border-cyan-300/20 px-3 py-2 font-mono text-xs uppercase tracking-[0.18em] text-cyan-100"
              >
                <Copy className="h-3.5 w-3.5" />
                Copy ingest URL
              </button>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            {agents.length ? (
              agents.map((agent) => (
                <div
                  key={agent.id}
                  className="rounded-xl border border-white/5 bg-black/25 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-mono text-sm text-white">{agent.label}</p>
                      <p className="mt-1 font-mono text-xs text-[#00FF41]/70">
                        {agent.agent_id}
                      </p>
                    </div>
                    <div className="text-right text-xs text-zinc-400">
                      <p>Created {fmtDate(agent.created_at)}</p>
                      <p>Last used {fmtDate(agent.last_used_at)}</p>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-white/5 bg-black/25 p-4 text-sm text-zinc-400">
                No agent keys yet. Generate one to connect your first remote machine.
              </div>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-[#00FF41]/18 bg-[#031108] p-6">
          <div className="flex items-start gap-3">
            <div className="rounded-xl bg-[#00FF41]/10 p-2 text-[#00FF41]">
              <Globe2 className="h-5 w-5" />
            </div>
            <div>
              <p className="font-mono text-xs uppercase tracking-[0.24em] text-[#00FF41]/65">
                Shareable reports
              </p>
              <h2 className="mt-2 text-xl font-semibold text-white">
                Toggle public read-only links per scan
              </h2>
              <p className="mt-2 text-sm leading-6 text-[#9deab2]">
                Enable sharing only for reports you want others to read. Shared links expose a
                single audit report without login and without your private account settings.
              </p>
            </div>
          </div>

          <div className="mt-6 space-y-3">
            {scans.length ? (
              scans.map((scan) => (
                <div
                  key={scan.id}
                  className="rounded-xl border border-white/5 bg-black/25 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <p className="font-mono text-sm text-white">{scan.target_ip}</p>
                      <p className="mt-1 text-xs text-zinc-400">
                        {fmtDate(scan.created_at)} | agent {scan.agent_id || "browser-local"}
                      </p>
                    </div>
                    <button
                      type="button"
                      disabled={busyShareId === scan.id}
                      onClick={() => toggleShare(scan.id, !scan.share_enabled)}
                      className={`inline-flex items-center gap-2 rounded-lg px-3 py-2 font-mono text-xs uppercase tracking-[0.18em] ${
                        scan.share_enabled
                          ? "border border-rose-400/30 text-rose-200"
                          : "border border-[#00FF41]/30 text-[#00FF41]"
                      }`}
                    >
                      {busyShareId === scan.id ? (
                        <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                      ) : (
                        <ShieldCheck className="h-3.5 w-3.5" />
                      )}
                      {scan.share_enabled ? "Disable" : "Enable"} share
                    </button>
                  </div>

                  {scan.share_enabled ? (
                    <div className="mt-3 rounded-lg border border-[#00FF41]/15 bg-black/35 p-3">
                      <p className="font-mono text-xs text-[#00FF41]/70">
                        {scan.share_url || `${shareBase}/share/${scan.id}`}
                      </p>
                      <div className="mt-3 flex flex-wrap gap-3">
                        <button
                          type="button"
                          onClick={() => copy(scan.share_url || `${shareBase}/share/${scan.id}`)}
                          className="inline-flex items-center gap-2 rounded-lg border border-[#00FF41]/20 px-3 py-2 font-mono text-xs uppercase tracking-[0.18em] text-[#00FF41]"
                        >
                          <Copy className="h-3.5 w-3.5" />
                          Copy link
                        </button>
                        <a
                          href={scan.share_url || `/share/${scan.id}`}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-3 py-2 font-mono text-xs uppercase tracking-[0.18em] text-zinc-200"
                        >
                          <Globe2 className="h-3.5 w-3.5" />
                          Open share view
                        </a>
                      </div>
                    </div>
                  ) : null}
                </div>
              ))
            ) : (
              <div className="rounded-xl border border-white/5 bg-black/25 p-4 text-sm text-zinc-400">
                No scans yet. Run a browser scan or upload one from a remote agent first.
              </div>
            )}
          </div>
        </section>
      </div>

      {status ? (
        <div className="rounded-xl border border-[#00FF41]/18 bg-[#021108] px-4 py-3 text-sm text-[#9deab2]">
          {status}
        </div>
      ) : null}
    </div>
  );
}
