"use client";

import { useEffect } from "react";
import { AnimatePresence, motion } from "motion/react";
import { AlertTriangle, Loader2, Trash2, X } from "lucide-react";

interface UnenrollDialogProps {
  open: boolean;
  courseTitle?: string;
  isRemoving?: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export function UnenrollDialog({
  open,
  courseTitle,
  isRemoving = false,
  onCancel,
  onConfirm,
}: UnenrollDialogProps) {
  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !isRemoving) {
        onCancel();
      }
    };
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [open, isRemoving, onCancel]);

  return (
    <AnimatePresence>
      {open && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="unenroll-dialog-title"
          aria-describedby="unenroll-dialog-description"
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.18 }}
            onClick={() => {
              if (!isRemoving) onCancel();
            }}
            className="absolute inset-0 bg-stone-950/45 backdrop-blur-xs"
          />

          {/* Warning Card */}
          <motion.div
            initial={{ opacity: 0, scale: 0.94, y: 10 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.95, y: 8 }}
            transition={{ type: "spring", stiffness: 420, damping: 30 }}
            className="relative z-10 w-full max-w-sm rounded-2xl border border-stone-200 bg-white p-6 shadow-2xl"
          >
            <button
              type="button"
              onClick={onCancel}
              disabled={isRemoving}
              aria-label="Close dialog"
              className="absolute right-3.5 top-3.5 rounded-lg p-1.5 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700 disabled:opacity-50"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="flex h-12 w-12 items-center justify-center rounded-2xl bg-amber-50 text-amber-600 ring-1 ring-amber-200">
              <AlertTriangle className="h-6 w-6" />
            </div>

            <h2
              id="unenroll-dialog-title"
              className="mt-4 text-lg font-bold text-stone-900"
            >
              Unenroll from this course?
            </h2>
            <p
              id="unenroll-dialog-description"
              className="mt-1.5 text-sm leading-relaxed text-stone-600"
            >
              {courseTitle ? (
                <>
                  Are you sure you want to unenroll from{" "}
                  <span className="font-semibold text-stone-900">{courseTitle}</span>? It will be
                  removed from My Courses and your dashboard tracking.
                </>
              ) : (
                <>
                  Are you sure you want to unenroll from this course? It will be removed from My
                  Courses and your dashboard tracking.
                </>
              )}
            </p>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={onCancel}
                disabled={isRemoving}
                className="rounded-xl border border-stone-200 bg-white px-4 py-2.5 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-50 disabled:opacity-50"
              >
                Keep Course
              </button>
              <button
                type="button"
                onClick={onConfirm}
                disabled={isRemoving}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-rose-700 disabled:opacity-60"
              >
                {isRemoving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Trash2 className="h-4 w-4" />
                )}
                Yes, Unenroll
              </button>
            </div>
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}
