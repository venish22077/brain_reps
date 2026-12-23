"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, UserCircle, X } from "lucide-react";
import { useAuth } from "./auth-provider";

const INCOMPLETE_TRACKS = new Set(["Exploring Career Tracks", "Undeclared", ""]);

export function isProfileIncomplete(user: {
  authProvider?: string;
  major?: string;
  profileCompleted?: boolean;
}): boolean {
  if (user.profileCompleted) return false;
  if (user.authProvider !== "google") return false;
  return INCOMPLETE_TRACKS.has((user.major ?? "").trim());
}

export function ProfileCompletionBanner() {
  const pathname = usePathname();
  const { user } = useAuth();
  const [dismissed, setDismissed] = useState(false);

  const shouldShow =
    Boolean(user) &&
    !dismissed &&
    pathname !== "/profile" &&
    user !== null &&
    isProfileIncomplete(user);

  return (
    <AnimatePresence initial={false}>
      {shouldShow && (
        <motion.div
          key="complete-profile-banner"
          initial={{ opacity: 0, height: 0 }}
          animate={{ opacity: 1, height: "auto" }}
          exit={{ opacity: 0, height: 0 }}
          transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
          role="status"
          className="overflow-hidden border-b border-amber-200 bg-gradient-to-r from-amber-50 via-orange-50 to-amber-50 text-amber-950"
        >
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
            <div className="flex min-w-0 items-center gap-2.5 text-sm">
              <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-orange-600 text-white shadow-xs">
                <UserCircle className="h-3.5 w-3.5" />
              </span>
              <p className="font-medium text-stone-800">
                <span className="font-bold text-stone-900">Complete your profile</span>
                <span className="hidden sm:inline">
                  {" "}
                  — pick your target career track, update your display name, or customize your
                  profile picture.
                </span>
              </p>
            </div>

            <div className="flex shrink-0 items-center gap-2">
              <Link
                href="/profile"
                className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white shadow-xs transition-colors hover:bg-orange-700"
              >
                Complete Profile
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
              <button
                type="button"
                onClick={() => setDismissed(true)}
                aria-label="Dismiss profile reminder"
                className="rounded-md p-1 text-stone-500 transition-colors hover:bg-amber-200/60 hover:text-stone-900"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          </div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
