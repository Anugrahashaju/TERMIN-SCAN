"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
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

  if (text.includes("cvss_score") || text.includes("description")) {
    return "Your Supabase schema is behind the app. Rerun supabase/schema.sql, then try again.";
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

export function useTerminalEngine({ mode = "live", demo = false } = {}) {
  const [agreed, setAgreedState] = useState(false);
  const [hydrated, setHydrated] = useState(false);
  const [lines, setLines] = useState([]);
  const [busy, setBusy] = useState(false);
  const [busyLabel, setBusyLabel] = useState("");

  const supabase = useMemo(() => createClient(), []);

  const setAgreed = useCallback((value) => {
    setAgreedState(value);
    if (typeof window === "undefined") return;
    if (value) {
      window.localStorage.setItem(AGREEMENT_KEY, "1");
    } else {
      window.localStorage.removeItem(AGREEMENT_KEY);
    }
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
    setLines((prev) => [...prev, { id: uid(), kind: "table", columns, rows }]);
  }, []);

  const renderAnalysisGroup = useCallback(
    (group) => {
      const sourceLabel = group.cache_hit ? "cache" : group.source || "live";
      pushText(
        `[!] Found ${group.count} vulnerabilities for ${group.label} on ${group.host}:${group.port} via ${sourceLabel}...`,
        group.count ? "high" : "dim"
      );

      if (!group.vulnerabilities?.length) {
        pushText("No matching CVEs found for this service fingerprint.", "low");
        return;
      }

      pushTable(
        ["CVE-ID", "SEVERITY", "DESCRIPTION"],
        group.vulnerabilities.map((item) => [
          item.cve_id || "N/A",
          `${item.severity} (${Number(item.cvss_score || 0).toFixed(1)})`,
          item.description || "No description available.",
        ])
      );
    },
    [pushTable, pushText]
  );

  const streamLines = useCallback(
    async (rows, delayMs = 32) => {
      const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
      for (let i = 0; i < rows.length; i += 1) {
        await delay(delayMs);
        pushText(rows[i], "out");
      }
    },
    [pushText]
  );

  useEffect(() => {
    if (!supabase || demo) {
      return undefined;
    }

    let active = true;
    let channel;
    let currentUserId = null;

    function resetChannel() {
      if (channel) {
        supabase.removeChannel(channel);
        channel = null;
      }
    }

    function attachRealtime(userId) {
      if (!active || !userId || currentUserId === userId) {
        return;
      }

      resetChannel();
      currentUserId = userId;

      channel = supabase
        .channel(`terminscan-scans-${userId}`)
        .on(
          "postgres_changes",
          {
            event: "INSERT",
            schema: "public",
            table: "scans",
            filter: `user_id=eq.${userId}`,
          },
          (payload) => {
            const agentId = payload?.new?.agent_id || "remote-agent";
            const scanId = payload?.new?.id || "unknown";
            pushText(
              `[realtime] New scan synced from ${agentId}. Run HISTORY or ANALYZE ${scanId}.`,
              "ok"
            );
          }
        )
        .subscribe();
    }

    async function subscribe() {
      const {
        data: { session },
      } = await supabase.auth.getSession();

      if (!active || !session?.user?.id) {
        return;
      }

      attachRealtime(session.user.id);
    }

    subscribe();

    const {
      data: { subscription },
    } = supabase.auth.onAuthStateChange((_event, session) => {
      if (!active) {
        return;
      }

      if (!session?.user?.id) {
        currentUserId = null;
        resetChannel();
        return;
      }

      attachRealtime(session.user.id);
    });

    return () => {
      active = false;
      subscription.unsubscribe();
      resetChannel();
    };
  }, [demo, pushText, supabase]);

  const commitAgreement = useCallback(
    (phrase) => {
      pushText(`$ ${phrase}`, "cmd");
      if (phrase.trim() === REQUIRED_PHRASE) {
        setAgreed(true);
        pushText("Policy accepted. Type HELP for commands.", "ok");
        pushText("Tip: try SCAN, SCAN 192.168.1.20, HISTORY, or EXPORT.", "dim");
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
        ["SCAN", "Scan localhost plus detected private LAN targets"],
        ["SCAN <private-ip>", "Scan one allowed private IP on your local subnet"],
        ["HISTORY", "Last 10 scans saved in Supabase"],
        ["ANALYZE <scan_id>", "Show all saved findings with cached CVE notes for one scan"],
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

    pushText("Fetching scan history...", "dim");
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
      pushText("No scans yet. Run SCAN first.", "dim");
      return;
    }

    pushTable(
      ["id", "target_ip", "created_at"],
      data.map((row) => [
        row.id,
        row.target_ip,
        new Date(row.created_at).toISOString(),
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

      pushText(`Loading findings for ${scanId}...`, "dim");
      const { data: findings, error } = await supabase
        .from("findings")
        .select("id, port, service, version, severity, cve_id, description, cvss_score")
        .eq("scan_id", scanId)
        .order("port", { ascending: true });

      if (error) {
        pushText(formatTerminalError(error.message), "err");
        return;
      }

      if (!findings?.length) {
        pushText("No findings were saved for that scan.", "dim");
        return;
      }

      for (const finding of findings) {
        const storedService = String(finding.service || "");
        const split = storedService.includes(":")
          ? storedService.split(/:(.+)/)
          : [null, storedService];
        const hostLabel = split[0] && split[1] ? `${split[0]}:` : "";
        const serviceLabel = split[1] || storedService;
        const suffix = finding.cve_id ? ` | ${finding.cve_id}` : "";
        const scoreSuffix = Number.isFinite(Number(finding.cvss_score))
          ? ` | CVSS ${Number(finding.cvss_score).toFixed(1)}`
          : "";
        const heading = `[${finding.severity}] ${serviceLabel} ${hostLabel}${finding.port}${suffix}${scoreSuffix}`;
        const variant =
          finding.severity === "Critical"
            ? "crit"
            : finding.severity === "High"
              ? "high"
              : finding.severity === "Medium"
                ? "medium"
                : "low";
        pushText(heading, variant);
        if (finding.description) {
          pushText(finding.description.replace(/\s+/g, " ").trim(), "dim");
        } else if (finding.cve_id) {
          pushText("(No cached description. Run a fresh SCAN to refresh cache.)", "dim");
        }
        pushText("-", "dim");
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

  const runScan = useCallback(
    async (target) => {
      if (demo || mode === "mock") {
        const demoTarget = target || "127.0.0.1";
        await streamLines([
          "[*] DEMO MODE - mock emitter",
          `[*] Detected target: ${demoTarget}`,
          `[+] OPEN ${demoTarget}:22 ssh - OpenSSH_8.2`,
          `[+] OPEN ${demoTarget}:80 http - nginx/1.18`,
          "[ok] Demo complete (no agent I/O)",
        ]);
        return;
      }

      setBusy(true);
      setBusyLabel(target ? `Scanning ${target}` : "Scanning local targets");
      pushText(
        target ? `Starting agent scan for ${target}...` : "Starting agent scan...",
        "dim"
      );

      try {
        const res = await fetch("/api/scan", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
          },
          credentials: "include",
          body: JSON.stringify({
            target: target || "",
          }),
        });

        if (!res.ok) {
          const json = await res.json().catch(() => ({}));
          pushText(formatTerminalError(json.error || `Scan failed (${res.status})`), "err");
          return;
        }

        const contentType = res.headers.get("content-type") || "";
        if (contentType.includes("application/x-ndjson") && res.body) {
          const reader = res.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";

          const handleEvent = (event) => {
            if (!event || typeof event !== "object") return;
            if (event.type === "line") {
              pushText(event.line, event.variant || "out");
              return;
            }
            if (event.type === "analysis") {
              renderAnalysisGroup(event.group || {});
              return;
            }
            if (event.type === "error") {
              pushText(formatTerminalError(event.message), "err");
            }
          };

          while (true) {
            const { value, done } = await reader.read();
            buffer += decoder.decode(value || new Uint8Array(), { stream: !done });

            const chunks = buffer.split("\n");
            buffer = chunks.pop() || "";

            for (const chunk of chunks) {
              if (!chunk.trim()) continue;
              handleEvent(JSON.parse(chunk));
            }

            if (done) {
              if (buffer.trim()) {
                handleEvent(JSON.parse(buffer));
              }
              break;
            }
          }
          return;
        }

        const json = await res.json().catch(() => ({}));
        await streamLines(json.lines || [], 28);
      } catch (error) {
        pushText(formatTerminalError(error?.message || "Network error"), "err");
      } finally {
        setBusy(false);
        setBusyLabel("");
      }
    },
    [demo, mode, pushText, renderAnalysisGroup, streamLines]
  );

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
            [[
              "00000000-0000-0000-0000-000000000001",
              "127.0.0.1",
              new Date().toISOString(),
            ]]
          );
          return;
        }
        await runHistory();
        return;
      }

      if (name === "analyze") {
        if (demo) {
          pushText("[Critical] ssh:22 | CVE-2023-0001", "crit");
          pushText("Demo CVE narrative: upgrade OpenSSH on your lab host.", "dim");
          return;
        }
        await runAnalyze(args[0]);
        return;
      }

      if (name === "export") {
        await runExport();
        return;
      }

      if (name === "scan") {
        await runScan(args[0]);
        return;
      }

      pushText(`Unknown command: ${name}. Try HELP.`, "err");
    },
    [
      agreed,
      demo,
      printHelp,
      pushTable,
      pushText,
      runAnalyze,
      runClear,
      runExport,
      runHistory,
      runScan,
    ]
  );

  return {
    hydrated,
    agreed,
    hydrateAgreement,
    lines,
    busy,
    busyLabel,
    handleCommand,
    commitAgreement,
    requiredPhrase: REQUIRED_PHRASE,
  };
}
