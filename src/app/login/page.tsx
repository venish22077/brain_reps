"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { AlertCircle, Check, Eye, EyeOff, Loader2, Lock, Mail } from "lucide-react";
import { signInWithEmailAndPassword } from "firebase/auth";
import { BrainRepsLogo } from "@/components/brainreps-logo";
import { apiClient } from "@/lib/api-client";
import { getFirebaseAuth } from "@/lib/firebase-client";
import { useAuth } from "@/components/auth-provider";
import { SocialAuthPanel } from "@/components/social-auth-panel";
import { AuthSplitLayout } from "@/components/auth-split-layout";
import { EMAIL_REGEX, cn, sanitizeEmailInput } from "@/lib/utils";

interface LoginFieldErrors {
  email?: string;
  password?: string;
}

function FieldAlert({ id, message }: { id: string; message?: string }) {
  return (
    <AnimatePresence initial={false}>
      {message && (
        <motion.p
          key={message}
          id={id}
          role="alert"
          initial={{ opacity: 0, y: -4, height: 0 }}
          animate={{ opacity: 1, y: 0, height: "auto" }}
          exit={{ opacity: 0, y: -4, height: 0 }}
          transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
          className="mt-1.5 flex items-center gap-1.5 overflow-hidden text-xs font-medium text-rose-600"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{message}</span>
        </motion.p>
      )}
    </AnimatePresence>
  );
}

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/";
  const justRegistered = searchParams.get("registered") === "1";
  const prefilledEmail = searchParams.get("email") || "";
  const { setSessionState } = useAuth();

  const [email, setEmail] = useState(prefilledEmail);
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<LoginFieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const validate = (): LoginFieldErrors => {
    const errors: LoginFieldErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      errors.email = "Please enter your email address.";
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      errors.email = "Please enter a valid email address (e.g. name@domain.com).";
    }

    if (!password) {
      errors.password = "Please enter your password.";
    } else if (/\s/.test(password)) {
      errors.password = "Password cannot contain spaces.";
    }

    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const errors = validate();
    setFieldErrors(errors);
    if (Object.keys(errors).length > 0) {
      const firstKey = errors.email ? "email" : "password";
      document.getElementById(firstKey)?.focus();
      return;
    }

    setSubmitting(true);

    try {
      const fbAuth = getFirebaseAuth();
      if (fbAuth) {
        const cred = await signInWithEmailAndPassword(fbAuth, email.trim(), password);
        const idToken = await cred.user.getIdToken();
        const res = await apiClient.api.v1.auth.firebase.$post({
          json: { idToken },
        });
        const data = await res.json();
        if (!res.ok || !("user" in data)) {
          const message =
            "error" in data && typeof data.error === "string"
              ? data.error
              : "Could not complete sign in.";
          setError(message);
          return;
        }
        setSessionState(data.user, data.enrolledCount);
        router.push(nextUrl);
        return;
      }

      const res = await apiClient.api.v1.auth.login.$post({
        json: {
          email: email.trim(),
          password,
        },
      });
      const data = await res.json();

      if (!res.ok || !("user" in data)) {
        const message =
          "error" in data && typeof data.error === "string"
            ? data.error
            : "Invalid email address or password.";
        setError(message);
        return;
      }

      setSessionState(data.user, data.enrolledCount);
      router.push(nextUrl);
    } catch (err) {
      const code =
        err && typeof err === "object" && "code" in err && typeof err.code === "string"
          ? err.code
          : "";
      if (
        code === "auth/invalid-credential" ||
        code === "auth/wrong-password" ||
        code === "auth/user-not-found"
      ) {
        setError("Invalid email address or password.");
      } else if (code === "auth/invalid-email") {
        setFieldErrors((prev) => ({ ...prev, email: "Please enter a valid email address." }));
      } else if (code === "auth/too-many-requests") {
        setError("Too many failed attempts. Please wait a bit before trying again.");
      } else {
        setError("Unable to reach the server. Please try again.");
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <AuthSplitLayout>
      <div className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="flex flex-col items-start text-left">
          <Link
            href="/"
            aria-label="Go to BrainReps home"
            className="transition-opacity hover:opacity-85"
          >
            <BrainRepsLogo size="md" />
          </Link>
          <h1 className="mt-3 text-xl font-extrabold tracking-tight text-stone-900 sm:text-2xl">
            Sign in
          </h1>
          <p className="mt-0.5 text-xs text-stone-500 sm:text-sm">
            Pick up where you left off.
          </p>
        </div>

        <AnimatePresence initial={false}>
          {justRegistered && !error && (
            <motion.div
              key="registered-notice"
              role="status"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="mt-4 flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-3.5 py-2.5 text-xs font-medium text-emerald-800"
            >
              <Check className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>Account created! Sign in with your registered email and password.</span>
            </motion.div>
          )}
        </AnimatePresence>

        <AnimatePresence initial={false}>
          {error && (
            <motion.div
              key={error}
              role="alert"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="mt-4 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              {error}
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-3">
          <div>
            <label htmlFor="email" className="mb-1.5 block text-xs font-semibold text-stone-700">
              Email address
            </label>
            <div className="relative">
              <Mail
                className={cn(
                  "pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2",
                  fieldErrors.email ? "text-rose-500" : "text-stone-400"
                )}
              />
              <input
                id="email"
                name="email"
                type="email"
                inputMode="email"
                autoComplete="email"
                autoCapitalize="none"
                spellCheck={false}
                aria-invalid={Boolean(fieldErrors.email)}
                aria-describedby={fieldErrors.email ? "email-error" : undefined}
                value={email}
                onChange={(e) => {
                  const { value, error: inputErr } = sanitizeEmailInput(e.target.value);
                  setEmail(value);
                  setFieldErrors((prev) => ({ ...prev, email: inputErr }));
                }}
                onBlur={() => {
                  const trimmed = email.trim();
                  if (trimmed && !EMAIL_REGEX.test(trimmed)) {
                    setFieldErrors((prev) => ({
                      ...prev,
                      email: "Please enter a valid email address (e.g. name@domain.com).",
                    }));
                  }
                }}
                className={cn(
                  "w-full rounded-xl border bg-stone-50 py-2.5 pl-10 pr-3.5 text-sm text-stone-900 focus:bg-white focus:outline-none focus:ring-2",
                  fieldErrors.email
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-stone-200 focus:border-orange-500 focus:ring-orange-500/20"
                )}
              />
            </div>
            <FieldAlert id="email-error" message={fieldErrors.email} />
          </div>

          <div>
            <label
              htmlFor="password"
              className="mb-1.5 block text-xs font-semibold text-stone-700"
            >
              Password
            </label>
            <div className="relative">
              <Lock
                className={cn(
                  "pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2",
                  fieldErrors.password ? "text-rose-500" : "text-stone-400"
                )}
              />
              <input
                id="password"
                name="password"
                type={showPassword ? "text" : "password"}
                autoComplete="current-password"
                aria-invalid={Boolean(fieldErrors.password)}
                aria-describedby={fieldErrors.password ? "password-error" : undefined}
                value={password}
                onKeyDown={(e) => setCapsLockOn(e.getModifierState("CapsLock"))}
                onKeyUp={(e) => setCapsLockOn(e.getModifierState("CapsLock"))}
                onBlur={() => setCapsLockOn(false)}
                onChange={(e) => {
                  const val = e.target.value;
                  setPassword(val);
                  setFieldErrors((prev) => ({
                    ...prev,
                    password: /\s/.test(val) ? "Password cannot contain spaces." : undefined,
                  }));
                }}
                className={cn(
                  "w-full rounded-xl border bg-stone-50 py-2.5 pl-10 pr-10 text-sm text-stone-900 focus:bg-white focus:outline-none focus:ring-2",
                  fieldErrors.password
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-stone-200 focus:border-orange-500 focus:ring-orange-500/20"
                )}
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                aria-label={showPassword ? "Hide password" : "Show password"}
                aria-pressed={showPassword}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-lg p-1 text-stone-400 transition-colors hover:bg-stone-200/70 hover:text-stone-700 focus:outline-none focus:ring-2 focus:ring-orange-500/30"
              >
                {showPassword ? (
                  <EyeOff className="h-4 w-4" />
                ) : (
                  <Eye className="h-4 w-4" />
                )}
              </button>
            </div>
            <FieldAlert id="password-error" message={fieldErrors.password} />
            <AnimatePresence initial={false}>
              {capsLockOn && (
                <motion.p
                  key="caps-lock-alert"
                  role="status"
                  initial={{ opacity: 0, y: -4, height: 0 }}
                  animate={{ opacity: 1, y: 0, height: "auto" }}
                  exit={{ opacity: 0, y: -4, height: 0 }}
                  transition={{ duration: 0.16 }}
                  className="mt-1.5 flex items-center gap-1.5 overflow-hidden text-[11px] font-medium text-amber-700"
                >
                  <AlertCircle className="h-3.5 w-3.5 shrink-0" />
                  <span>Caps Lock is on</span>
                </motion.p>
              )}
            </AnimatePresence>
            {password.length > 0 && !fieldErrors.password && (
              <div className="mt-1.5 flex items-center gap-2 text-[11px]">
                <span
                  className={cn(
                    "inline-flex items-center gap-1 font-medium",
                    password.length >= 8 ? "text-emerald-600" : "text-amber-600"
                  )}
                >
                  {password.length >= 8 ? (
                    <Check className="h-3 w-3" />
                  ) : (
                    <AlertCircle className="h-3 w-3" />
                  )}
                  {password.length >= 8
                    ? "Password length looks good"
                    : `${8 - password.length} more chars for 8+ minimum`}
                </span>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-orange-700 disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Sign In
          </button>
        </form>

        <div className="my-4 flex items-center gap-3">
          <div className="h-px flex-1 bg-stone-200" />
          <span className="text-[11px] font-semibold uppercase tracking-wide text-stone-400">
            Or
          </span>
          <div className="h-px flex-1 bg-stone-200" />
        </div>

        <SocialAuthPanel />

        <p className="mt-4 text-center text-xs text-stone-600 sm:text-sm">
          New here?{" "}
          <Link
            href={
              nextUrl !== "/courses"
                ? `/register?next=${encodeURIComponent(nextUrl)}`
                : "/register"
            }
            className="font-semibold text-orange-600 hover:text-orange-700 hover:underline"
          >
            Create an account
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
}

export default function LoginPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-14">
          <div className="h-96 animate-pulse rounded-2xl border border-stone-200 bg-white" />
        </div>
      }
    >
      <LoginForm />
    </Suspense>
  );
}
