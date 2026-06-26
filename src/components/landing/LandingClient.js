"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import {
  Radar,
  Fingerprint,
  Bug,
  Shield,
  Terminal,
  Lock,
  ChevronRight,
} from "lucide-react";
import StarterChecklist from "./StarterChecklist";

const fade = {
  initial: { opacity: 0, y: 16 },
  whileInView: { opacity: 1, y: 0 },
  viewport: { once: true, margin: "-40px" },
  transition: { duration: 0.45 },
};

export default function LandingClient() {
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
      title: "Generate a local agent credential",
      body:
        "From Settings, generate an AGENT_KEY and download the local Node agent. That key lets a user's own machine securely send scan results back to your hosted platform.",
    },
    {
      step: "Step 4",
      title: "Run the scan where the machine lives",
      body:
        "The downloadable agent runs on the user's own device, scans only localhost or the local private subnet, and uploads the result to the central dashboard.",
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
          <nav className="flex items-center gap-2 sm:gap-4 text-sm">
            <Link
              href="/demo"
              className="text-zinc-400 hover:text-white transition-colors"
            >
              Demo
            </Link>
            <Link
              href="/terminal"
              className="inline-flex items-center gap-1 text-zinc-300 hover:text-[#00FF41]"
            >
              <Terminal className="h-4 w-4" />
              Terminal
            </Link>
            <Link
              href="/settings"
              className="text-zinc-400 hover:text-white transition-colors"
            >
              Settings
            </Link>
            <Link
              href="/auth/login"
              className="text-zinc-400 hover:text-white transition-colors"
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
            Hybrid auditor · local agent · cloud recall
          </motion.p>
          <motion.h1
            initial={{ opacity: 0, y: 24 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.55 }}
            className="max-w-3xl text-4xl font-semibold leading-tight text-white sm:text-5xl sm:leading-tight"
          >
            Local discovery.
            <span className="text-[#00FF41]"> Service truth.</span>
            <span className="block text-zinc-500 text-2xl sm:text-3xl font-normal mt-2">
              Hacker noir for the machine you own.
            </span>
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 0.2 }}
            className="mt-6 max-w-2xl text-zinc-400 leading-relaxed"
          >
            TerminScan pairs a locked-down Node scanner with a Supabase-backed
            dashboard: open ports, grabbed banners, and NVD-flavored findings — always in
            the spirit of defensive hardening.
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
              href="/demo"
              className="inline-flex items-center gap-2 rounded-lg border border-zinc-700 px-5 py-3 text-sm text-zinc-200 hover:border-[#00FF41]/50 hover:text-[#00FF41]"
            >
              View demo shell
            </Link>
          </motion.div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16 sm:px-6 border-t border-white/5">
        <motion.h2
          {...fade}
          className="font-mono text-xs uppercase tracking-[0.25em] text-zinc-500 mb-10"
        >
          Workflow
        </motion.h2>
        <div className="grid gap-8 md:grid-cols-3">
          {[
            {
              step: "01",
              title: "Local discovery",
              desc: "The agent maps listening TCP services on loopback and your private interfaces — ports 1–1024 only.",
              icon: Radar,
            },
            {
              step: "02",
              title: "Service identification",
              desc: "Banner-style probes (where safe) hint at product-line and version so you are not guessing blind.",
              icon: Fingerprint,
            },
            {
              step: "03",
              title: "CVE mapping",
              desc: "Findings are reconciled with NVD signals and cached for fast re-read in your terminal history.",
              icon: Bug,
            },
          ].map((item, i) => (
            <motion.div
              key={item.step}
              {...fade}
              transition={{ duration: 0.45, delay: i * 0.06 }}
              className="rounded-xl border border-zinc-800 bg-zinc-950/60 p-6"
            >
              <div className="mb-4 flex items-center justify-between">
                <span className="font-mono text-[#00FF41]/60">{item.step}</span>
                <item.icon className="h-6 w-6 text-[#00FF41]" />
              </div>
              <h3 className="text-lg font-medium text-white">{item.title}</h3>
              <p className="mt-2 text-sm text-zinc-400 leading-relaxed">{item.desc}</p>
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
            Start here if this is your first scan.
          </h2>
          <p className="mt-4 text-sm leading-7 text-zinc-400 sm:text-base">
            This project is designed to feel like a security terminal, but the workflow is
            straightforward. Follow these steps in order and you will be able to sign in,
            run a safe local scan, and understand what the output means.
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
            Command Quick Reference
          </p>
          <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {[
              ["HELP", "Shows the available terminal commands."],
              ["SCAN", "Runs the local TCP scan against allowed targets."],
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
              <h3 className="text-lg font-semibold text-amber-100">
                Ethical guardrail
              </h3>
              <p className="mt-2 text-sm text-amber-100/80 leading-relaxed">
                TerminScan is intended <strong>strictly</strong> for personal systems,
                lab equipment, or environments where you hold explicit written
                permission. It is not a weapon for probing third-party networks. You are
                responsible for complying with applicable laws and policies.
              </p>
            </div>
          </div>
        </motion.div>
      </section>

      <footer className="border-t border-white/5 py-8 text-center text-xs text-zinc-600">
        TerminScan · educational hardening stack
      </footer>
    </div>
  );
}
