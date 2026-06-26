import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import { LogOut } from "lucide-react";
import { signOut } from "./actions";
import TerminalShell from "@/components/terminal/TerminalShell";

export const metadata = {
  title: "Terminal",
};

export default async function TerminalPage() {
  const configured = isSupabaseConfigured();

  if (!configured) {
    return (
      <div className="min-h-screen bg-black px-4 py-10 text-[#00FF41] sm:px-6">
        <div className="mx-auto max-w-3xl rounded-2xl border border-[#00FF41]/25 bg-[#031108] p-6 shadow-[0_0_40px_rgba(0,255,65,0.08)]">
          <p className="font-mono text-xs uppercase tracking-[0.3em] text-[#00FF41]/60">
            Terminal unavailable
          </p>
          <h1 className="mt-4 text-2xl font-semibold text-white">
            Supabase is not configured yet.
          </h1>
          <p className="mt-3 max-w-2xl text-sm leading-7 text-[#9deab2]">
            Add your project credentials to <code>.env.local</code>, then restart the
            dev server. The terminal, auth flow, history, and report export all depend
            on those values.
          </p>
          <pre className="mt-5 overflow-x-auto rounded-xl border border-[#00FF41]/15 bg-black/70 p-4 text-xs text-[#7afba0]">
{`NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=
SUPABASE_SERVICE_ROLE_KEY=server-only-key
NVD_API_KEY=`}
          </pre>
          <div className="mt-6 flex flex-wrap gap-3 text-sm">
            <Link
              href="/"
              className="rounded-lg bg-[#00FF41] px-4 py-2 font-medium text-black"
            >
              Back to landing
            </Link>
            <Link
              href="/demo"
              className="rounded-lg border border-[#00FF41]/35 px-4 py-2 text-[#00FF41]"
            >
              Open demo shell
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  return (
    <div className="min-h-screen bg-black">
      <header className="flex flex-wrap items-center justify-between gap-4 border-b border-[#00FF41]/25 px-4 py-3 sm:px-6">
        <div className="font-mono text-xs text-[#00FF41]">
          <p className="uppercase tracking-[0.2em] text-[#00FF41]/60">TerminScan</p>
          <p className="text-sm text-[#00FF41]/90">{user?.email ?? "—"}</p>
        </div>
        <div className="flex items-center gap-3">
          <Link
            href="/"
            className="font-mono text-xs text-[#00FF41]/60 hover:text-[#00FF41]"
          >
            Home
          </Link>
          <Link
            href="/demo"
            className="font-mono text-xs text-[#00FF41]/60 hover:text-[#00FF41]"
          >
            Demo
          </Link>
          <Link
            href="/settings"
            className="font-mono text-xs text-[#00FF41]/60 hover:text-[#00FF41]"
          >
            Settings
          </Link>
          <form action={signOut}>
            <button
              type="submit"
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-3 py-1.5 font-mono text-xs text-zinc-300 hover:bg-zinc-900"
            >
              <LogOut className="h-3.5 w-3.5" />
              Out
            </button>
          </form>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-3 py-4 sm:px-6 sm:py-6">
        <TerminalShell />
      </main>
    </div>
  );
}
