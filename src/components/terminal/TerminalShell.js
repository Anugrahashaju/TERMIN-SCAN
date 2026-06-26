"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "framer-motion";
import { Shield, TriangleAlert, Skull } from "lucide-react";
import { useTerminalEngine } from "@/hooks/useTerminalEngine";

const variantClass = {
  cmd: "text-[#7afba0]",
  out: "text-[#00FF41]",
  dim: "text-[#00FF41]/60",
  ok: "text-[#00FF41]",
  err: "text-red-400",
  crit: "text-rose-400",
  high: "text-amber-400",
  medium: "text-yellow-300",
  low: "text-sky-300",
};

function LineIcon({ variant }) {
  if (variant === "err" || variant === "crit") {
    return <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 opacity-80" />;
  }

  if (variant === "high") {
    return <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />;
  }

  if (variant === "medium") {
    return <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0 text-yellow-300" />;
  }

  if (variant === "low") {
    return <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0 text-sky-300" />;
  }

  if (variant === "ok" || variant === "out") {
    return <Shield className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#00FF41]/70" />;
  }

  return null;
}

export default function TerminalShell({ demo = false }) {
  const {
    hydrated,
    agreed,
    lines,
    busy,
    busyLabel,
    handleCommand,
    commitAgreement,
    hydrateAgreement,
    requiredPhrase,
  } = useTerminalEngine({ demo });

  const [input, setInput] = useState("");
  const scrollRef = useRef(null);
  const inputRef = useRef(null);
  const historyRef = useRef([]);
  const historyIndexRef = useRef(-1);

  useEffect(() => {
    hydrateAgreement();
  }, [hydrateAgreement]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [lines]);

  useEffect(() => {
    if (hydrated && (agreed || demo)) {
      inputRef.current?.focus();
    }
  }, [agreed, demo, hydrated]);

  function submitInput(value) {
    historyRef.current = [value, ...historyRef.current.filter((item) => item !== value)].slice(0, 20);
    historyIndexRef.current = -1;
    handleCommand(value);
  }

  function onSubmit(e) {
    e.preventDefault();
    const value = input.trim();
    setInput("");

    if (!hydrated || !value) return;

    if (demo || agreed) {
      submitInput(value);
      return;
    }

    commitAgreement(value);
  }

  function onKeyDown(e) {
    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!historyRef.current.length) return;
      const nextIndex = Math.min(historyIndexRef.current + 1, historyRef.current.length - 1);
      historyIndexRef.current = nextIndex;
      setInput(historyRef.current[nextIndex]);
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!historyRef.current.length) return;
      const nextIndex = historyIndexRef.current - 1;
      historyIndexRef.current = nextIndex;
      if (nextIndex < 0) {
        setInput("");
        return;
      }
      setInput(historyRef.current[nextIndex]);
    }
  }

  const showGate = hydrated && !demo && !agreed;

  return (
    <div className="termin-crt relative flex min-h-[min(70vh,520px)] flex-col overflow-hidden rounded-lg border border-[#00FF41]/35 bg-black shadow-[0_0_40px_rgba(0,255,65,0.08)] sm:min-h-[min(72vh,640px)]">
      <div
        className="crt-scanlines pointer-events-none absolute inset-0 z-20 opacity-[0.12]"
        aria-hidden
      />
      <div className="pointer-events-none absolute inset-0 z-10 bg-[repeating-linear-gradient(0deg,transparent,transparent_2px,rgba(0,0,0,0.35)_3px)] opacity-[0.04] mix-blend-screen" />

      <div
        ref={scrollRef}
        className="relative z-30 flex-1 overflow-y-auto overscroll-contain px-3 py-3 font-mono text-[13px] leading-relaxed sm:px-4 sm:py-4 sm:text-sm"
      >
        {!hydrated ? (
          <p className="animate-pulse text-[#00FF41]/50">Booting buffer...</p>
        ) : null}

        {showGate ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-4 space-y-3 rounded-md border border-[#00FF41]/40 bg-[#001a06]/80 p-4"
          >
            <div className="flex items-center gap-2 text-[#00FF41]">
              <Skull className="h-5 w-5" />
              <span className="text-xs uppercase tracking-[0.2em]">Ethical use gate</span>
            </div>
            <p className="text-xs text-[#00FF41]/85 sm:text-sm">
              TerminScan performs real TCP probes against <strong>strictly local</strong>{" "}
              addresses for <strong>personal lab and hardening</strong> only. Do not aim
              this workflow at systems you do not own or lack written authorization to test.
            </p>
            <p className="text-xs text-[#00FF41]/70">
              Type <span className="text-[#00FF41]">{requiredPhrase}</span> to unlock the shell.
            </p>
          </motion.div>
        ) : (
          <div className="mb-4 rounded-md border border-[#00FF41]/15 bg-[#001106]/60 px-3 py-2 text-[11px] text-[#00FF41]/65 sm:text-xs">
            Beginner tip: use <span className="text-[#00FF41]">HELP</span>, then try{" "}
            <span className="text-[#00FF41]">SCAN</span>,{" "}
            <span className="text-[#00FF41]">SCAN 192.168.1.20</span>,{" "}
            <span className="text-[#00FF41]">HISTORY</span>, or{" "}
            <span className="text-[#00FF41]">EXPORT</span>.
          </div>
        )}

        {busy ? (
          <motion.div
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className="mb-4 rounded-md border border-[#00FF41]/20 bg-[#021108] px-3 py-3"
          >
            <div className="flex items-center justify-between gap-4 text-[11px] uppercase tracking-[0.18em] text-[#00FF41]/70 sm:text-xs">
              <span>{busyLabel || "Working"}</span>
              <span>Agent active</span>
            </div>
            <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-[#00FF41]/10">
              <div className="terminal-progress h-full w-1/3 rounded-full bg-[linear-gradient(90deg,#00FF41,#8dffad)]" />
            </div>
          </motion.div>
        ) : null}

        <AnimatePresence initial={false}>
          {lines.map((line) => {
            if (line.kind === "table") {
              return (
                <motion.div
                  key={line.id}
                  layout
                  initial={{ opacity: 0, x: -6 }}
                  animate={{ opacity: 1, x: 0 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.18 }}
                  className="mb-3 overflow-x-auto"
                >
                  <table className="w-full min-w-[420px] border-collapse text-left text-[12px] sm:text-[13px]">
                    <thead>
                      <tr className="border-b border-[#00FF41]/40">
                        {line.columns.map((column) => (
                          <th
                            key={column}
                            className="py-1.5 pr-3 font-normal uppercase tracking-wider text-[#00FF41]/60"
                          >
                            {column}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {line.rows.map((row, rowIndex) => (
                        <tr
                          key={`${line.id}-r${rowIndex}`}
                          className="border-b border-[#00FF41]/15"
                        >
                          {row.map((cell, cellIndex) => (
                            <td
                              key={`${line.id}-r${rowIndex}-c${cellIndex}`}
                              className="py-1.5 pr-3 align-top text-[#00FF41]/90"
                            >
                              {String(cell)}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </motion.div>
              );
            }

            return (
              <motion.div
                key={line.id}
                layout
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.16 }}
                className="mb-1.5 flex gap-2"
              >
                <LineIcon variant={line.variant} />
                <span className={variantClass[line.variant] || "text-[#00FF41]"}>
                  {line.text}
                </span>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>

      <form
        onSubmit={onSubmit}
        className="relative z-30 flex items-center gap-2 border-t border-[#00FF41]/25 bg-black/90 px-3 py-2 sm:px-4"
      >
        <span className="select-none text-[#00FF41]">{">"}</span>
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={onKeyDown}
          disabled={busy || !hydrated}
          autoComplete="off"
          spellCheck={false}
          className="flex-1 bg-transparent font-mono text-sm text-[#00FF41] caret-[#00FF41] outline-none placeholder:text-[#00FF41]/35 disabled:opacity-50"
          placeholder={
            showGate
              ? requiredPhrase
              : "scan | scan 192.168.1.20 | history | export | help"
          }
          aria-label="Terminal input"
        />
        <span className="termin-cursor hidden h-4 w-2.5 shrink-0 bg-[#00FF41] sm:block" />
      </form>
    </div>
  );
}
