"use client";

import { useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Shield, TriangleAlert, Skull } from "lucide-react";
import { useTerminal } from "@/hooks/useTerminal";

const variantClass = {
  cmd: "text-[#7afba0]",
  out: "text-[#00FF41]",
  dim: "text-[#00FF41]/60",
  ok: "text-[#00FF41]",
  err: "text-red-400",
  crit: "text-rose-400",
  high: "text-amber-400",
};

function LineIcon({ variant }) {
  if (variant === "err" || variant === "crit")
    return <TriangleAlert className="h-3.5 w-3.5 shrink-0 mt-0.5 opacity-80" />;
  if (variant === "high")
    return <TriangleAlert className="h-3.5 w-3.5 shrink-0 mt-0.5 text-amber-300" />;
  if (variant === "ok" || variant === "out")
    return <Shield className="h-3.5 w-3.5 shrink-0 mt-0.5 text-[#00FF41]/70" />;
  return null;
}

export default function TerminalContainer({ demo = false }) {
  const term = useTerminal({ demo });
  const {
    hydrated,
    agreed,
    lines,
    busy,
    handleCommand,
    commitAgreement,
    hydrateAgreement,
    requiredPhrase,
  } = term;

  const [input, setInput] = useState("");
  const scrollRef = useRef(null);
  const inputRef = useRef(null);

  useEffect(() => {
    hydrateAgreement();
  }, [hydrateAgreement]);

  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    el.scrollTop = el.scrollHeight;
  }, [lines]);

  useEffect(() => {
    if (hydrated && agreed && !demo) inputRef.current?.focus();
  }, [hydrated, agreed, demo]);

  function onSubmit(e) {
    e.preventDefault();
    const v = input;
    setInput("");
    if (!hydrated) return;
    if (!v.trim()) return;
    if (demo || agreed) {
      handleCommand(v);
      return;
    }
    commitAgreement(v);
  }

  const showGate = hydrated && !demo && !agreed;

  return (
    <div
      className={`termin-crt relative min-h-[min(70vh,520px)] sm:min-h-[min(72vh,640px)] flex flex-col rounded-lg border border-[#00FF41]/35 bg-black overflow-hidden shadow-[0_0_40px_rgba(0,255,65,0.08)]`}
    >
      <div
        className="pointer-events-none absolute inset-0 z-20 opacity-[0.12] crt-scanlines"
        aria-hidden
      />
      <div className="pointer-events-none absolute inset-0 z-10 mix-blend-screen opacity-[0.04] bg-[repeating-linear-gradient(0deg,transparent,transparent_2px,rgba(0,0,0,0.35)_3px)]" />

      <div
        ref={scrollRef}
        className="relative z-30 flex-1 overflow-y-auto overscroll-contain px-3 py-3 sm:px-4 sm:py-4 font-mono text-[13px] sm:text-sm leading-relaxed"
      >
        {!hydrated ? (
          <p className="text-[#00FF41]/50 animate-pulse">Booting buffer…</p>
        ) : null}

        {showGate ? (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            className="mb-4 space-y-3 border border-[#00FF41]/40 bg-[#001a06]/80 p-4 rounded-md"
          >
            <div className="flex items-center gap-2 text-[#00FF41]">
              <Skull className="h-5 w-5" />
              <span className="text-xs uppercase tracking-[0.2em]">
                Ethical use gate
              </span>
            </div>
            <p className="text-[#00FF41]/85 text-xs sm:text-sm">
              TerminScan performs real TCP probes against <strong>strictly local</strong>{" "}
              addresses for <strong>personal lab / hardening</strong> only. Do not aim
              this workflow at systems you do not own or lack written authorization to
              test. Misuse may be unlawful.
            </p>
            <p className="text-[#00FF41]/70 text-xs">
              Type <span className="text-[#00FF41]">{requiredPhrase}</span> to unlock
              the shell.
            </p>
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
                        {line.columns.map((c) => (
                          <th
                            key={c}
                            className="py-1.5 pr-3 font-normal uppercase tracking-wider text-[#00FF41]/60"
                          >
                            {c}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {line.rows.map((row, i) => (
                        <tr key={`${line.id}-r${i}`} className="border-b border-[#00FF41]/15">
                          {row.map((cell, j) => (
                            <td
                              key={`${line.id}-r${i}-c${j}`}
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
        className="relative z-30 flex items-center gap-2 border-t border-[#00FF41]/25 px-3 py-2 sm:px-4 bg-black/90"
      >
        <span className="text-[#00FF41] select-none">❯</span>
        <input
          ref={inputRef}
          value={input}
          onChange={(e) => setInput(e.target.value)}
          disabled={busy || !hydrated}
          autoComplete="off"
          spellCheck={false}
          className="flex-1 bg-transparent text-[#00FF41] placeholder:text-[#00FF41]/35 outline-none caret-[#00FF41] disabled:opacity-50 font-mono text-sm"
          placeholder={showGate ? requiredPhrase : "scan · history · analyze · help"}
          aria-label="Terminal input"
        />
        <span className="termin-cursor hidden sm:block w-2.5 h-4 bg-[#00FF41] shrink-0" />
      </form>
    </div>
  );
}
