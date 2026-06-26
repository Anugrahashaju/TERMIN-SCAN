import Link from "next/link";
import { Download, LaptopMinimal, ShieldCheck, TerminalSquare } from "lucide-react";

export const metadata = {
  title: "Desktop Download",
  description:
    "Package and distribute the TerminScan Desktop client for users who scan on their own machines.",
};

const adminSteps = [
  "Install project dependencies from the repo root.",
  "Run npm run desktop:pack to build a Windows installer with Electron Builder.",
  "Collect the packaged installer from dist-desktop.",
  "Publish the installer through your own release channel, shared drive, or website.",
];

const userSteps = [
  "Sign in to the hosted TerminScan dashboard.",
  "Open Settings and generate an AGENT_KEY.",
  "Install TerminScan Desktop on the local machine that will run the scan.",
  "Paste the ingest endpoint, AGENT_KEY, and agent_id into the desktop client.",
  "Run Scan and upload to send local findings back to your hosted dashboard.",
];

export default function DownloadPage() {
  return (
    <div className="min-h-screen bg-black px-4 py-8 text-white sm:px-6">
      <div className="mx-auto max-w-5xl space-y-6">
        <header className="rounded-2xl border border-[#00FF41]/20 bg-[#041109] p-6 shadow-[0_0_40px_rgba(0,255,65,0.06)]">
          <p className="font-mono text-xs uppercase tracking-[0.28em] text-[#00FF41]/60">
            TerminScan Desktop
          </p>
          <h1 className="mt-3 text-3xl font-semibold text-white">Build and distribute the GUI client</h1>
          <p className="mt-3 max-w-3xl text-sm leading-7 text-[#9deab2]">
            TerminScan Desktop is the downloadable Electron client that runs scans on each
            user&apos;s own machine. Your hosted dashboard stays central, while the desktop app
            handles local execution and secure upload.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              href="/settings"
              className="inline-flex items-center gap-2 rounded-lg bg-[#00FF41] px-4 py-2 font-mono text-xs uppercase tracking-[0.18em] text-black"
            >
              <ShieldCheck className="h-4 w-4" />
              Back to settings
            </Link>
            <Link
              href="/"
              className="inline-flex items-center gap-2 rounded-lg border border-white/10 px-4 py-2 font-mono text-xs uppercase tracking-[0.18em] text-zinc-200"
            >
              <LaptopMinimal className="h-4 w-4" />
              Home
            </Link>
          </div>
        </header>

        <div className="grid gap-6 lg:grid-cols-[1.05fr_0.95fr]">
          <section className="rounded-2xl border border-[#00FF41]/18 bg-[#031108] p-6">
            <div className="flex items-center gap-3">
              <div className="rounded-xl bg-[#00FF41]/10 p-2 text-[#00FF41]">
                <Download className="h-5 w-5" />
              </div>
              <div>
                <p className="font-mono text-xs uppercase tracking-[0.22em] text-[#00FF41]/60">
                  Admin packaging flow
                </p>
                <h2 className="mt-2 text-xl font-semibold text-white">
                  Build the downloadable installer from this repo
                </h2>
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-cyan-400/10 bg-black/35 p-4">
              <pre className="overflow-x-auto font-mono text-xs leading-7 text-cyan-100">
{`npm install
npm run desktop:pack

Output:
dist-desktop/`}
              </pre>
            </div>

            <div className="mt-5 space-y-3">
              {adminSteps.map((step, index) => (
                <div
                  key={step}
                  className="rounded-xl border border-white/5 bg-black/25 p-4"
                >
                  <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#00FF41]/55">
                    Step {index + 1}
                  </p>
                  <p className="mt-2 text-sm leading-7 text-zinc-300">{step}</p>
                </div>
              ))}
            </div>
          </section>

          <section className="space-y-6">
            <div className="rounded-2xl border border-cyan-500/20 bg-cyan-950/10 p-6">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-cyan-500/10 p-2 text-cyan-300">
                  <TerminalSquare className="h-5 w-5" />
                </div>
                <div>
                  <p className="font-mono text-xs uppercase tracking-[0.22em] text-cyan-300/70">
                    End-user flow
                  </p>
                  <h2 className="mt-2 text-xl font-semibold text-white">
                    What your users do after download
                  </h2>
                </div>
              </div>

              <div className="mt-5 space-y-3">
                {userSteps.map((step, index) => (
                  <div
                    key={step}
                    className="rounded-xl border border-cyan-400/10 bg-black/25 p-4"
                  >
                    <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-cyan-300/65">
                      User step {index + 1}
                    </p>
                    <p className="mt-2 text-sm leading-7 text-zinc-300">{step}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-2xl border border-amber-500/20 bg-amber-950/10 p-6">
              <p className="font-mono text-xs uppercase tracking-[0.22em] text-amber-200/75">
                Important note
              </p>
              <p className="mt-3 text-sm leading-7 text-amber-100/80">
                This page packages the desktop client from the current source tree. It does
                not automatically publish a binary for you. After building the installer, you
                still choose how to distribute it to your users.
              </p>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
}
