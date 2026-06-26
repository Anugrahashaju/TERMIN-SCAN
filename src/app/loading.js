import { Shield, LoaderCircle, KeyRound, Database, Radar } from "lucide-react";

export default function Loading() {
  return (
    <div className="relative flex min-h-screen items-center justify-center overflow-hidden bg-black px-6 text-[#00FF41]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top,rgba(0,255,65,0.12),transparent_42%)]" />
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(0,255,65,0.03),transparent_35%,rgba(0,255,65,0.02))]" />

      <div className="relative w-full max-w-2xl rounded-[28px] border border-[#00FF41]/18 bg-[#031108]/95 p-8 shadow-[0_0_60px_rgba(0,255,65,0.08)] backdrop-blur">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3 font-mono text-sm uppercase tracking-[0.25em] text-[#00FF41]">
            <div className="loading-orb flex h-11 w-11 items-center justify-center rounded-2xl border border-[#00FF41]/20 bg-black/40">
              <Shield className="h-5 w-5" />
            </div>
            TerminScan
          </div>
          <div className="rounded-full border border-[#00FF41]/15 bg-black/40 px-3 py-1.5 font-mono text-[11px] uppercase tracking-[0.22em] text-[#00FF41]/75">
            Secure session boot
          </div>
        </div>

        <div className="mt-8 grid gap-8 lg:grid-cols-[1.2fr_0.8fr]">
          <div>
            <div className="flex items-start gap-4">
              <LoaderCircle className="mt-1 h-6 w-6 animate-spin text-[#00FF41]" />
              <div>
                <p className="font-mono text-sm uppercase tracking-[0.2em] text-[#00FF41]/80">
                  Loading your workspace
                </p>
                <h1 className="mt-2 text-2xl font-semibold text-white">
                  Preparing the dashboard, terminal, and saved scan context.
                </h1>
                <p className="mt-3 max-w-xl text-sm leading-7 text-[#9deab2]">
                  We are restoring your authenticated session, warming the secure data layer,
                  and getting the interface ready so the next screen feels immediate.
                </p>
              </div>
            </div>

            <div className="mt-8 h-2 overflow-hidden rounded-full bg-[#00FF41]/10">
              <div className="loading-bar h-full w-1/3 rounded-full bg-[linear-gradient(90deg,#00FF41,#8dffad)]" />
            </div>

            <div className="mt-5 grid gap-3 sm:grid-cols-3">
              {[
                ["Auth", "Restoring your signed-in session", KeyRound],
                ["Data", "Checking Supabase state and cache", Database],
                ["UI", "Booting the terminal experience", Radar],
              ].map(([label, body, Icon]) => (
                <div
                  key={label}
                  className="rounded-2xl border border-[#00FF41]/10 bg-black/30 p-4"
                >
                  <div className="flex items-center gap-2 font-mono text-[11px] uppercase tracking-[0.18em] text-[#00FF41]/70">
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </div>
                  <p className="mt-3 text-sm leading-6 text-[#9deab2]">{body}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-3xl border border-[#00FF41]/12 bg-black/35 p-5">
            <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#00FF41]/70">
              While you wait
            </p>
            <div className="mt-4 space-y-3 text-sm leading-7 text-[#9deab2]">
              <p>Use `SCAN` for your local machine or a private subnet device you control.</p>
              <p>Use `HISTORY` to revisit past scan IDs and `ANALYZE` for saved findings.</p>
              <p>Use `EXPORT` to download the latest report once a scan is complete.</p>
            </div>

            <div className="mt-5 rounded-2xl border border-[#00FF41]/10 bg-[#021108] p-4">
              <p className="font-mono text-[11px] uppercase tracking-[0.18em] text-[#00FF41]/60">
                Friendly note
              </p>
              <p className="mt-2 text-sm leading-6 text-[#9deab2]">
                The first load can take a moment while routes, auth, and shared vulnerability
                data settle in. After that, navigation should feel much faster.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
