"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Bug,
  ChevronRight,
  Fingerprint,
  Lock,
  Radar,
  Shield,
  Terminal,
} from "lucide-react";
import StarterChecklist from "./StarterChecklist";

const fade = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-40px" },
  transition: { duration: 0.45 },
};

const manualSteps = [
  {
    step: "Step 1",
    title: "Connect the hosted dashboard",
    body:
      "Deploy TerminScan with your Supabase project keys so the central dashboard, authentication, history, and shared vulnerability intelligence are live.",
  },
  {
    step: "Step 2",
    title: "Create your user account",
    body:
      "Each user signs in to the hosted dashboard with Supabase Auth. Row Level Security keeps every user's scans isolated inside the same shared database.",
  },
  {
    step: "Step 3",
    title: "Generate a desktop client credential",
    body:
      "From Settings, generate an AGENT_KEY and package or distribute TerminScan Desktop. That key lets a user's own machine securely send scan results back to your hosted platform.",
  },
  {
    step: "Step 4",
    title: "Run the scan where the machine lives",
    body:
      "TerminScan Desktop runs on the user's own device, scans only localhost or the local private subnet, and uploads the result to the central dashboard.",
  },
  {
    step: "Step 5",
    title: "Review and share from anywhere",
    body:
      "Users can open the dashboard from any browser to review HISTORY, run ANALYZE on saved scans, export reports, or enable a read-only share link for one specific audit.",
  },
  {
    step: "Step 6",
    title: "Stay inside the safety boundary",
    body:
      "Both the browser scanner and the downloadable agent are limited to localhost and private LAN targets that the user owns or is authorized to test.",
  },
];

