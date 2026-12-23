"use client";

import { Suspense, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { AlertCircle, BookOpen, Check, Eye, EyeOff, Loader2, Lock, Mail, User } from "lucide-react";
import { createUserWithEmailAndPassword, signOut, updateProfile } from "firebase/auth";
import { AnimatePresence, motion } from "motion/react";
import { BrainRepsLogo } from "@/components/brainreps-logo";
import { apiClient } from "@/lib/api-client";
import { getFirebaseAuth } from "@/lib/firebase-client";
import { SocialAuthPanel } from "@/components/social-auth-panel";
import { AuthSplitLayout } from "@/components/auth-split-layout";
import {
  EMAIL_REGEX,
  FULL_NAME_REGEX,
  cn,
  sanitizeAndCapitalizeName,
  sanitizeEmailInput,
} from "@/lib/utils";

const majorOptions = [
  "Data & AI Engineering",
  "Software Engineering",
  "Cloud & DevOps",
  "Product Management",
  "Business & Finance Analytics",
  "Exploring Career Tracks",
];

interface RegisterFieldErrors {
  name?: string;
  email?: string;
  major?: string;
  password?: string;
  confirmPassword?: string;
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
          className="mt-1 flex items-center gap-1 overflow-hidden text-[11px] font-medium text-rose-600"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" />
          <span>{message}</span>
        </motion.p>
      )}
    </AnimatePresence>
  );
}

function RegisterForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get("next") || "/";

  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [major, setMajor] = useState("Software Engineering");
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [capsLockOn, setCapsLockOn] = useState(false);
  const [fieldErrors, setFieldErrors] = useState<RegisterFieldErrors>({});
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const clearFieldError = (field: keyof RegisterFieldErrors) => {
    setFieldErrors((prev) => (prev[field] ? { ...prev, [field]: undefined } : prev));
  };

  const validate = (): RegisterFieldErrors => {
    const errors: RegisterFieldErrors = {};
    const trimmedName = name.trim();
    const trimmedEmail = email.trim();

    if (!trimmedName) {
      errors.name = "Please enter your full name.";
    } else if (!FULL_NAME_REGEX.test(trimmedName)) {
      errors.name = "Full name can only contain letters and spaces.";
    } else if (trimmedName.length < 2) {
      errors.name = "Full name must be at least 2 characters.";
    }

    if (!trimmedEmail) {
      errors.email = "Please enter your email address.";
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      errors.email = "Please enter a valid email address (e.g. name@domain.com).";
    }

    if (!major.trim()) {
      errors.major = "Please select your target career track.";
    }

    if (!password) {
      errors.password = "Please enter a password.";
    } else if (/\s/.test(password)) {
      errors.password = "Password cannot contain spaces.";
    } else if (password.length < 8) {
      errors.password = "Password must be at least 8 characters.";
    }

    if (!confirmPassword) {
      errors.confirmPassword = "Please confirm your password.";
    } else if (password !== confirmPassword) {
      errors.confirmPassword = "Passwords do not match.";
    }

    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const errors = validate();
    setFieldErrors(errors);
    const firstInvalid = (
      ["name", "email", "major", "password", "confirmPassword"] as const
    ).find((key) => errors[key]);
    if (firstInvalid) {
      document.getElementById(firstInvalid)?.focus();
      return;
    }

    const redirectToLogin = () => {
      const loginParams = new URLSearchParams({
        registered: "1",
        email: email.trim(),
      });
      if (nextUrl && nextUrl !== "/") {
        loginParams.set("next", nextUrl);
      }
      router.push(`/login?${loginParams.toString()}`);
    };

    setSubmitting(true);
    try {
      const fbAuth = getFirebaseAuth();
      if (fbAuth) {
        const cred = await createUserWithEmailAndPassword(fbAuth, email.trim(), password);
        const profilePromise = updateProfile(cred.user, { displayName: name.trim() }).catch(
          () => {}
        );
        const idToken = await cred.user.getIdToken();
        const [, res] = await Promise.all([
          profilePromise,
          apiClient.api.v1.auth.firebase.$post({
            json: {
              idToken,
              name: name.trim(),
              major,
              intent: "register",
            },
          }),
        ]);
        const data = await res.json();
        try {
          await signOut(fbAuth);
        } catch {
          // Ignore sign-out cleanup errors
        }
        if (!res.ok || !("user" in data)) {
          const message =
            "error" in data && typeof data.error === "string"
              ? data.error
              : "Could not create your account. Please check your details.";
          setError(message);
          return;
        }
        redirectToLogin();
        return;
      }

      const res = await apiClient.api.v1.auth.register.$post({
        json: {
          name: name.trim(),
          email: email.trim(),
          password,
          major,
        },
      });
      const data = await res.json();

      if (!res.ok || !("user" in data)) {
        const message =
          "error" in data && typeof data.error === "string"
            ? data.error
            : "Could not create your account. Please check your details.";
        setError(message);
        return;
      }

      redirectToLogin();
    } catch (err) {
      const code =
        err && typeof err === "object" && "code" in err && typeof err.code === "string"
          ? err.code
          : "";
      if (code === "auth/email-already-in-use") {
        setError("User already exists. Please sign in instead.");
      } else if (code === "auth/weak-password") {
        setFieldErrors((prev) => ({
          ...prev,
          password: "Password is too weak. Please use at least 8 characters.",
        }));
      } else if (code === "auth/invalid-email") {
        setFieldErrors((prev) => ({ ...prev, email: "Please enter a valid email address." }));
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
          <h1 className="mt-2.5 text-xl font-extrabold tracking-tight text-stone-900 sm:text-2xl">
            Create account
          </h1>
          <p className="mt-0.5 text-xs text-stone-500 sm:text-sm">
            Start learning in minutes.
          </p>
        </div>

        <AnimatePresence initial={false}>
          {error && (
            <motion.div
              key={error}
              role="alert"
              initial={{ opacity: 0, y: -6 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className="mt-3.5 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700"
            >
              <span>{error}</span>
              {error.toLowerCase().includes("already exists") && (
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
            </motion.div>
          )}
        </AnimatePresence>

        <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-2.5">
          <div>
            <label htmlFor="name" className="mb-1.5 block text-xs font-semibold text-stone-700">
              Full name
            </label>
            <div className="relative">
              <User
                className={cn(
                  "pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2",
                  fieldErrors.name ? "text-rose-500" : "text-stone-400"
                )}
              />
              <input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                autoCapitalize="words"
                aria-invalid={Boolean(fieldErrors.name)}
                aria-describedby={fieldErrors.name ? "name-error" : undefined}
                value={name}
                onChange={(e) => {
                  const { value, error: inputErr } = sanitizeAndCapitalizeName(e.target.value);
                  setName(value);
                  setFieldErrors((prev) => ({ ...prev, name: inputErr }));
                }}
                className={cn(
                  "w-full rounded-xl border bg-stone-50 py-2.5 pl-10 pr-3.5 text-sm text-stone-900 focus:bg-white focus:outline-none focus:ring-2",
                  fieldErrors.name
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-stone-200 focus:border-orange-500 focus:ring-orange-500/20"
                )}
              />
            </div>
            <FieldAlert id="name-error" message={fieldErrors.name} />
          </div>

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
            <label htmlFor="major" className="mb-1 block text-xs font-semibold text-stone-700">
              Career track
            </label>
            <div className="relative">
              <BookOpen
                className={cn(
                  "pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2",
                  fieldErrors.major ? "text-rose-500" : "text-stone-400"
                )}
              />
              <select
                id="major"
                name="major"
                aria-invalid={Boolean(fieldErrors.major)}
                aria-describedby={fieldErrors.major ? "major-error" : undefined}
                value={major}
                onChange={(e) => {
                  setMajor(e.target.value);
                  clearFieldError("major");
                }}
                className={cn(
                  "w-full rounded-xl border bg-stone-50 py-2.5 pl-10 pr-3.5 text-sm text-stone-900 focus:bg-white focus:outline-none focus:ring-2",
                  fieldErrors.major
                    ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                    : "border-stone-200 focus:border-orange-500 focus:ring-orange-500/20"
                )}
              >
                {majorOptions.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
            <FieldAlert id="major-error" message={fieldErrors.major} />
          </div>

          <div className="grid gap-2.5 sm:grid-cols-2">
            <div>
              <label
                htmlFor="password"
                className="mb-1 block text-xs font-semibold text-stone-700"
              >
                Password
              </label>
              <div className="relative">
                <Lock
                  className={cn(
                    "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2",
                    fieldErrors.password ? "text-rose-500" : "text-stone-400"
                  )}
                />
                <input
                  id="password"
                  name="password"
                  type={showPassword ? "text" : "password"}
                  autoComplete="new-password"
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
                      confirmPassword:
                        confirmPassword && !val.startsWith(confirmPassword)
                          ? "Passwords do not match."
                          : confirmPassword && val === confirmPassword
                            ? undefined
                            : prev.confirmPassword,
                    }));
                  }}
                  className={cn(
                    "w-full rounded-xl border bg-stone-50 py-2 pl-9 pr-9 text-sm text-stone-900 focus:bg-white focus:outline-none focus:ring-2",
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
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-stone-400 transition-colors hover:bg-stone-200/70 hover:text-stone-700 focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                >
                  {showPassword ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
              <FieldAlert id="password-error" message={fieldErrors.password} />
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="mb-1 block text-xs font-semibold text-stone-700"
              >
                Confirm password
              </label>
              <div className="relative">
                <Lock
                  className={cn(
                    "pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2",
                    fieldErrors.confirmPassword ? "text-rose-500" : "text-stone-400"
                  )}
                />
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? "text" : "password"}
                  autoComplete="new-password"
                  aria-invalid={Boolean(fieldErrors.confirmPassword)}
                  aria-describedby={
                    fieldErrors.confirmPassword ? "confirmPassword-error" : undefined
                  }
                  value={confirmPassword}
                  onChange={(e) => {
                    const val = e.target.value;
                    setConfirmPassword(val);
                    setFieldErrors((prev) => ({
                      ...prev,
                      confirmPassword:
                        val && !password.startsWith(val)
                          ? "Passwords do not match."
                          : undefined,
                    }));
                  }}
                  onBlur={() => {
                    if (confirmPassword && confirmPassword !== password) {
                      setFieldErrors((prev) => ({
                        ...prev,
                        confirmPassword: "Passwords do not match.",
                      }));
                    }
                  }}
                  className={cn(
                    "w-full rounded-xl border bg-stone-50 py-2 pl-9 pr-9 text-sm text-stone-900 focus:bg-white focus:outline-none focus:ring-2",
                    fieldErrors.confirmPassword
                      ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                      : "border-stone-200 focus:border-orange-500 focus:ring-orange-500/20"
                  )}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={
                    showConfirmPassword ? "Hide confirm password" : "Show confirm password"
                  }
                  aria-pressed={showConfirmPassword}
                  className="absolute right-2 top-1/2 -translate-y-1/2 rounded-lg p-1 text-stone-400 transition-colors hover:bg-stone-200/70 hover:text-stone-700 focus:outline-none focus:ring-2 focus:ring-orange-500/30"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-3.5 w-3.5" />
                  ) : (
                    <Eye className="h-3.5 w-3.5" />
                  )}
                </button>
              </div>
              <FieldAlert id="confirmPassword-error" message={fieldErrors.confirmPassword} />
            </div>
          </div>

          {/* Compact Password Game Strength Checklist */}
          {(password.length > 0 || capsLockOn) && (
            <div className="rounded-xl border border-stone-200/80 bg-stone-50/80 px-3 py-2">
              {capsLockOn && (
                <p className="mb-1 flex items-center gap-1 text-[11px] font-medium text-amber-700">
                  <AlertCircle className="h-3 w-3 shrink-0" />
                  Caps Lock is on
                </p>
              )}
              {(() => {
                const rules = [
                  { label: "8+ chars", met: password.length >= 8 },
                  { label: "Uppercase", met: /[A-Z]/.test(password) },
                  { label: "Number", met: /\d/.test(password) },
                  { label: "Symbol", met: /[^A-Za-z0-9]/.test(password) },
                ];
                const score = rules.filter((r) => r.met).length;
                const barColor =
                  score <= 1
                    ? "bg-rose-500"
                    : score === 2
                      ? "bg-amber-500"
                      : score === 3
                        ? "bg-orange-500"
                        : "bg-emerald-500";
                return (
                  <div className="space-y-1.5">
                    <div className="grid grid-cols-4 gap-1">
                      {[1, 2, 3, 4].map((step) => (
                        <span
                          key={step}
                          className={cn(
                            "h-1 rounded-full transition-colors duration-200",
                            score >= step ? barColor : "bg-stone-200"
                          )}
                        />
                      ))}
                    </div>
                    <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                      {rules.map((rule) => (
                        <span
                          key={rule.label}
                          className={cn(
                            "inline-flex items-center gap-1 text-[10px] font-semibold transition-colors",
                            rule.met ? "text-emerald-600" : "text-stone-400"
                          )}
                        >
                          <Check className={cn("h-3 w-3", rule.met ? "opacity-100" : "opacity-35")} />
                          {rule.label}
                        </span>
                      ))}
                    </div>
                  </div>
                );
              })()}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting}
            className="mt-1 flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-orange-700 disabled:opacity-60"
          >
            {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
            Create Account
          </button>
        </form>

        <div className="my-3.5 flex items-center gap-3">
          <div className="h-px flex-1 bg-stone-200" />
          <span className="text-[11px] font-semibold uppercase tracking-wide text-stone-400">
            Or
          </span>
          <div className="h-px flex-1 bg-stone-200" />
        </div>

        <SocialAuthPanel mode="register" />

        <p className="mt-3.5 text-center text-xs text-stone-600 sm:text-sm">
          Have an account?{" "}
          <Link
            href={
              nextUrl !== "/courses"
                ? `/login?next=${encodeURIComponent(nextUrl)}`
                : "/login"
            }
            className="font-semibold text-orange-600 hover:text-orange-700 hover:underline"
          >
            Sign in
          </Link>
        </p>
      </div>
    </AuthSplitLayout>
  );
}

export default function RegisterPage() {
  return (
    <Suspense
      fallback={
        <div className="mx-auto max-w-md px-4 py-12">
          <div className="h-[520px] animate-pulse rounded-2xl border border-stone-200 bg-white" />
        </div>
      }
    >
      <RegisterForm />
    </Suspense>
  );
}
