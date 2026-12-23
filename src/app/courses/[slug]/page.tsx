import Link from "next/link";
import { notFound } from "next/navigation";
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  GraduationCap,
  Star,
  Users,
} from "lucide-react";
import { catalogRepo } from "@/server/repositories/catalog-repo";
import { getServerSessionUser } from "@/server/session-rsc";
import { EnrollButton } from "@/components/enroll-button";
import { SyllabusAccordion } from "@/components/syllabus-accordion";
import {
  HeroStaggerItem,
  MaskedHeadline,
  ScrollReveal,
} from "@/components/motion-primitives";
import { formatLevel } from "@/lib/utils";

export const dynamic = "force-dynamic";

interface CourseDetailPageProps {
  params: Promise<{ slug: string }>;
}

export default async function CourseDetailPage({ params }: CourseDetailPageProps) {
  const { slug } = await params;
  const user = await getServerSessionUser();
  const course = await catalogRepo.getCourseBySlug(slug, user?.id);

  if (!course) {
    notFound();
  }

  return (
    <div>
      {/* Course Banner */}
      <div className="border-b border-stone-200 bg-gradient-to-br from-stone-950 via-stone-900 to-orange-950 text-white">
        <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
          <HeroStaggerItem delay={0.02}>
            <Link
              href="/courses"
              className="inline-flex items-center gap-1.5 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-orange-700"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back to Explore Courses
            </Link>
          </HeroStaggerItem>

          <div className="mt-6 grid items-center gap-8 lg:grid-cols-12">
            <div className="lg:col-span-7">
              <HeroStaggerItem delay={0.08}>
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <span className="rounded-full bg-orange-600 px-3 py-1 text-white shadow-sm">
                    {course.category.name}
                  </span>
                  <span className="rounded-full bg-orange-600 px-3 py-1 text-white shadow-sm">
                    {formatLevel(course.level)}
                  </span>
                  <span className="inline-flex items-center gap-1 rounded-full bg-orange-600 px-3 py-1 text-white shadow-sm">
                    <Star className="h-3 w-3 fill-amber-200 text-amber-200" />
                    {course.rating.toFixed(1)} rating
                  </span>
                </div>
              </HeroStaggerItem>

              <MaskedHeadline
                text={course.title}
                className="mt-4 text-3xl font-extrabold tracking-tight text-white sm:text-4xl lg:text-[42px] lg:leading-[1.12]"
                delay={0.12}
              />
              <HeroStaggerItem delay={0.28}>
                <p className="mt-3 text-base leading-relaxed text-stone-200 sm:text-lg">
                  {course.summary}
                </p>
              </HeroStaggerItem>

              <HeroStaggerItem delay={0.36}>
                <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 text-sm font-medium text-stone-100">
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="h-4 w-4 text-orange-400" />
                    {course.durationLabel}
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <BookOpen className="h-4 w-4 text-orange-400" />
                    {course.lessonsCount} structured lessons
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Users className="h-4 w-4 text-orange-400" />
                    {course.enrolledCount.toLocaleString()} students enrolled
                  </span>
                </div>
              </HeroStaggerItem>
            </div>

            {course.thumbnailUrl && (
              <HeroStaggerItem delay={0.18} className="lg:col-span-5">
                <div className="relative aspect-video w-full overflow-hidden rounded-2xl border border-white/15 bg-stone-900 shadow-2xl">
                  <img
                    src={course.thumbnailUrl}
                    alt={course.title}
                    className="h-full w-full object-cover"
                  />
                </div>
              </HeroStaggerItem>
            )}
          </div>
        </div>
      </div>

      {/* Main Content + Sticky Enroll Card */}
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-8 sm:px-6 lg:grid-cols-3 lg:px-8">
        <div className="space-y-8 lg:col-span-2">
          <ScrollReveal>
            <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold text-stone-900">About this course</h2>
              <p className="mt-3 text-sm leading-7 text-stone-600 sm:text-base">
                {course.description}
              </p>
            </section>
          </ScrollReveal>

          <ScrollReveal delay={0.05}>
            <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <h2 className="text-xl font-bold text-stone-900">What you&apos;ll learn</h2>
              <ul className="mt-4 grid gap-3 sm:grid-cols-2">
                {course.outcomes.map((outcome, idx) => (
                  <li key={outcome}>
                    <ScrollReveal delay={idx * 0.04}>
                      <span className="flex items-start gap-2.5 text-sm text-stone-700">
                        <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600" />
                        <span>{outcome}</span>
                      </span>
                    </ScrollReveal>
                  </li>
                ))}
              </ul>
            </section>
          </ScrollReveal>

          <ScrollReveal delay={0.08}>
            <SyllabusAccordion
              syllabus={course.syllabus}
              durationLabel={course.durationLabel}
            />
          </ScrollReveal>
        </div>

        {/* Sticky Sidebar */}
        <aside className="lg:col-span-1">
          <HeroStaggerItem delay={0.22} className="sticky top-24">
            <div className="space-y-5 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm transition-shadow hover:shadow-md">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-orange-600">
                  Career Enrollment
                </p>
                <p className="mt-1 text-2xl font-extrabold text-stone-900">
                  {course.durationLabel} Track
                </p>
                <p className="mt-1 text-xs text-stone-500">
                  Certificate &amp; capstone included
                </p>
              </div>

              <EnrollButton
                courseId={course.id}
                courseSlug={course.slug}
                courseTitle={course.title}
                courseLevel={course.level}
                initialEnrolled={course.isEnrolled}
              />

              <div className="border-t border-stone-100 pt-4">
                <div className="flex items-center gap-3">
                  <span className="flex h-10 w-10 items-center justify-center rounded-full bg-orange-50 text-orange-600">
                    <GraduationCap className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="truncate text-sm font-bold text-stone-900">
                      {course.instructorName}
                    </p>
                    <p className="truncate text-xs text-stone-500">{course.instructorTitle}</p>
                  </div>
                </div>
              </div>

              <dl className="space-y-2 border-t border-stone-100 pt-4 text-xs">
                <div className="flex justify-between">
                  <dt className="text-stone-500">Level</dt>
                  <dd className="font-semibold text-stone-800">{formatLevel(course.level)}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-stone-500">Duration</dt>
                  <dd className="font-semibold text-stone-800">{course.durationLabel}</dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-stone-500">Total Lessons</dt>
                  <dd className="font-semibold text-stone-800">{course.lessonsCount}</dd>
                </div>
              </dl>
            </div>
          </HeroStaggerItem>
        </aside>
      </div>
    </div>
  );
}
