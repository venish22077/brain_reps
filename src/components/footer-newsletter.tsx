"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, ArrowRight, CheckCircle2 } from "lucide-react";
import { cn } from "@/lib/utils";

const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function FooterNewsletter() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [subscribed, setSubscribed] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = email.trim();
    if (!trimmed) {
      setError("Please enter your email address.");
      return;
    }
    if (!emailRegex.test(trimmed)) {
      setError("Please enter a valid email address.");
      return;
    }
    setError(null);
    setSubscribed(true);
    setEmail("");
  };

  if (subscribed) {
    return (
      <div className="mt-4 inline-flex items-center gap-2 rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-3.5 py-2.5 text-xs font-medium text-emerald-200">
        <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
        <span>You&apos;re subscribed to new track updates.</span>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-4 max-w-sm">
      <div className="flex gap-2">
        <input
          type="email"
          value={email}
          aria-invalid={Boolean(error)}
          aria-describedby={error ? "newsletter-email-error" : undefined}
          onChange={(e) => {
            setEmail(e.target.value);
            if (error) setError(null);
          }}
          placeholder="Enter your email"
          aria-label="Email address for course updates"
          className={cn(
            "min-w-0 flex-1 rounded-xl border bg-stone-900 px-3.5 py-2.5 text-sm text-white placeholder:text-stone-400 focus:outline-none focus:ring-2",
            error
              ? "border-rose-500 focus:border-rose-500 focus:ring-rose-500/25"
              : "border-stone-700 focus:border-orange-500 focus:ring-orange-500/25"
          )}
        />
        <button
          type="submit"
          aria-label="Subscribe"
          className="inline-flex shrink-0 items-center justify-center rounded-xl bg-orange-600 px-3.5 py-2.5 text-white transition-colors hover:bg-orange-500"
        >
          <ArrowRight className="h-4 w-4" />
        </button>
      </div>
      <AnimatePresence initial={false}>
        {error && (
          <motion.p
            key={error}
            id="newsletter-email-error"
            role="alert"
            initial={{ opacity: 0, y: -4, height: 0 }}
            animate={{ opacity: 1, y: 0, height: "auto" }}
            exit={{ opacity: 0, y: -4, height: 0 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="mt-1.5 flex items-center gap-1.5 overflow-hidden text-xs font-medium text-rose-400"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" />
            <span>{error}</span>
          </motion.p>
        )}
      </AnimatePresence>
    </form>
  );
}
