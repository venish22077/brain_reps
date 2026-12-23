"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, BookOpen, Calendar, Loader2, Search, UserCheck, X } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import type { EnrolledCourseItem } from "@/lib/types";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { useAuth } from "./auth-provider";
import { HoverLiftCard, MagneticWrap } from "./motion-primitives";
import { cn, formatDate, formatLevel, matchesSearchTokens } from "@/lib/utils";

const studioEase = [0.16, 1, 0.3, 1] as const;

export function MyCoursesView() {
  const { user, isLoading: authLoading } = useAuth();
  const [items, setItems] = useState<EnrolledCourseItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchInput, setSearchInput] = useState("");
  const { debouncedValue: debouncedSearch, isDebouncing } = useDebouncedValue(
    searchInput.trim(),
    250
  );

  useEffect(() => {
    if (authLoading) return;
    if (!user) {
      setItems([]);
      setLoading(false);
      return;
    }

    let cancelled = false;
    const load = async () => {
      setLoading(true);
      try {
        const res = await apiClient.api.v1.enrollments.me.$get();
        if (!cancelled && res.ok) {
          const data = await res.json();
          setItems(data.items);
        }
      } catch (err) {
        console.error("Failed to load enrollments", err);
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [user, authLoading]);

  if (authLoading || loading) {
    return (
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.25 }}
        className="flex min-h-[260px] items-center justify-center rounded-2xl border border-stone-200 bg-white"
      >
        <span className="inline-flex items-center gap-2 text-sm font-medium text-stone-500">
          <Loader2 className="h-4 w-4 animate-spin text-orange-600" />
          Loading your courses...
        </span>
      </motion.div>
    );
  }

  if (!user) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: studioEase }}
        className="rounded-2xl border border-stone-200 bg-white px-6 py-14 text-center shadow-sm"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-orange-50 text-orange-600">
          <UserCheck className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-xl font-bold text-stone-900">Sign in to view your courses</h2>
        <p className="mx-auto mt-2 max-w-md text-sm text-stone-600">
          Sign in or create an account to enroll in career upskilling courses and manage them here.
        </p>
        <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
          <MagneticWrap>
            <Link
              href="/login?next=/my-courses"
              className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-orange-700"
            >
              Sign In
              <ArrowRight className="h-4 w-4" />
            </Link>
          </MagneticWrap>
          <MagneticWrap strength={0.14}>
            <Link
              href="/register?next=/my-courses"
              className="inline-flex items-center rounded-xl border border-stone-200 bg-white px-5 py-2.5 text-sm font-semibold text-stone-700 transition-colors hover:bg-stone-50"
            >
              Create Account
            </Link>
          </MagneticWrap>
        </div>
      </motion.div>
    );
  }

  if (items.length === 0) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5, ease: studioEase }}
        className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-14 text-center"
      >
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-stone-100 text-stone-500">
          <BookOpen className="h-6 w-6" />
        </div>
        <h2 className="mt-4 text-lg font-bold text-stone-900">No enrolled courses yet</h2>
        <p className="mx-auto mt-1.5 max-w-md text-sm text-stone-600">
          Browse the catalog to find upskilling tracks that match your career goals and enroll.
        </p>
        <div className="mt-6 inline-flex">
          <MagneticWrap>
            <Link
              href="/courses"
              className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-orange-700"
            >
              Explore Courses
              <ArrowRight className="h-4 w-4" />
            </Link>
          </MagneticWrap>
        </div>
      </motion.div>
    );
  }

  const filteredItems = debouncedSearch
    ? items.filter(({ course }) => matchesSearchTokens(debouncedSearch, [course.title]))
    : items;

  return (
    <div className="space-y-6">
      {/* Dynamic Debounced Search Bar */}
      <div className="flex flex-col gap-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search your enrolled courses..."
            aria-label="Search enrolled courses"
            className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-9 text-sm text-stone-900 placeholder:text-stone-400 transition-colors focus:border-orange-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
          />
          {isDebouncing ? (
            <Loader2 className="absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-orange-600" />
          ) : searchInput ? (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              aria-label="Clear enrolled courses search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-stone-400 hover:bg-stone-200/70 hover:text-stone-700"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          ) : null}
        </div>
        <p className="text-xs font-medium text-stone-500 sm:text-sm">
          Showing <span className="font-semibold text-stone-900">{filteredItems.length}</span> of{" "}
          <span className="font-semibold text-stone-900">{items.length}</span> enrolled
        </p>
      </div>

      {filteredItems.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25, ease: studioEase }}
          className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-12 text-center"
        >
          <p className="text-sm font-semibold text-stone-900">
            No enrolled courses match &ldquo;{debouncedSearch}&rdquo;
          </p>
          <button
            type="button"
            onClick={() => setSearchInput("")}
            className="mt-4 inline-flex items-center rounded-xl bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700"
          >
            Clear search
          </button>
        </motion.div>
      ) : (
        <motion.div layout className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
          <AnimatePresence mode="popLayout">
            {filteredItems.map(({ enrollmentId, enrolledAt, course }, idx) => (
          <motion.div
            key={enrollmentId}
            layout
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.94, y: -8 }}
            transition={{ duration: 0.42, delay: idx * 0.05, ease: studioEase }}
          >
            <HoverLiftCard className="h-full">
              <div className="group flex h-full flex-col overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-xs transition-all duration-200 hover:border-orange-300/80 hover:shadow-lg">
                <div className="p-2 pb-0">
                  <div
                    className={cn(
                      "relative aspect-video w-full overflow-hidden rounded-xl border border-stone-100 bg-gradient-to-r",
                      course.accentGradient
                    )}
                  >
                    {course.thumbnailUrl && (
                      <img
                        src={course.thumbnailUrl}
                        alt={course.title}
                        loading="lazy"
                        className="absolute inset-0 h-full w-full object-cover brightness-[1.02] transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                    )}
                  </div>
                </div>

                <div className="flex flex-1 flex-col p-4 pt-3">
                  <div className="mb-2 flex flex-wrap items-center gap-1.5">
                    <span className="inline-flex rounded-md bg-orange-50/90 px-2 py-0.5 text-[10.5px] font-semibold text-orange-700/90 ring-1 ring-orange-200/60">
                      {course.category.name}
                    </span>
                    <span className="inline-flex rounded-md bg-stone-100 px-2 py-0.5 text-[10.5px] font-medium text-stone-600">
                      {formatLevel(course.level)}
                    </span>
                  </div>

                  <Link
                    href={`/courses/${course.slug}`}
                    className="line-clamp-2 text-[15px] font-bold leading-snug tracking-tight text-stone-900 transition-colors hover:text-orange-700"
                  >
                    {course.title}
                  </Link>
                  <p className="mb-3 mt-1.5 line-clamp-2 text-xs leading-relaxed text-stone-500">
                    {course.summary}
                  </p>

                  <div className="mt-auto flex items-center justify-between gap-2 border-t border-stone-100 pt-3">
                    <div className="flex items-center gap-2.5 text-[11px] font-medium text-stone-500">
                      <span className="inline-flex items-center gap-1">
                        <Calendar className="h-3 w-3 text-stone-400" />
                        {formatDate(enrolledAt)}
                      </span>
                      <span className="inline-flex items-center gap-1">
                        <BookOpen className="h-3 w-3 text-stone-400" />
                        {course.lessonsCount}
                      </span>
                    </div>

                    <Link
                      href={`/courses/${course.slug}`}
                      className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-orange-600 transition-colors hover:text-orange-700"
                    >
                      Open course
                      <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
                    </Link>
                  </div>
                </div>
              </div>
            </HoverLiftCard>
          </motion.div>
        ))}
      </AnimatePresence>
    </motion.div>
      )}
    </div>
  );
}
