import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import SettingsConsole from "@/components/settings/SettingsConsole";

export const metadata = {
  title: "Settings",
};

export default async function SettingsPage() {
  if (!isSupabaseConfigured()) {
    return (
      <div className="min-h-screen bg-black px-4 py-10 text-[#00FF41] sm:px-6">
        <div className="mx-auto max-w-3xl rounded-2xl border border-[#00FF41]/25 bg-[#031108] p-6">
          <h1 className="text-2xl font-semibold text-white">Settings unavailable</h1>
          <p className="mt-3 text-sm leading-7 text-[#9deab2]">
            Add your Supabase environment variables first, then restart the app.
          </p>
        </div>
      </div>
    );
  }

  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user) {
    redirect("/auth/login?redirect=/settings");
  }

  const [{ data: agents }, { data: scans }] = await Promise.all([
    supabase
      .from("agent_keys")
      .select("id, label, agent_id, created_at, last_used_at")
      .order("created_at", { ascending: false }),
    supabase
      .from("scans")
      .select("id, target_ip, agent_id, created_at, share_enabled")
      .order("created_at", { ascending: false })
      .limit(12),
  ]);

  return (
    <div className="min-h-screen bg-black">
      <header className="border-b border-[#00FF41]/20 px-4 py-4 sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4">
          <div>
            <p className="font-mono text-xs uppercase tracking-[0.28em] text-[#00FF41]/65">
              TerminScan
            </p>
            <h1 className="mt-2 text-2xl font-semibold text-white">Settings</h1>
          </div>
          <div className="flex items-center gap-3 font-mono text-xs text-[#00FF41]/75">
            <Link href="/terminal" className="hover:text-[#00FF41]">
              Terminal
            </Link>
            <Link href="/download" className="hover:text-[#00FF41]">
              Desktop
            </Link>
            <Link href="/" className="hover:text-[#00FF41]">
              Home
            </Link>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
        <SettingsConsole
          email={user.email || ""}
          initialAgents={agents || []}
          initialScans={(scans || []).map((scan) => ({
            ...scan,
            share_url: scan.share_enabled ? `/share/${scan.id}` : null,
          }))}
        />
      </main>
    </div>
  );
}
