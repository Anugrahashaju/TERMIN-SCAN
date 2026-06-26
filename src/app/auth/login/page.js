import { Suspense } from "react";
import LoginForm from "@/components/auth/LoginForm";

export const metadata = {
  title: "Sign in · TerminScan",
};

function LoginFallback() {
  return (
    <div className="w-full max-w-md h-64 rounded-xl border border-zinc-800 bg-zinc-900/50 animate-pulse" />
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<LoginFallback />}>
      <LoginForm />
    </Suspense>
  );
}
