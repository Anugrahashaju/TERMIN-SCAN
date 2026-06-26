import Link from "next/link";
import { Terminal } from "lucide-react";
import TerminalShell from "@/components/terminal/TerminalShell";

export const metadata = {
  title: "Demo terminal",
  description: "Mock TerminScan shell with sample output",
};

export default function DemoPage() {
  return (
    <div className="min-h-screen bg-black text-[#00FF41]">
      <header className="flex flex-wrap items-center justify-between gap-3 border-b border-[#00FF41]/20 px-4 py-3 sm:px-6 font-mono text-xs">
        <Link href="/" className="text-[#00FF41]/70 hover:text-[#00FF41]">
          ← Home
        </Link>
        <span className="inline-flex items-center gap-2 text-[#00FF41]/90">
          <Terminal className="h-4 w-4" />
          DEMO · mock data only
        </span>
        <Link
          href="/terminal"
          className="rounded border border-[#00FF41]/40 px-2 py-1 text-[#00FF41] hover:bg-[#00FF41]/10"
        >
          Live terminal
        </Link>
      </header>
      <main className="mx-auto max-w-4xl px-3 py-4 sm:px-4 sm:py-6">
        <p className="mb-3 text-[11px] sm:text-xs text-[#00FF41]/55 font-mono">
          Agreement gate skipped. Try HELP, SCAN 127.0.0.1, HISTORY, ANALYZE sample-id, or EXPORT.
        </p>
        <TerminalShell demo />
      </main>
    </div>
  );
}
