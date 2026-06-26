"use client";

import Link from "next/link";
import { motion } from "framer-motion";
import { Shield } from "lucide-react";

export default function AuthShell({ title, subtitle, children }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.35 }}
      className="w-full max-w-md"
    >
      <div className="mb-8 text-center">
        <Link
          href="/"
          className="inline-flex items-center gap-2 text-[#00FF41] font-mono text-sm tracking-widest uppercase mb-4"
        >
          <Shield className="h-5 w-5" aria-hidden />
          TerminScan
        </Link>
        <h1 className="text-2xl font-semibold text-white">{title}</h1>
        {subtitle ? (
          <p className="mt-2 text-sm text-zinc-400">{subtitle}</p>
        ) : null}
      </div>
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/50 p-6 shadow-xl backdrop-blur">
        {children}
      </div>
    </motion.div>
  );
}
