"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { House, LoaderCircle } from "lucide-react";

export default function PersistentHomeLink() {
  const pathname = usePathname();
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [manualLoading, setManualLoading] = useState(false);
  const hiddenOnPageHeaderRoutes =
    pathname === "/terminal" || pathname === "/settings";

  useEffect(() => {
    if (!isPending) {
      setManualLoading(false);
    }
  }, [isPending, pathname]);

  if (!pathname || pathname === "/" || hiddenOnPageHeaderRoutes) {
    return null;
  }

  const loading = isPending || manualLoading;

  function handleGoHome() {
    setManualLoading(true);
    startTransition(() => {
      router.push("/");
    });
  }

  return (
    <>
      <div className="pointer-events-none fixed inset-x-0 top-0 z-[72] flex justify-center px-4 pt-3 sm:px-6">
        <AnimatePresence>
          {loading ? (
            <motion.div
              key="route-loading-indicator"
              initial={{ opacity: 0, y: -8, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -8, scale: 0.96 }}
              transition={{ duration: 0.18 }}
              className="pointer-events-none w-full max-w-xs"
            >
              <div className="overflow-hidden rounded-full border border-[#00FF41]/25 bg-black/90 shadow-[0_0_25px_rgba(0,255,65,0.08)] backdrop-blur">
                <div className="flex items-center justify-center gap-2 px-4 py-2 font-mono text-[11px] uppercase tracking-[0.28em] text-[#00FF41]/90">
                  <LoaderCircle className="h-3.5 w-3.5 animate-spin" />
                  <span>Loading</span>
                </div>
                <div className="h-[2px] bg-[#00FF41]/10">
                  <div className="loading-bar h-full w-1/3 rounded-full bg-[linear-gradient(90deg,#00FF41,#8dffad)]" />
                </div>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>

      <div className="pointer-events-none fixed inset-x-0 top-0 z-[70] flex justify-end px-4 py-4 sm:px-6">
        <motion.button
          type="button"
          onClick={handleGoHome}
          disabled={loading}
          whileHover={{ y: -1, boxShadow: "0 0 30px rgba(0,255,65,0.18)" }}
          whileTap={{ scale: 0.95, y: 1 }}
          transition={{ type: "spring", stiffness: 420, damping: 24 }}
          className="pointer-events-auto relative inline-flex items-center gap-2 overflow-hidden rounded-full border border-[#00FF41]/30 bg-black/80 px-4 py-2 font-mono text-xs uppercase tracking-[0.2em] text-[#00FF41] shadow-[0_0_25px_rgba(0,255,65,0.08)] backdrop-blur hover:border-[#00FF41]/60 hover:bg-[#031108] disabled:cursor-wait disabled:opacity-80"
        >
          <motion.span
            aria-hidden
            className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(0,255,65,0.18),transparent_55%)]"
            animate={loading ? { opacity: [0.12, 0.2, 0.12] } : { opacity: 0.1 }}
            transition={{ duration: 1, repeat: loading ? Infinity : 0 }}
          />
          <span className="relative inline-flex items-center gap-2">
            <House className="h-3.5 w-3.5" />
            <span>Home</span>
          </span>
        </motion.button>
      </div>
    </>
  );
}
