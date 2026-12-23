"use client";

import { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { CheckCircle2, CreditCard, Loader2 } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import { formatMoney, getCoursePriceMinorUnits } from "@/lib/pricing";
import type { CourseLevel } from "@/lib/types";
import { useAuth } from "./auth-provider";
import { UnenrollDialog } from "./unenroll-dialog";

interface EnrollButtonProps {
  courseId: string;
  courseSlug: string;
  courseTitle?: string;
  courseLevel?: CourseLevel;
  initialEnrolled: boolean;
}

export function EnrollButton({
  courseId,
  courseSlug,
  courseTitle,
  courseLevel = "intermediate",
  initialEnrolled,
}: EnrollButtonProps) {
  const router = useRouter();
  const { user, adjustEnrolledCount } = useAuth();
  const [enrolled, setEnrolled] = useState(initialEnrolled);
  const [submitting, setSubmitting] = useState(false);
  const [confirmUnenroll, setConfirmUnenroll] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; text: string } | null>(
    null
  );

  const handleEnroll = async () => {
    if (!user) {
      router.push(`/login?next=${encodeURIComponent(`/courses/${courseSlug}`)}`);
      return;
    }

    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await apiClient.api.v1.enrollments.$post({
        json: { courseId },
      });

      if (res.status === 401) {
        router.push(`/login?next=${encodeURIComponent(`/courses/${courseSlug}`)}`);
        return;
      }

      const data = await res.json();
      if (!res.ok) {
        const text =
          "error" in data && typeof data.error === "string"
            ? data.error
            : "Enrollment failed.";
        setFeedback({ type: "error", text });
        return;
      }

      setEnrolled(true);
      if ("created" in data && data.created) {
        adjustEnrolledCount(1);
      }
      setFeedback({ type: "success", text: "message" in data ? data.message : "Enrolled!" });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Something went wrong. Please try again." });
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnenroll = async () => {
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await apiClient.api.v1.enrollments[":courseId"].$delete({
        param: { courseId },
      });

      if (!res.ok) {
        setFeedback({ type: "error", text: "Could not remove enrollment." });
        return;
      }

      setEnrolled(false);
      setConfirmUnenroll(false);
      adjustEnrolledCount(-1);
      setFeedback({ type: "success", text: "Removed from My Courses." });
      router.refresh();
    } catch {
      setFeedback({ type: "error", text: "Something went wrong. Please try again." });
    } finally {
      setSubmitting(false);
    }
  };

  if (enrolled) {
    return (
      <div className="space-y-3">
        <div className="flex items-center justify-center gap-2 rounded-xl bg-emerald-50 px-4 py-3 text-sm font-semibold text-emerald-700 ring-1 ring-emerald-200">
          <CheckCircle2 className="h-4 w-4" />
          You are enrolled
        </div>
        <Link
          href="/my-courses"
          className="flex w-full items-center justify-center rounded-xl bg-orange-600 px-4 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-orange-700"
        >
          Go to My Courses
        </Link>
        <button
          type="button"
          onClick={() => setConfirmUnenroll(true)}
          disabled={submitting}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-stone-200 px-4 py-2 text-xs font-medium text-stone-600 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-700 disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
          Unenroll from course
        </button>
        <UnenrollDialog
          open={confirmUnenroll}
          courseTitle={courseTitle}
          isRemoving={submitting}
          onCancel={() => setConfirmUnenroll(false)}
          onConfirm={handleUnenroll}
        />
        <AnimatePresence initial={false}>
          {feedback && (
            <motion.p
              key={feedback.text}
              initial={{ opacity: 0, y: -4 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -4 }}
              transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
              className={
                feedback.type === "error"
                  ? "text-center text-xs font-medium text-rose-600"
                  : "text-center text-xs font-medium text-emerald-600"
              }
            >
              {feedback.text}
            </motion.p>
          )}
        </AnimatePresence>
      </div>
    );
  }

  const hasPaidMembership = Boolean(user?.activePlan && user.activePlan !== "free");
  const priceLabel = formatMoney(getCoursePriceMinorUnits(courseLevel, "USD"), "USD");

  return (
    <div className="space-y-2.5">
      {hasPaidMembership ? (
        <motion.button
          type="button"
          whileTap={{ scale: 0.98 }}
          onClick={handleEnroll}
          disabled={submitting}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-orange-700 disabled:opacity-60"
        >
          {submitting && <Loader2 className="h-4 w-4 animate-spin" />}
          Enroll Now
        </motion.button>
      ) : (
        <>
          <Link
            href={`/checkout?course=${encodeURIComponent(courseSlug)}`}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-5 py-3.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-orange-700"
          >
            <CreditCard className="h-4 w-4 shrink-0" />
            <span>Enroll Now · {priceLabel} (or $19/mo Pro)</span>
          </Link>
          <p className="text-center text-xs text-stone-500">
            Want unlimited access?{" "}
            <Link
              href="/pricing"
              className="font-semibold text-orange-600 hover:underline"
            >
              View Pro &amp; Team plans
            </Link>
          </p>
        </>
      )}
      <AnimatePresence initial={false}>
        {feedback && (
          <motion.p
            key={feedback.text}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -4 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className={
              feedback.type === "error"
                ? "text-center text-xs font-medium text-rose-600"
                : "text-center text-xs font-medium text-emerald-600"
            }
          >
            {feedback.text}
          </motion.p>
        )}
      </AnimatePresence>
    </div>
  );
}
