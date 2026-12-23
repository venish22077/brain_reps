import Link from "next/link";
import { redirect } from "next/navigation";
import { ArrowRight } from "lucide-react";
import { getServerSessionUser } from "@/server/session-rsc";
import { catalogRepo } from "@/server/repositories/catalog-repo";
import { CourseCard } from "@/components/course-card";
import { DashboardAnalytics } from "@/components/dashboard-analytics";
import {
  HeroStaggerItem,
  MaskedHeadline,
  ScrollReveal,
} from "@/components/motion-primitives";

export const dynamic = "force-dynamic";

export default async function DashboardPage() {
  const user = await getServerSessionUser();
  if (!user) {
    redirect("/login?next=/dashboard");
  }

  const { enrollments, categories, allCourses, moduleProgress } =
    await catalogRepo.getWorkspaceSnapshot(user.id);
  const enrolledIds = new Set(enrollments.map((item) => item.course.id));
  const recommended = allCourses.filter((course) => !enrolledIds.has(course.id)).slice(0, 4);

  return (
    <div className="mx-auto max-w-7xl space-y-6 px-4 py-5 sm:px-6 lg:px-8 lg:py-6">
      {/* Compact Header */}
      <HeroStaggerItem delay={0.02}>
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <MaskedHeadline
              text="Learning Dashboard"
              className="text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl"
              delay={0.04}
            />
            <p className="mt-1 text-xs text-stone-600 sm:text-sm">
              Interactive pace, track mastery, study consistency, and live module progress.
            </p>
          </div>
          <Link
            href="/courses"
            className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-orange-600 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-orange-700 sm:text-sm"
          >
            Explore Courses
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </HeroStaggerItem>

      {/* Interactive Analytics, Charts & Module Checklist */}
      <DashboardAnalytics
        enrollments={enrollments}
        categories={categories}
        allCourses={allCourses}
        initialProgress={moduleProgress}
        initialWeeklyGoalHours={user.weeklyGoalHours ?? 6}
      />

      {/* Enrolled Courses */}
      {enrollments.length > 0 && (
        <section className="space-y-3.5">
          <ScrollReveal>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-stone-900">Your Enrolled Courses</h2>
              <Link
                href="/my-courses"
                className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700 sm:text-sm"
              >
                Manage all
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </ScrollReveal>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {enrollments.slice(0, 4).map((item, idx) => (
              <ScrollReveal key={item.enrollmentId} delay={idx * 0.05} className="h-full">
                <CourseCard course={item.course} />
              </ScrollReveal>
            ))}
          </div>
        </section>
      )}

      {/* Recommended Next */}
      {recommended.length > 0 && (
        <section className="space-y-3.5">
          <ScrollReveal>
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-lg font-bold text-stone-900">Recommended for You</h2>
              <Link
                href="/courses"
                className="inline-flex items-center gap-1 text-xs font-semibold text-orange-600 hover:text-orange-700 sm:text-sm"
              >
                View all
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </ScrollReveal>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {recommended.map((course, idx) => (
              <ScrollReveal key={course.id} delay={idx * 0.05} className="h-full">
                <CourseCard course={course} />
              </ScrollReveal>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
