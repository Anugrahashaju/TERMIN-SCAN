"use client";

import { useCallback, useMemo, useState } from "react";
import { createClient } from "@/lib/supabase/client";

const AGREEMENT_KEY = "terminscan_ethical_agree_v1";
const REQUIRED_PHRASE = "I AGREE";

function uid() {
  return `ln-${Date.now()}-${Math.random().toString(16).slice(2)}`;
}

function splitCommand(line) {
  const t = line.trim();
  if (!t) return { name: "", args: [] };
  const parts = t.split(/\s+/);
  return { name: parts[0].toLowerCase(), args: parts.slice(1) };
}

function formatTerminalError(message) {
  const text = String(message || "Unknown error");

  if (text.includes("public.scans")) {
    return "Supabase tables are missing. Run the SQL from supabase/schema.sql in the Supabase SQL Editor.";
  }

  if (text.includes("Access Denied")) {
    return text;
  }

  if (text.includes("Unauthorized")) {
    return "Your session expired. Sign in again and retry the command.";
  }

  return text;
}

function downloadJsonReport(data, filename) {
  const blob = new Blob([JSON.stringify(data, null, 2)], {
    type: "application/json",
  });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  URL.revokeObjectURL(url);
}

export function useTerminal({ mode = "live", demo = false } = {}) {
  const [agreed, setAgreedState] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [lines, setLines] = useState([]);
  const [busy, setBusy] = useState(false);
  const [busyLabel, setBusyLabel] = useState("");

  const supabase = useMemo(() => createClient(), []);

  const setAgreed = useCallback((v) => {
    setAgreedState(v);
    if (typeof window === "undefined") return;
    if (v) window.localStorage.setItem(AGREEMENT_KEY, "1");
    else window.localStorage.removeItem(AGREEMENT_KEY);
  }, []);

  const hydrateAgreement = useCallback(() => {
    if (typeof window === "undefined") return;
    setAgreedState(window.localStorage.getItem(AGREEMENT_KEY) === "1");
    setHydrated(true);
  }, []);

  const pushText = useCallback((text, variant = "out") => {
    setLines((prev) => [...prev, { id: uid(), kind: "text", text, variant }]);
  }, []);

  const pushTable = useCallback((columns, rows) => {
    setLines((prev) => [
      ...prev,
      { id: uid(), kind: "table", columns, rows },
    ]);
  }, []);

  const streamLines = useCallback(async (arr, delayMs = 32) => {
    const delay = (ms) => new Promise((r) => setTimeout(r, ms));
    for (let i = 0; i < arr.length; i++) {
      await delay(delayMs);
      pushText(arr[i], "out");
    }
  }, [pushText]);

  const commitAgreement = useCallback(
    (phrase) => {
      pushText(`$ ${phrase}`, "cmd");
      if (phrase.trim() === REQUIRED_PHRASE) {
        setAgreed(true);
        pushText("Policy accepted. Type HELP for commands.", "ok");
        return true;
      }
      pushText("You must type exactly: I AGREE", "err");
      return false;
    },
    [pushText, setAgreed]
  );

  const printHelp = useCallback(() => {
    pushTable(
      ["Command", "Description"],
      [
        ["SCAN", "Detect local IPs · TCP sweep ports 1–1024 via the agent"],
        ["SCAN <private-ip>", "Scan one allowed private IP on your local subnet"],
        ["HISTORY", "Last 10 scans (Supabase)"],
        ["ANALYZE", "ANALYZE <scan_id> — CVE blurbs for Critical / High"],
        ["EXPORT", "Download the latest saved scan as a JSON report"],
        ["HELP", "Show this table"],
        ["CLEAR", "Clear the buffer"],
      ]
    );
  }, [pushTable]);

  const runClear = useCallback(() => setLines([]), []);

  const runHistory = useCallback(async () => {
    if (!supabase) {
      pushText("Supabase is not configured. Add .env.local and restart the app.", "err");
      return;
    }

    pushText("Fetching scan history…", "dim");
    const { data, error } = await supabase
      .from("scans")
      .select("id, target_ip, created_at")
      .order("created_at", { ascending: false })
      .limit(10);

    if (error) {
      pushText(formatTerminalError(error.message), "err");
      return;
    }
    if (!data?.length) {
      pushText("No scans yet. Run SCAN.", "dim");
      return;
    }
    pushTable(
      ["id", "target_ip", "created_at"],
      data.map((r) => [
        r.id,
        r.target_ip,
        new Date(r.created_at).toISOString(),
      ])
    );
  }, [pushText, pushTable, supabase]);

  const runAnalyze = useCallback(
    async (scanId) => {
      if (!supabase) {
        pushText("Supabase is not configured. Add .env.local and restart the app.", "err");
        return;
      }

      if (!scanId) {
        pushText("Usage: ANALYZE <scan_id>", "err");
        return;
      }
      const uuidRe =
        /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
      if (!uuidRe.test(scanId)) {
        pushText("Invalid scan_id (expected UUID).", "err");
        return;
      }

      pushText(`Loading findings for ${scanId}…`, "dim");
      const { data: findings, error } = await supabase
        .from("findings")
        .select("id, port, service, version, severity, cve_id")
        .eq("scan_id", scanId)
        .in("severity", ["Critical", "High"]);

      if (error) {
        pushText(formatTerminalError(error.message), "err");
        return;
      }
      if (!findings?.length) {
        pushText("No Critical/High rows for this scan (or scan not found).", "dim");
        return;
      }

      const ids = [
        ...new Set(findings.map((f) => f.cve_id).filter(Boolean)),
      ];
      let cache = [];
      if (ids.length) {
        const { data: cves } = await supabase
          .from("cve_cache")
          .select("cve_id, description, cvss_score")
          .in("cve_id", ids);
        cache = cves || [];
      }
      const cmap = new Map(cache.map((c) => [c.cve_id, c]));

      for (const f of findings) {
        const row = cmap.get(f.cve_id);
        const head = `[${f.severity}] ${f.service}:${f.port}${f.cve_id ? ` · ${f.cve_id}` : ""}`;
        pushText(head, f.severity === "Critical" ? "crit" : "high");
        if (row?.description) {
          pushText(row.description.replace(/\s+/g, " ").trim(), "dim");
        } else if (f.cve_id) {
          pushText("(No cached description — run a fresh SCAN to populate.)", "dim");
        }
        pushText("—", "dim");
      }
    },
    [pushText, supabase]
  );

  const runExport = useCallback(async () => {
    if (demo) {
      pushText("Demo mode: export is disabled because there is no saved report.", "dim");
      return;
    }

    setBusy(true);
    setBusyLabel(target ? `Scanning ${target}` : "Scanning local targets");
    setBusyLabel("Preparing latest JSON report");
    pushText("Preparing latest report export...", "dim");

    try {
      const res = await fetch("/api/report/latest", {
        method: "GET",
        credentials: "include",
      });
      const json = await res.json().catch(() => ({}));

      if (!res.ok) {
        pushText(formatTerminalError(json.error || `Export failed (${res.status})`), "err");
        return;
      }

      const scanId = json?.scan?.id || "latest";
      downloadJsonReport(json, `terminscan-report-${scanId}.json`);
      pushText(`Report downloaded: terminscan-report-${scanId}.json`, "ok");
    } catch (error) {
      pushText(formatTerminalError(error?.message || "Export failed"), "err");
    } finally {
      setBusy(false);
      setBusyLabel("");
    }
  }, [demo, pushText]);

  const runScan = useCallback(async (target) => {
    if (demo || mode === "mock") {
      await streamLines([
        "[*] DEMO MODE — mock emitter",
        "[*] Detected targets: 127.0.0.1",
        "[+] OPEN 127.0.0.1:22 ssh — OpenSSH_8.2",
        "[+] OPEN 127.0.0.1:80 http — nginx/1.18",
        "[✓] Demo complete (no agent I/O)",
      ]);
      return;
    }

    setBusy(true);
    pushText("Starting agent scan…", "dim");
    try {
      const res = await fetch("/api/agent/scan", {
        method: "POST",
        credentials: "include",
      });
      const json = await res.json().catch(() => ({}));
      if (!res.ok) {
        pushText(json.error || `Scan failed (${res.status})`, "err");
        return;
      }
      const out = json.lines || [];
      await streamLines(out, 28);
    } catch (e) {
      pushText(e?.message || "Network error", "err");
    } finally {
      setBusy(false);
    }
  }, [demo, mode, pushText, streamLines]);

  const handleCommand = useCallback(
    async (raw) => {
      const trimmed = raw.trim();
      if (!trimmed) return;

      pushText(`$ ${trimmed}`, "cmd");

      if (!agreed && !demo) {
        pushText("Complete the ethical agreement first.", "err");
        return;
      }

      const { name, args } = splitCommand(trimmed);

      if (name === "help") {
        printHelp();
        return;
      }
      if (name === "clear") {
        runClear();
        return;
      }
      if (name === "history") {
        if (demo) {
          pushTable(
            ["id", "target_ip", "created_at"],
            [
              [
                "00000000-0000-0000-0000-000000000001",
                "127.0.0.1",
                new Date().toISOString(),
              ],
            ]
          );
          return;
        }
        await runHistory();
        return;
      }
      if (name === "analyze") {
        if (demo) {
          pushText("[Critical] ssh:22 · CVE-2023-0001", "crit");
          pushText("Demo CVE narrative: upgrade OpenSSH on your lab host.", "dim");
          return;
        }
        await runAnalyze(args[0]);
        return;
      }
      if (name === "scan") {
        await runScan();
        return;
      }

      pushText(`Unknown command: ${name}. Try HELP.`, "err");
    },
    [
      agreed,
      demo,
      printHelp,
      runAnalyze,
      runClear,
      runHistory,
      runScan,
      pushText,
      pushTable,
    ]
  );

  return {
    hydrated,
    agreed,
    setAgreed,
    hydrateAgreement,
    lines,
    busy,
    handleCommand,
    commitAgreement,
    pushText,
    streamLines,
    requiredPhrase: REQUIRED_PHRASE,
  };
}
