"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, Loader2, UserRound } from "lucide-react";
import {
  GoogleAuthProvider,
  getAdditionalUserInfo,
  signInAnonymously,
  signInWithPopup,
  signOut,
} from "firebase/auth";
import { apiClient } from "@/lib/api-client";
import { getFirebaseAuth } from "@/lib/firebase-client";
import { useAuth } from "./auth-provider";

interface SocialAuthPanelProps {
  mode?: "login" | "register";
}

interface ProviderStatus {
  firebase: boolean;
  google: boolean;
  guest: boolean;
}

function formatFirebaseError(err: unknown, fallback: string): string {
  const code =
    err && typeof err === "object" && "code" in err && typeof err.code === "string"
      ? err.code
      : "";
  switch (code) {
    case "auth/popup-closed-by-user":
      return "Sign-in window was closed before completing.";
    case "auth/popup-blocked":
      return "Your browser blocked the sign-in popup. Please allow popups and try again.";
    case "auth/unauthorized-domain":
      return "This domain is not authorized in Firebase Console → Authentication → Settings → Authorized domains.";
    case "auth/operation-not-allowed":
      return "This sign-in provider is not enabled yet in Firebase Console → Authentication → Sign-in method.";
    case "auth/too-many-requests":
      return "Too many attempts. Please wait a bit before trying again.";
    case "auth/account-exists-with-different-credential":
      return "An account already exists with the same email using a different sign-in method.";
    default:
      return fallback;
  }
}

function GoogleIcon() {
  return (
    <svg className="h-4 w-4" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#4285F4"
        d="M23.52 12.27c0-.85-.08-1.68-.22-2.48H12v4.69h6.46a5.52 5.52 0 0 1-2.4 3.62v3h3.88c2.27-2.09 3.58-5.17 3.58-8.83z"
      />
      <path
        fill="#34A853"
        d="M12 24c3.24 0 5.95-1.07 7.94-2.9l-3.88-3c-1.07.72-2.45 1.15-4.06 1.15-3.12 0-5.77-2.11-6.71-4.95H1.28v3.11A12 12 0 0 0 12 24z"
      />
      <path
        fill="#FBBC05"
        d="M5.29 14.3a7.2 7.2 0 0 1 0-4.6V6.59H1.28a12 12 0 0 0 0 10.82l4.01-3.11z"
      />
      <path
        fill="#EA4335"
        d="M12 4.75c1.76 0 3.34.61 4.59 1.8l3.44-3.44C17.95 1.19 15.24 0 12 0A12 12 0 0 0 1.28 6.59l4.01 3.11C6.23 6.86 8.88 4.75 12 4.75z"
      />
    </svg>
  );
}

