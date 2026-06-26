"use client";

import { motion } from "framer-motion";
import { CheckCircle2, KeyRound, Database, ShieldCheck, FileJson } from "lucide-react";

const items = [
  {
    title: "Add your .env.local values",
    body:
      "Paste your hosted Supabase URL, one public client key, and the server-only service role key into .env.local, then restart npm run dev.",
    icon: KeyRound,
  },
  {
    title: "Run the Supabase schema",
    body:
      "Open the SQL Editor in Supabase and run supabase/schema.sql so scans, findings, and CVE cache tables exist before your first scan.",
    icon: Database,
  },
  {
    title: "Create or sign in to an account",
    body:
      "Register with email and password, then sign in to the hosted dashboard. If email confirmation is enabled, use a fresh confirmation link after each code change.",
    icon: ShieldCheck,
  },
  {
    title: "Run your first hosted dashboard scan",
    body:
      "Go to Terminal, type I AGREE, then run SCAN or SCAN 192.168.x.x for a device on your own private subnet from the browser-connected scanner.",
    icon: CheckCircle2,
  },
  {
    title: "Generate an agent key and package TerminScan Desktop",
    body:
      "Open Settings, generate an AGENT_KEY, then build or distribute TerminScan Desktop so another user's machine can scan locally and upload results into your hosted dashboard.",
    icon: ShieldCheck,
  },
  {
    title: "Export a report",
    body:
      "After a successful scan, type EXPORT to download a JSON report of the latest saved scan and findings.",
    icon: FileJson,
  },
];

export default function StarterChecklist() {
  return (
    <section className="mx-auto max-w-6xl border-t border-white/5 px-4 py-16 sm:px-6">
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, margin: "-40px" }}
        transition={{ duration: 0.45 }}
        className="grid gap-8 lg:grid-cols-[1.15fr_0.85fr]"
      >
        <div className="rounded-2xl border border-[#00FF41]/15 bg-[linear-gradient(180deg,rgba(0,255,65,0.06),rgba(0,0,0,0.4))] p-6">
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-[#00FF41]/70">
            First-Run Checklist
          </p>
          <h2 className="mt-4 text-3xl font-semibold text-white sm:text-4xl">
            Beginner setup, in the exact order that works.
          </h2>
          <div className="mt-8 space-y-4">
            {items.map((item, index) => (
              <div
                key={item.title}
                className="rounded-xl border border-white/5 bg-black/25 p-4"
              >
                <div className="flex items-start gap-3">
                  <div className="mt-0.5 rounded-lg bg-[#00FF41]/10 p-2 text-[#00FF41]">
                    <item.icon className="h-4 w-4" />
                  </div>
                  <div>
                    <p className="font-mono text-[11px] uppercase tracking-[0.2em] text-[#00FF41]/50">
                      Step {index + 1}
                    </p>
                    <h3 className="mt-1 text-base font-medium text-white">{item.title}</h3>
                    <p className="mt-2 text-sm leading-7 text-zinc-400">{item.body}</p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-5">
          <div className="rounded-2xl border border-cyan-500/20 bg-cyan-950/10 p-6">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-300/80">
              .env.local Example
            </p>
            <pre className="mt-4 overflow-x-auto rounded-xl border border-cyan-400/10 bg-black/40 p-4 text-xs leading-7 text-cyan-100">
{`NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY=
SUPABASE_SERVICE_ROLE_KEY=server-only-key
NVD_API_KEY=`}
            </pre>
          </div>

          <div className="rounded-2xl border border-amber-500/20 bg-amber-950/10 p-6">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-amber-200/80">
              Safe Agent Rules
            </p>
            <div className="mt-4 space-y-3 text-sm leading-7 text-amber-50/80">
              <p>
                TerminScan Desktop only scans localhost and private LAN targets on the machine
                where it is running.
              </p>
              <p>
                <span className="font-mono text-amber-200">TERMINSCAN_TARGET=192.168.1.20</span>{" "}
                is allowed only when that address is on the agent&apos;s local private subnet.
              </p>
              <p>
                Public internet IPs and private IPs outside the local subnet are blocked with
                an access-denied response before upload.
              </p>
            </div>
          </div>
        </div>
      </motion.div>
    </section>
  );
}
