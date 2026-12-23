"use client";

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  useTransition,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { signOut as firebaseSignOut } from "firebase/auth";
import { apiClient } from "@/lib/api-client";
import { getFirebaseAuth } from "@/lib/firebase-client";
import { BrainRepsLogo } from "./brainreps-logo";
import type { User } from "@/lib/types";

interface AuthContextValue {
  user: User | null;
  enrolledCount: number;
  isLoading: boolean;
  isSigningOut: boolean;
  refreshSession: () => Promise<void>;
  setSessionState: (user: User | null, enrolledCount: number) => void;
  adjustEnrolledCount: (delta: number) => void;
  logout: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const pathname = usePathname();
  const [user, setUser] = useState<User | null>(null);
  const [enrolledCount, setEnrolledCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [showFarewell, setShowFarewell] = useState(false);
  const [minDelayDone, setMinDelayDone] = useState(false);
  const [logoutRequestDone, setLogoutRequestDone] = useState(false);
  const [isNavPending, startNavTransition] = useTransition();

  const refreshSession = useCallback(async () => {
    try {
      const res = await apiClient.api.v1.auth.me.$get();
      if (res.ok) {
        const data = await res.json();
        setUser(data.user);
        setEnrolledCount(data.enrolledCount);
      }
    } catch (err) {
      console.error("Failed to load session", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void refreshSession();
  }, [refreshSession]);

  // Dismiss farewell card only once logout, minimum display time, and `/` navigation have all settled
  useEffect(() => {
    if (
      showFarewell &&
      logoutRequestDone &&
      minDelayDone &&
      !isNavPending &&
      pathname === "/" &&
      !user
    ) {
      setShowFarewell(false);
    }
  }, [showFarewell, logoutRequestDone, minDelayDone, isNavPending, pathname, user]);

  // Safety timeout so farewell overlay can never get stuck on unexpected network failure
  useEffect(() => {
    if (!showFarewell) return;
    const guardTimer = setTimeout(() => {
      setShowFarewell(false);
    }, 4500);
    return () => clearTimeout(guardTimer);
  }, [showFarewell]);

  const setSessionState = useCallback((nextUser: User | null, nextCount: number) => {
    setUser(nextUser);
    setEnrolledCount(nextCount);
  }, []);

  const adjustEnrolledCount = useCallback((delta: number) => {
    setEnrolledCount((prev) => Math.max(0, prev + delta));
  }, []);

  const logout = useCallback(async () => {
    setShowFarewell(true);
    setMinDelayDone(false);
    setLogoutRequestDone(false);

    setTimeout(() => {
      setMinDelayDone(true);
    }, 950);

    const fbAuth = getFirebaseAuth();
    if (fbAuth) {
      void firebaseSignOut(fbAuth).catch(() => {});
    }

    try {
      await apiClient.api.v1.auth.logout.$post();
    } catch {
      // Proceed to clear local state and redirect home even if logout request failed
    } finally {
      setLogoutRequestDone(true);
      startNavTransition(() => {
        setUser(null);
        setEnrolledCount(0);
        if (pathname !== "/") {
          router.replace("/");
        } else {
          router.refresh();
        }
      });
    }
  }, [pathname, router]);

  return (
    <AuthContext.Provider
      value={{
        user,
        enrolledCount,
        isLoading,
        isSigningOut: showFarewell,
        refreshSession,
        setSessionState,
        adjustEnrolledCount,
        logout,
      }}
    >
      {children}

      <AnimatePresence>
        {showFarewell && (
          <motion.div
            key="signout-farewell-overlay"
            role="status"
            aria-live="polite"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            className="fixed inset-0 z-[80] flex items-center justify-center bg-stone-50/95 p-4 backdrop-blur-md"
          >
            <motion.div
              initial={{ opacity: 0, scale: 0.94, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: -6 }}
              transition={{ duration: 0.28, ease: [0.16, 1, 0.3, 1] }}
              className="w-full max-w-sm rounded-3xl border border-stone-200/90 bg-white p-8 text-center shadow-2xl"
            >
              <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 ring-1 ring-orange-200/80">
                <BrainRepsLogo size="md" />
              </div>

              <h2 className="mt-5 text-xl font-extrabold tracking-tight text-stone-900">
                Hope you come back soon!
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-stone-600">
                Your enrolled courses and progress are safely saved. Signing you out cleanly...
              </p>

              <div className="mt-6 h-1.5 w-full overflow-hidden rounded-full bg-stone-100">
                <motion.div
                  className="h-full origin-left rounded-full bg-gradient-to-r from-orange-500 to-amber-500"
                  initial={{ scaleX: 0 }}
                  animate={{ scaleX: 1 }}
                  transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1] }}
                />
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error("useAuth must be used inside AuthProvider");
  }
  return ctx;
}
