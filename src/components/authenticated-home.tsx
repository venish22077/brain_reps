import Link from "next/link";
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Compass,
  Layers,
  UserCircle,
} from "lucide-react";
import type { Category, CourseWithMeta, EnrolledCourseItem, User } from "@/lib/types";
import { CourseCard } from "./course-card";
import {
  HoverLiftCard,
  MaskedHeadline,
  ScrollReveal,
} from "./motion-primitives";
import { cn } from "@/lib/utils";

interface AuthenticatedHomeProps {
  user: User;
  enrollments: EnrolledCourseItem[];
  categories: Category[];
  allCourses: CourseWithMeta[];
}

const GENERIC_TRACKS = new Set(["Exploring Career Tracks", "Undeclared", "Guest Mode", ""]);

function matchUserTrack(major: string, categories: Category[]): Category | undefined {
  const normalized = major.toLowerCase().trim();
  if (!normalized || GENERIC_TRACKS.has(major.trim())) return undefined;
  return categories.find(
    (cat) =>
      cat.name.toLowerCase() === normalized ||
      cat.name.toLowerCase().includes(normalized) ||
      normalized.includes(cat.name.toLowerCase().split(" ")[0] ?? "")
  );
}

export function AuthenticatedHome({
  user,
  enrollments,
  categories,
  allCourses,
}: AuthenticatedHomeProps) {
  const firstName = user.name.trim().split(/\s+/)[0] || user.name;
  const enrolledIds = new Set(enrollments.map((item) => item.course.id));
  const matchedTrack = matchUserTrack(user.major, categories);

  // Personalized track recommendations (excluding already enrolled)
  const trackRecommended = matchedTrack
    ? allCourses
        .filter((c) => c.category.id === matchedTrack.id && !enrolledIds.has(c.id))
        .slice(0, 4)
    : allCourses.filter((c) => !enrolledIds.has(c.id)).slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl space-y-7 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
      {/* Welcome Back Heading */}
      <MaskedHeadline
        text={`Welcome back, ${firstName}.`}
        className="text-2xl font-extrabold leading-tight tracking-tight text-stone-900 sm:text-3xl"
        delay={0.04}
      />

      {/* Continue Learning (Enrolled Courses) */}
      <section className="space-y-4">
        <ScrollReveal>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-stone-900">
                Continue learning
              </h2>
              <p className="mt-0.5 text-xs text-stone-600 sm:text-sm">
                {enrollments.length > 0
                  ? "Jump right back into your enrolled courses and weekly syllabi."
                  : "Enroll in your first program to build your personal learning queue."}
              </p>
            </div>
            {enrollments.length > 0 && (
              <Link
                href="/my-courses"
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-semibold text-orange-600 hover:text-orange-700 sm:text-sm"
              >
                View all {enrollments.length}
                <ArrowRight className="h-4 w-4" />
              </Link>
            )}
          </div>
        </ScrollReveal>

        {enrollments.length > 0 ? (
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {enrollments.slice(0, 4).map((item, idx) => (
              <ScrollReveal key={item.enrollmentId} delay={idx * 0.05} className="h-full">
                <CourseCard course={item.course} />
              </ScrollReveal>
            ))}
          </div>
        ) : (
          <ScrollReveal delay={0.05}>
            <div className="flex flex-col items-center justify-between gap-4 rounded-xl border border-dashed border-stone-300 bg-white px-5 py-5 text-center sm:flex-row sm:text-left">
              <div className="flex items-center gap-3.5">
                <span className="hidden h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-orange-50 text-orange-600 sm:flex">
                  <BookOpen className="h-5 w-5" />
                </span>
                <div>
                  <p className="text-sm font-bold text-stone-900 sm:text-base">No enrolled courses yet</p>
                  <p className="mt-0.5 text-xs text-stone-500 sm:text-sm">
                    Pick a program from your recommendations below to track progress on your
                    dashboard.
                  </p>
                </div>
              </div>
              <Link
                href="/courses"
                className="inline-flex shrink-0 items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-orange-700 sm:text-sm"
              >
                Browse Catalog
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </ScrollReveal>
        )}
      </section>

      {/* Personalized Track Recommendations */}
      {trackRecommended.length > 0 && (
        <section className="space-y-4">
          <ScrollReveal>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-xl font-bold tracking-tight text-stone-900">
                  {matchedTrack
                    ? `Recommended for ${matchedTrack.name}`
                    : "Top picks to get you started"}
                </h2>
              </div>
              <Link
                href={matchedTrack ? `/courses?category=${matchedTrack.slug}` : "/courses"}
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-semibold text-orange-600 hover:text-orange-700 sm:text-sm"
              >
                {matchedTrack ? "See full track" : "Browse all"}
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </ScrollReveal>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {trackRecommended.map((course, idx) => (
              <ScrollReveal key={course.id} delay={idx * 0.05} className="h-full">
                <CourseCard course={course} />
              </ScrollReveal>
            ))}
          </div>
        </section>
      )}

      {/* Career Tracks Progress Strip */}
      <section className="space-y-4">
        <ScrollReveal>
          <div className="flex flex-wrap items-end justify-between gap-3">
            <div>
              <h2 className="text-xl font-bold tracking-tight text-stone-900">
                Your career tracks
              </h2>
              <p className="mt-0.5 text-xs text-stone-600 sm:text-sm">
                Jump into any track to compare syllabi and expand your coverage.
              </p>
            </div>
            <Link
              href="/courses"
              className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-xs font-semibold text-orange-600 hover:text-orange-700 sm:text-sm"
            >
              All {allCourses.length} courses
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </ScrollReveal>

        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {categories.map((cat, idx) => {
            const totalInCat = allCourses.filter((c) => c.category.id === cat.id).length;
            const enrolledInCat = enrollments.filter((e) => e.course.category.id === cat.id).length;
            const isPrimary = matchedTrack?.id === cat.id;

            return (
              <ScrollReveal key={cat.id} delay={idx * 0.04} className="h-full">
                <HoverLiftCard className="h-full">
                  <Link
                    href={`/courses?category=${cat.slug}`}
                    className={cn(
                      "flex h-full flex-col justify-between rounded-xl border p-3.5 shadow-sm transition-shadow hover:shadow-md",
                      isPrimary
                        ? "border-orange-300 bg-orange-50/70 ring-1 ring-orange-200"
                        : "border-stone-200 bg-white hover:border-orange-200"
                    )}
                  >
                    <div>
                      <div className="flex min-h-7 items-center justify-between gap-2">
                        <span
                          className={cn(
                            "flex h-7 w-7 items-center justify-center rounded-lg",
                            isPrimary
                              ? "bg-orange-600 text-white"
                              : "bg-orange-50 text-orange-600"
                          )}
                        >
                          <Compass className="h-3.5 w-3.5" />
                        </span>
                        {isPrimary && (
                          <span className="rounded-full bg-orange-600 px-2 py-0.5 text-[10px] font-bold text-white">
                            Your track
                          </span>
                        )}
                      </div>
                      <h3 className="mt-2.5 text-xs font-bold leading-snug text-stone-900 sm:text-sm">
                        {cat.name}
                      </h3>
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-stone-200/70 pt-2 text-[11px] font-semibold">
                      <span className="text-stone-500">
                        {enrolledInCat > 0
                          ? `${enrolledInCat}/${totalInCat} enrolled`
                          : `${totalInCat} courses`}
                      </span>
                      <ArrowRight className="h-3 w-3 text-orange-600" />
                    </div>
                  </Link>
                </HoverLiftCard>
              </ScrollReveal>
            );
          })}
        </div>
      </section>

      {/* Workspace Quick Links */}
      <ScrollReveal>
        <section className="grid gap-3 sm:grid-cols-3">
          <Link
            href="/dashboard"
            className="group flex items-center gap-3.5 rounded-xl border border-stone-200 bg-white p-4 shadow-sm transition-all hover:border-orange-200 hover:shadow-md"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-orange-50 text-orange-600">
              <BarChart3 className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-stone-900 group-hover:text-orange-700">
                Progress &amp; Graphs
              </p>
              <p className="text-xs text-stone-500">Check off modules &amp; view pace</p>
            </div>
          </Link>

          <Link
            href="/my-courses"
            className="group flex items-center gap-3.5 rounded-xl border border-stone-200 bg-white p-4 shadow-sm transition-all hover:border-orange-200 hover:shadow-md"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50 text-amber-700">
              <Layers className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-stone-900 group-hover:text-orange-700">
                My Courses
              </p>
              <p className="text-xs text-stone-500">Manage {enrollments.length} enrolled</p>
            </div>
          </Link>

          <Link
            href="/profile"
            className="group flex items-center gap-3.5 rounded-xl border border-stone-200 bg-white p-4 shadow-sm transition-all hover:border-orange-200 hover:shadow-md"
          >
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
              <UserCircle className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="text-sm font-bold text-stone-900 group-hover:text-orange-700">
                Profile &amp; Track
              </p>
              <p className="text-xs text-stone-500">Update avatar, name &amp; focus</p>
            </div>
          </Link>
        </section>
      </ScrollReveal>
    </div>
  );
}
