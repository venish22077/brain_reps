"use client";

import { useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  ArrowRight,
  BookOpen,
  Camera,
  CheckCircle2,
  Link2,
  Loader2,
  Mail,
  Sparkles,
  Trash2,
  User as UserIcon,
} from "lucide-react";
import { updateProfile as firebaseUpdateProfile } from "firebase/auth";
import { apiClient } from "@/lib/api-client";
import { getFirebaseAuth } from "@/lib/firebase-client";
import type { User } from "@/lib/types";
import { useAuth } from "./auth-provider";
import { UserAvatar } from "./user-avatar";
import { isProfileIncomplete } from "./profile-completion-banner";
import { HeroStaggerItem, MagneticWrap } from "./motion-primitives";
import { FULL_NAME_REGEX, cn, sanitizeAndCapitalizeName } from "@/lib/utils";

const TRACK_OPTIONS = [
  "Data & AI Engineering",
  "Software Engineering",
  "Cloud & DevOps",
  "Product Management",
  "Business & Finance Analytics",
];

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024; // 2 MB raw input (resized client-side)
const AVATAR_SIZE = 256;

interface FieldErrors {
  name?: string;
  major?: string;
  avatarUrl?: string;
  headline?: string;
  bio?: string;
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

/** Resize an uploaded image file to a crisp 256x256 centered square data URL */
function resizeImageToDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error("Could not read image file."));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error("Selected file is not a valid image."));
      img.onload = () => {
        const canvas = document.createElement("canvas");
        canvas.width = AVATAR_SIZE;
        canvas.height = AVATAR_SIZE;
        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Canvas is not available."));
          return;
        }
        const side = Math.min(img.width, img.height);
        const sx = (img.width - side) / 2;
        const sy = (img.height - side) / 2;
        ctx.drawImage(img, sx, sy, side, side, 0, 0, AVATAR_SIZE, AVATAR_SIZE);
        resolve(canvas.toDataURL("image/jpeg", 0.86));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export function ProfileEditor({ initialUser }: { initialUser: User }) {
  const router = useRouter();
  const { enrolledCount, setSessionState } = useAuth();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const hasValidInitialTrack = TRACK_OPTIONS.includes(initialUser.major);

  const [name, setName] = useState(initialUser.name);
  const [major, setMajor] = useState(hasValidInitialTrack ? initialUser.major : "");
  const [avatarUrl, setAvatarUrl] = useState(initialUser.avatarUrl ?? "");
  const [avatarUrlInput, setAvatarUrlInput] = useState(
    initialUser.avatarUrl && /^https?:\/\//i.test(initialUser.avatarUrl)
      ? initialUser.avatarUrl
      : ""
  );
  const [showUrlInput, setShowUrlInput] = useState(false);
  const [headline, setHeadline] = useState(initialUser.headline ?? "");
  const [bio, setBio] = useState(initialUser.bio ?? "");

  const [fieldErrors, setFieldErrors] = useState<FieldErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [savedMsg, setSavedMsg] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [needsCompletion, setNeedsCompletion] = useState(isProfileIncomplete(initialUser));

  const clearError = (key: keyof FieldErrors) => {
    setFieldErrors((prev) => (prev[key] ? { ...prev, [key]: undefined } : prev));
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    clearError("avatarUrl");
    setFormError(null);
    setSavedMsg(null);

    if (!file.type.startsWith("image/")) {
      setFieldErrors((prev) => ({
        ...prev,
        avatarUrl: "Please choose a valid image file (PNG, JPG, WebP, or GIF).",
      }));
      e.target.value = "";
      return;
    }

    if (file.size > MAX_UPLOAD_BYTES) {
      setFieldErrors((prev) => ({
        ...prev,
        avatarUrl: "Image must be 2 MB or smaller.",
      }));
      e.target.value = "";
      return;
    }

    try {
      const dataUrl = await resizeImageToDataUrl(file);
      setAvatarUrl(dataUrl);
      setAvatarUrlInput("");
    } catch (err) {
      setFieldErrors((prev) => ({
        ...prev,
        avatarUrl: err instanceof Error ? err.message : "Could not process image.",
      }));
    } finally {
      e.target.value = "";
    }
  };

  const applyAvatarUrl = () => {
    const trimmed = avatarUrlInput.trim();
    clearError("avatarUrl");
    if (!trimmed) {
      setAvatarUrl("");
      setShowUrlInput(false);
      return;
    }
    if (!/^https?:\/\/\S+$/i.test(trimmed)) {
      setFieldErrors((prev) => ({
        ...prev,
        avatarUrl: "Please enter a valid http:// or https:// image URL.",
      }));
      return;
    }
    setAvatarUrl(trimmed);
    setShowUrlInput(false);
  };

  const validate = (): FieldErrors => {
    const errors: FieldErrors = {};
    if (!name.trim()) {
      errors.name = "Please enter your full name.";
    } else if (!FULL_NAME_REGEX.test(name.trim())) {
      errors.name = "Full name can only contain letters and spaces.";
    } else if (name.trim().length < 2) {
      errors.name = "Full name must be at least 2 characters.";
    }

    if (!major.trim()) {
      errors.major = "Please select your target career track.";
    }

    if (headline.trim().length > 100) {
      errors.headline = "Headline must be 100 characters or fewer.";
    }

    if (bio.trim().length > 280) {
      errors.bio = "Bio must be 280 characters or fewer.";
    }

    return errors;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setSavedMsg(null);

    const errors = validate();
    setFieldErrors(errors);
    const firstInvalid = (["name", "major", "headline", "bio"] as const).find(
      (k) => errors[k]
    );
    if (firstInvalid) {
      document.getElementById(`profile-${firstInvalid}`)?.focus();
      return;
    }

    setSaving(true);
    try {
      const res = await apiClient.api.v1.auth.profile.$patch({
        json: {
          name: name.trim(),
          major: major.trim(),
          avatarUrl,
          headline: headline.trim(),
          bio: bio.trim(),
        },
      });
      const data = await res.json();
      if (!res.ok || !("user" in data)) {
        setFormError(
          "error" in data && typeof data.error === "string"
            ? data.error
            : "Could not save your profile. Please try again."
        );
        return;
      }

      // Sync display name (and https photoURL) to Firebase Auth if active
      const fbAuth = getFirebaseAuth();
      if (fbAuth?.currentUser) {
        try {
          await firebaseUpdateProfile(fbAuth.currentUser, {
            displayName: data.user.name,
            photoURL:
              data.user.avatarUrl && /^https?:\/\//i.test(data.user.avatarUrl)
                ? data.user.avatarUrl
                : null,
          });
        } catch {
          // Non-blocking: server profile is already saved
        }
      }

      setSessionState(data.user, data.enrolledCount ?? enrolledCount);
      setNeedsCompletion(false);
      setSavedMsg("Your profile has been updated.");
      router.refresh();
    } catch {
      setFormError("Unable to reach the server. Please try again.");
    } finally {
      setSaving(false);
    }
  };

  const providerLabel =
    initialUser.authProvider === "google"
      ? "Google Account"
      : initialUser.authProvider === "guest"
        ? "Guest Session"
        : "Email Account";

  return (
    <div className="space-y-6">
      <AnimatePresence initial={false}>
        {needsCompletion && (
          <motion.div
            key="google-complete-callout"
            initial={{ opacity: 0, y: -6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, height: 0 }}
            transition={{ duration: 0.25, ease: [0.16, 1, 0.3, 1] }}
            className="flex items-start gap-3 rounded-2xl border border-amber-200 bg-gradient-to-r from-amber-50 to-orange-50/70 p-4 text-sm text-amber-950"
          >
            <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-orange-600 text-white shadow-xs">
              <Sparkles className="h-4 w-4" />
            </span>
            <div>
              <p className="font-bold text-stone-900">Complete your profile</p>
              <p className="mt-0.5 text-xs leading-relaxed text-stone-600 sm:text-sm">
                You signed in with Google. Select your target career track and feel free to
                customize your display name, profile picture, and bio below.
              </p>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <HeroStaggerItem delay={0.14}>
        <form
          onSubmit={handleSubmit}
          noValidate
          className="overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm"
        >
          {/* Profile Picture Section */}
          <div className="border-b border-stone-100 bg-stone-50/60 p-6 sm:p-8">
            <h2 className="text-sm font-bold text-stone-900">Profile Picture</h2>
            <p className="mt-0.5 text-xs text-stone-500">
              Upload a photo (PNG, JPG, WebP, or GIF up to 2 MB) or paste an image URL.
            </p>

            <div className="mt-5 flex flex-col gap-5 sm:flex-row sm:items-center">
              <div className="relative shrink-0">
                <UserAvatar
                  name={name || initialUser.name}
                  avatarUrl={avatarUrl || undefined}
                  size="lg"
                  className="h-20 w-20 ring-2 ring-orange-200/80"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  aria-label="Upload new profile picture"
                  className="absolute -bottom-1 -right-1 flex h-8 w-8 items-center justify-center rounded-full border-2 border-white bg-orange-600 text-white shadow-sm transition-colors hover:bg-orange-700"
                >
                  <Camera className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="min-w-0 flex-1 space-y-2.5">
                <div className="flex flex-wrap items-center gap-2">
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp,image/gif"
                    onChange={handleFileChange}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 shadow-xs ring-1 ring-stone-200 transition-colors hover:bg-stone-50 hover:text-stone-900"
                  >
                    <Camera className="h-3.5 w-3.5 text-orange-600" />
                    Upload Photo
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setShowUrlInput((prev) => !prev);
                      clearError("avatarUrl");
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-white px-3.5 py-2 text-xs font-semibold text-stone-700 shadow-xs ring-1 ring-stone-200 transition-colors hover:bg-stone-50 hover:text-stone-900"
                  >
                    <Link2 className="h-3.5 w-3.5 text-stone-500" />
                    Use Image URL
                  </button>
                  {avatarUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setAvatarUrl("");
                        setAvatarUrlInput("");
                        clearError("avatarUrl");
                      }}
                      className="inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-semibold text-rose-600 transition-colors hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  )}
                </div>

                <AnimatePresence initial={false}>
                  {showUrlInput && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: "auto" }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
                      className="overflow-hidden"
                    >
                      <div className="flex max-w-md gap-2 pt-1">
                        <input
                          type="url"
                          value={avatarUrlInput}
                          onChange={(e) => {
                            setAvatarUrlInput(e.target.value);
                            clearError("avatarUrl");
                          }}
                          placeholder="https://example.com/photo.jpg"
                          className="min-w-0 flex-1 rounded-xl border border-stone-200 bg-white px-3 py-2 text-xs text-stone-900 focus:border-orange-500 focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                        />
                        <button
                          type="button"
                          onClick={applyAvatarUrl}
                          className="shrink-0 rounded-xl bg-stone-900 px-3.5 py-2 text-xs font-semibold text-white transition-colors hover:bg-stone-800"
                        >
                          Apply
                        </button>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <FieldAlert id="profile-avatar-error" message={fieldErrors.avatarUrl} />
              </div>
            </div>
          </div>

          {/* Personal Details Section */}
          <div className="space-y-5 p-6 sm:p-8">
            <AnimatePresence initial={false}>
              {formError && (
                <motion.div
                  key={formError}
                  role="alert"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700"
                >
                  {formError}
                </motion.div>
              )}

              {savedMsg && (
                <motion.div
                  key={savedMsg}
                  role="status"
                  initial={{ opacity: 0, y: -6 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -4 }}
                  className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm font-medium text-emerald-800"
                >
                  <span className="inline-flex items-center gap-2">
                    <CheckCircle2 className="h-4 w-4 text-emerald-600" />
                    {savedMsg}
                  </span>
                  <Link
                    href="/dashboard"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-900 underline underline-offset-2 hover:text-orange-700"
                  >
                    Go to Dashboard
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </motion.div>
              )}
            </AnimatePresence>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-name"
                  className="mb-1.5 block text-xs font-semibold text-stone-700"
                >
                  Full name
                </label>
                <div className="relative">
                  <UserIcon
                    className={cn(
                      "pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2",
                      fieldErrors.name ? "text-rose-500" : "text-stone-400"
                    )}
                  />
                  <input
                    id="profile-name"
                    type="text"
                    autoCapitalize="words"
                    aria-invalid={Boolean(fieldErrors.name)}
                    aria-describedby={fieldErrors.name ? "profile-name-error" : undefined}
                    value={name}
                    onChange={(e) => {
                      const { value, error: inputErr } = sanitizeAndCapitalizeName(e.target.value);
                      setName(value);
                      setFieldErrors((prev) => ({ ...prev, name: inputErr }));
                      setSavedMsg(null);
                    }}
                    className={cn(
                      "w-full rounded-xl border bg-stone-50 py-2.5 pl-10 pr-3.5 text-sm text-stone-900 focus:bg-white focus:outline-none focus:ring-2",
                      fieldErrors.name
                        ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                        : "border-stone-200 focus:border-orange-500 focus:ring-orange-500/20"
                    )}
                  />
                </div>
                <FieldAlert id="profile-name-error" message={fieldErrors.name} />
              </div>

              <div>
                <label
                  htmlFor="profile-email"
                  className="mb-1.5 block text-xs font-semibold text-stone-700"
                >
                  Email address
                </label>
                <div className="relative">
                  <Mail className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
                  <input
                    id="profile-email"
                    type="email"
                    disabled
                    value={initialUser.email}
                    className="w-full cursor-not-allowed rounded-xl border border-stone-200 bg-stone-100 py-2.5 pl-10 pr-3.5 text-sm text-stone-500"
                  />
                </div>
                <p className="mt-1.5 text-[11px] font-medium text-stone-400">
                  Signed in via {providerLabel}
                </p>
              </div>
            </div>

            <div className="grid gap-5 sm:grid-cols-2">
              <div>
                <label
                  htmlFor="profile-major"
                  className="mb-1.5 block text-xs font-semibold text-stone-700"
                >
                  Target career track
                </label>
                <div className="relative">
                  <BookOpen
                    className={cn(
                      "pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2",
                      fieldErrors.major ? "text-rose-500" : "text-stone-400"
                    )}
                  />
                  <select
                    id="profile-major"
                    aria-invalid={Boolean(fieldErrors.major)}
                    aria-describedby={fieldErrors.major ? "profile-major-error" : undefined}
                    value={major}
                    onChange={(e) => {
                      setMajor(e.target.value);
                      clearError("major");
                      setSavedMsg(null);
                    }}
                    className={cn(
                      "w-full rounded-xl border bg-stone-50 py-2.5 pl-10 pr-3.5 text-sm text-stone-900 focus:bg-white focus:outline-none focus:ring-2",
                      fieldErrors.major
                        ? "border-rose-400 focus:border-rose-500 focus:ring-rose-500/20"
                        : "border-stone-200 focus:border-orange-500 focus:ring-orange-500/20"
                    )}
                  >
                    <option value="">Select your target career track...</option>
                    {TRACK_OPTIONS.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
                <FieldAlert id="profile-major-error" message={fieldErrors.major} />
              </div>

              <div>
                <label
                  htmlFor="profile-headline"
                  className="mb-1.5 block text-xs font-semibold text-stone-700"
                >
                  Current role / headline{" "}
                  <span className="font-normal text-stone-400">(optional)</span>
                </label>
                <input
                  id="profile-headline"
                  type="text"
                  maxLength={100}
                  value={headline}
                  onChange={(e) => {
                    setHeadline(e.target.value);
                    clearError("headline");
                    setSavedMsg(null);
                  }}
                  placeholder="e.g. CS Graduate exploring backend roles"
                  className="w-full rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-orange-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                />
                <FieldAlert id="profile-headline-error" message={fieldErrors.headline} />
              </div>
            </div>

            <div>
              <div className="mb-1.5 flex items-center justify-between">
                <label
                  htmlFor="profile-bio"
                  className="text-xs font-semibold text-stone-700"
                >
                  Short bio <span className="font-normal text-stone-400">(optional)</span>
                </label>
                <span className="text-[11px] text-stone-400">{bio.length} / 280</span>
              </div>
              <textarea
                id="profile-bio"
                rows={3}
                maxLength={280}
                value={bio}
                onChange={(e) => {
                  setBio(e.target.value);
                  clearError("bio");
                  setSavedMsg(null);
                }}
                placeholder="Share what skills or career milestones you're working toward..."
                className="w-full resize-none rounded-xl border border-stone-200 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 placeholder:text-stone-400 focus:border-orange-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
              />
              <FieldAlert id="profile-bio-error" message={fieldErrors.bio} />
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 border-t border-stone-100 pt-5">
              <Link
                href="/dashboard"
                className="rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-50"
              >
                Cancel
              </Link>
              <MagneticWrap strength={0.14}>
                <button
                  type="submit"
                  disabled={saving}
                  className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-6 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-orange-700 disabled:opacity-60"
                >
                  {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                  Save Profile
                </button>
              </MagneticWrap>
            </div>
          </div>
        </form>
      </HeroStaggerItem>
    </div>
  );
}