export default function HostedLandingClient() {
  return (
    <div className="min-h-screen bg-[#050505] text-zinc-200">
      <header className="sticky top-0 z-50 border-b border-white/5 bg-black/70 backdrop-blur-md">
        <div className="mx-auto flex max-w-6xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <Link
            href="/"
            className="flex items-center gap-2 font-mono text-sm tracking-[0.2em] text-[#00FF41]"
          >
            <Shield className="h-5 w-5" />
            TERMINSCAN
          </Link>
          <nav className="flex items-center gap-2 text-sm sm:gap-4">
            <Link href="/demo" className="text-zinc-400 transition-colors hover:text-white">
              Demo
            </Link>
            <Link
              href="/terminal"
              className="inline-flex items-center gap-1 text-zinc-300 hover:text-[#00FF41]"
            >
              <Terminal className="h-4 w-4" />
              Terminal
            </Link>
            <Link href="/settings" className="text-zinc-400 transition-colors hover:text-white">
              Settings
            </Link>
            <Link
              href="/auth/login"
              className="text-zinc-400 transition-colors hover:text-white"
            >
              Sign in
            </Link>
            <Link
              href="/auth/register"
              className="rounded-md bg-[#00FF41] px-3 py-1.5 text-xs font-semibold text-black hover:bg-[#5dff8f]"
            >
              Register
            </Link>
          </nav>
        </div>
      </header>

      <section className="relative overflow-hidden">
        <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(0,255,65,0.12),transparent_55%)]" />
        <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.2),#050505)]" />
        <div className="relative mx-auto max-w-6xl px-4 pb-20 pt-16 sm:px-6 sm:pt-24">
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.05 }}
            className="mb-4 font-mono text-xs uppercase tracking-[0.35em] text-[#00FF41]/70"
          >
            Hosted dashboard | local agent | shared CVE intelligence
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="max-w-4xl text-4xl font-semibold leading-tight text-white sm:text-5xl sm:leading-tight"
          >
            Local discovery.
            <span className="text-[#00FF41]"> Central visibility.</span>
            <span className="mt-2 block text-2xl font-normal text-zinc-500 sm:text-3xl">
              You host the platform. Users scan their own machines.
            </span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="mt-6 max-w-3xl leading-relaxed text-zinc-400"
          >
            TerminScan pairs a hosted Supabase-backed dashboard with a downloadable
            downloadable desktop client. Users run the scanner on their own devices, and your
            platform handles auth, history, CVE enrichment, export, and shareable audit
            views.
          </motion.p>
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.28 }}
            className="mt-8 flex flex-wrap gap-3"
          >
            <Link
              href="/terminal"
              className="inline-flex items-center gap-2 rounded-lg bg-[#00FF41] px-5 py-3 text-sm font-semibold text-black hover:bg-[#5dff8f]"
            >
              Launch terminal
              <ChevronRight className="h-4 w-4" />
            </Link>
            <Link
              href="/settings"
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-5 py-3 text-sm text-zinc-200 hover:border-[#00FF41]/50 hover:text-[#00FF41]"
            >
              Open settings
            </Link>
            <Link
              href="/download"
              className="inline-flex items-center gap-2 rounded-lg border border-cyan-500/30 px-5 py-3 text-sm text-cyan-100 hover:border-cyan-300/70"
            >
              Desktop download guide
            </Link>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl border-t border-white/5 px-4 py-16 sm:px-6">
        <motion.h2
          {...fade}
          className="mb-10 font-mono text-xs uppercase tracking-[0.25em] text-zinc-500"
        >
          Workflow
        </motion.h2>
        <div className="grid gap-8 md:grid-cols-3">
          {[
            {
              step: "01",
              title: "Hosted control plane",
              desc: "One dashboard handles auth, user-isolated history, export, sharing, and shared CVE cache for every customer.",
              icon: Radar,
            },
            {
              step: "02",
              title: "Local execution agent",
              desc: "The downloadable Electron desktop client runs on the user's own computer, scans only local or private targets, and performs lightweight banner grabbing.",
              icon: Fingerprint,
            },
            {
              step: "03",
              title: "Shared enrichment",
              desc: "Uploaded service fingerprints are reconciled with NVD data and the shared cache so the whole platform gets faster over time.",
              icon: Bug,
            },
          ].map((item, index) => (
            <motion.div
              key={item.step}
              {...fade}
              transition={{ duration: 0.45, delay: index * 0.06 }}
              className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-6"
            >
              <div className="mb-4 flex items-center justify-between">
                <span className="font-mono text-[#00FF41]/60">{item.step}</span>
                <item.icon className="h-6 w-6 text-[#00FF41]" />
              </div>
              <h3 className="text-lg font-medium text-white">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-zinc-400">{item.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      <section className="mx-auto max-w-6xl border-t border-white/5 px-4 py-16 sm:px-6">
        <motion.div {...fade} className="max-w-3xl">
          <p className="font-mono text-xs uppercase tracking-[0.25em] text-[#00FF41]/70">
            Beginner Manual
          </p>
          <h2 className="mt-4 text-3xl font-semibold text-white sm:text-4xl">
            Start here if you are hosting TerminScan for other users.
          </h2>
          <p className="mt-4 text-sm leading-7 text-zinc-400 sm:text-base">
            This version of TerminScan is a central service plus a downloadable local
            agent. Follow these steps in order and you will be able to host the
            platform, onboard users, and let them scan their own machines safely.
          </p>
        </motion.div>

        <div className="mt-10 grid gap-5 lg:grid-cols-2">
          {manualSteps.map((item, index) => (
            <motion.div
              key={item.step}
              {...fade}
              transition={{ duration: 0.45, delay: index * 0.05 }}
              className="rounded-2xl border border-[#00FF41]/15 bg-[linear-gradient(180deg,rgba(0,255,65,0.05),rgba(0,0,0,0.4))] p-5"
            >
              <div className="flex items-center justify-between gap-4">
                <span className="font-mono text-xs uppercase tracking-[0.22em] text-[#00FF41]/65">
                  {item.step}
                </span>
                <span className="h-px flex-1 bg-[#00FF41]/10" />
              </div>
              <h3 className="mt-4 text-lg font-medium text-white">{item.title}</h3>
              <p className="mt-2 text-sm leading-7 text-zinc-400">{item.body}</p>
            </motion.div>
          ))}
        </div>

        <motion.div
          {...fade}
          transition={{ duration: 0.5, delay: 0.2 }}
          className="mt-8 rounded-2xl border border-cyan-500/20 bg-cyan-950/10 p-6"
        >
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-cyan-300/80">
            Dashboard Quick Reference
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["HELP", "Shows the available terminal commands."],
              ["SCAN", "Runs a browser-triggered local scan against allowed targets."],
              ["HISTORY", "Lists your most recent saved scans."],
              ["ANALYZE <scan_id>", "Shows saved CVE findings, CVSS scores, and cached notes for one scan."],
              ["EXPORT", "Downloads the latest saved scan as a JSON report."],
            ].map(([command, body]) => (
              <div
                key={command}
                className="rounded-xl border border-cyan-400/10 bg-black/30 p-4"
              >
                <p className="font-mono text-sm text-cyan-200">{command}</p>
                <p className="mt-2 text-sm leading-6 text-zinc-400">{body}</p>
              </div>
            ))}
          </div>
        </motion.div>
      </section>

      <StarterChecklist />

      <section className="mx-auto max-w-6xl px-4 pb-20 sm:px-6">
        <motion.div
          {...fade}
          className="rounded-2xl border border-amber-500/30 bg-gradient-to-br from-amber-950/30 to-black p-6 sm:p-8"
        >
          <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:gap-6">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-lg bg-amber-500/10 text-amber-400">
              <Lock className="h-6 w-6" />
            </div>
            <div>
              <h3 className="text-lg font-semibold text-amber-100">Ethical guardrail</h3>
              <p className="mt-2 text-sm leading-relaxed text-amber-100/80">
                TerminScan is intended <strong>strictly</strong> for personal systems,
                lab equipment, or environments where the user holds explicit written
                permission. It is not a weapon for probing third-party networks. You are
                responsible for operating the hosted platform in compliance with
                applicable laws and policies.
              </p>
            </div>
          </div>
        </motion.div>
      </section>

      <footer className="border-t border-white/5 py-8 text-center text-xs text-zinc-600">
        TerminScan | hosted dashboard plus local scanning agent
      </footer>
    </div>
  );
}
