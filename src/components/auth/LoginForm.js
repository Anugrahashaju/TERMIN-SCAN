"use client";

import { useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import { isSupabaseConfigured } from "@/lib/supabase/env";
import AuthShell from "./AuthShell";

export default function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirect = searchParams.get("redirect") || "/terminal";
  const authError = searchParams.get("error");
  const authMessage = searchParams.get("message");
  const configured = isSupabaseConfigured();

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState(
    authError === "auth"
      ? "Authentication failed. Try again."
      : authError === "missing_env"
        ? "Add your Supabase URL and a public Supabase key to .env.local before signing in."
        : authMessage === "callback_failed"
          ? "The email confirmation link could not be completed. Request a fresh link and try again."
        : ""
  );
  const [loading, setLoading] = useState(false);

  async function onSubmit(e) {
    e.preventDefault();

    if (!configured) {
      setError("Supabase is not configured. Add your project URL and a public Supabase key to .env.local.");
      return;
    }

    setError("");
    setLoading(true);
    const supabase = createClient();

    if (!supabase) {
      setLoading(false);
      setError("Supabase is not configured. Add your project URL and a public Supabase key to .env.local.");
      return;
    }

    const { error: signError } = await supabase.auth.signInWithPassword({
      email,
      password,
    });
    setLoading(false);
    if (signError) {
      setError(signError.message);
      return;
    }
    router.replace(redirect);
    router.refresh();
  }

  return (
    <AuthShell
      title="Sign in"
      subtitle="Access your TerminScan terminal dashboard."
    >
      <form onSubmit={onSubmit} className="space-y-4">
        {!configured ? (
          <div className="rounded-lg border border-amber-500/30 bg-amber-950/20 px-3 py-3 text-sm text-amber-100">
            <p className="font-mono text-xs uppercase tracking-[0.2em] text-amber-300">
              Supabase setup required
            </p>
            <p className="mt-2 text-amber-100/85">
              Create <code>.env.local</code> with <code>NEXT_PUBLIC_SUPABASE_URL</code> plus either{" "}
              <code>NEXT_PUBLIC_SUPABASE_ANON_KEY</code> or{" "}
              <code>NEXT_PUBLIC_SUPABASE_PUBLISHABLE_DEFAULT_KEY</code>, then restart the dev server.
            </p>
          </div>
        ) : null}
        {error ? (
          <p
            className="text-sm text-red-400 border border-red-900/50 rounded-lg px-3 py-2 bg-red-950/30"
            role="alert"
          >
            {error}
          </p>
        ) : null}
        <div>
          <label
            htmlFor="email"
            className="block text-xs font-mono uppercase tracking-wider text-zinc-500 mb-1"
          >
            Email
          </label>
          <input
            id="email"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-[#00FF41] focus:outline-none focus:ring-1 focus:ring-[#00FF41]"
          />
        </div>
        <div>
          <label
            htmlFor="password"
            className="block text-xs font-mono uppercase tracking-wider text-zinc-500 mb-1"
          >
            Password
          </label>
          <input
            id="password"
            name="password"
            type="password"
            autoComplete="current-password"
            required
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-2 text-sm text-white placeholder:text-zinc-600 focus:border-[#00FF41] focus:outline-none focus:ring-1 focus:ring-[#00FF41]"
          />
        </div>
        <button
          type="submit"
          disabled={loading || !configured}
          className="w-full rounded-lg bg-[#00FF41] py-2.5 text-sm font-semibold text-black hover:bg-[#33ff66] disabled:opacity-50 transition-colors"
        >
          {loading ? "Signing in…" : "Sign in"}
        </button>
        <p className="text-center text-sm text-zinc-500">
          No account?{" "}
          <Link
            href="/auth/register"
            className="text-[#00FF41] hover:underline"
          >
            Register
          </Link>
        </p>
      </form>
    </AuthShell>
  );
}