export function SocialAuthPanel({ mode = "login" }: SocialAuthPanelProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/";
  const oauthError = searchParams.get("oauth_error");
  const { setSessionState } = useAuth();

  const [status, setStatus] = useState<ProviderStatus | null>(null);
  const [loadingKey, setLoadingKey] = useState<"google" | "guest" | null>(null);
  const [notice, setNotice] = useState<string | null>(oauthError);

  useEffect(() => {
    const loadProviders = async () => {
      try {
        const res = await apiClient.api.v1.auth.providers.$get();
        if (res.ok) {
          setStatus(await res.json());
        }
      } catch {
        // Leave null and let button click report error
      }
    };
    void loadProviders();
  }, []);

  const exchangeFirebaseToken = async (
    idToken: string,
    intent: "login" | "register" = "login"
  ) => {
    const res = await apiClient.api.v1.auth.firebase.$post({
      json: { idToken, intent },
    });
    const data = await res.json();
    if (!res.ok || !("user" in data)) {
      if (res.status === 409) {
        const fbAuth = getFirebaseAuth();
        if (fbAuth) {
          try {
            await signOut(fbAuth);
          } catch {
            // Ignore cleanup errors
          }
        }
      }
      setNotice(
        "error" in data && typeof data.error === "string"
          ? data.error
          : "Could not establish server session."
      );
      return false;
    }
    setSessionState(data.user, data.enrolledCount);
    router.push(nextUrl);
    return true;
  };

  const handleGoogleClick = async () => {
    setNotice(null);
    setLoadingKey("google");

    const fbAuth = getFirebaseAuth();
    if (fbAuth && status?.firebase) {
      try {
        const googleProvider = new GoogleAuthProvider();
        googleProvider.setCustomParameters({ prompt: "select_account" });
        const cred = await signInWithPopup(fbAuth, googleProvider);
        const additionalInfo = getAdditionalUserInfo(cred);

        if (mode === "register" && additionalInfo?.isNewUser === false) {
          try {
            await signOut(fbAuth);
          } catch {
            // Ignore cleanup errors
          }
          setNotice("User already exists. Please sign in instead.");
          return;
        }

        const idToken = await cred.user.getIdToken();
        await exchangeFirebaseToken(idToken, mode);
      } catch (err) {
        setNotice(formatFirebaseError(err, "Google Sign-In failed. Please try again."));
      } finally {
        setLoadingKey(null);
      }
      return;
    }

    if (status?.google && !status.firebase) {
      const intentParam = mode === "register" ? "&intent=register" : "";
      window.location.href = `/api/v1/auth/oauth/google?next=${encodeURIComponent(nextUrl)}${intentParam}`;
      return;
    }

    try {
      const res = await apiClient.api.v1.auth.oauth[":provider"].$get({
        param: { provider: "google" },
      });
      if (res.redirected) {
        window.location.href = res.url;
        return;
      }
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setNotice(
          typeof data.error === "string"
            ? data.error
            : "Google Sign-In is not configured yet."
        );
      }
    } catch {
      setNotice("Unable to reach the authentication server. Please try again.");
    } finally {
      setLoadingKey(null);
    }
  };

  const handleGuestClick = async () => {
    setNotice(null);
    setLoadingKey("guest");

    const startServerGuestSession = async () => {
      const res = await apiClient.api.v1.auth.guest.$post();
      const data = await res.json();
      if (!res.ok || !("user" in data)) {
        setNotice("Could not start a guest session. Please try again.");
        return;
      }
      setSessionState(data.user, data.enrolledCount);
      router.push(nextUrl);
    };

    try {
      const fbAuth = getFirebaseAuth();
      if (fbAuth && status?.firebase) {
        try {
          const cred = await signInAnonymously(fbAuth);
          const idToken = await cred.user.getIdToken();
          await exchangeFirebaseToken(idToken);
          return;
        } catch (err) {
          const code =
            err && typeof err === "object" && "code" in err && typeof err.code === "string"
              ? err.code
              : "";
          // Fall back seamlessly to local guest session if Anonymous Auth isn't enabled yet in Firebase Console
          if (
            code === "auth/admin-restricted-operation" ||
            code === "auth/operation-not-allowed"
          ) {
            await startServerGuestSession();
            return;
          }
          setNotice(formatFirebaseError(err, "Could not start guest session. Please try again."));
          return;
        }
      }

      await startServerGuestSession();
    } catch {
      setNotice("Unable to reach the authentication server. Please try again.");
    } finally {
      setLoadingKey(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex items-center justify-center gap-2.5">
        <button
          type="button"
          disabled={loadingKey !== null}
          onClick={handleGoogleClick}
          title="Continue with Google"
          aria-label="Continue with Google"
          className="relative inline-flex h-9 w-11 items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-700 shadow-xs transition-colors hover:border-orange-200 hover:bg-orange-50/40 disabled:opacity-60"
        >
          {loadingKey === "google" ? (
            <Loader2 className="h-4 w-4 animate-spin text-orange-600" />
          ) : (
            <GoogleIcon />
          )}
        </button>

        <button
          type="button"
          disabled={loadingKey !== null}
          onClick={handleGuestClick}
          title="Continue as Guest"
          aria-label="Continue as Guest"
          className="inline-flex h-9 w-11 items-center justify-center rounded-xl border border-stone-200 bg-stone-50 text-orange-600 shadow-xs transition-colors hover:border-orange-200 hover:bg-orange-50/70 disabled:opacity-60"
        >
          {loadingKey === "guest" ? (
            <Loader2 className="h-4 w-4 animate-spin text-orange-600" />
          ) : (
            <UserRound className="h-4 w-4" />
          )}
        </button>
      </div>

      <AnimatePresence initial={false}>
        {notice && (
          <motion.div
            key="auth-notice"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.22, ease: [0.16, 1, 0.3, 1] }}
            role="alert"
            className={
              notice.toLowerCase().includes("already exists")
                ? "flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium leading-relaxed text-rose-700"
                : "flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs leading-relaxed text-amber-900"
            }
          >
            <AlertCircle
              className={
                notice.toLowerCase().includes("already exists")
                  ? "mt-0.5 h-4 w-4 shrink-0 text-rose-600"
                  : "mt-0.5 h-4 w-4 shrink-0 text-amber-600"
              }
            />
            <span>
              {notice}
              {notice.toLowerCase().includes("already exists") && (
                <>
                  {" "}
                  <Link
                    href={
                      nextUrl !== "/courses"
                        ? `/login?next=${encodeURIComponent(nextUrl)}`
                        : "/login"
                    }
                    className="font-semibold text-rose-900 underline underline-offset-2 hover:text-orange-700"
                  >
                    Sign in
                  </Link>
                </>
              )}
            </span>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
