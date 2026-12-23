import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { catalogRepo } from "@/server/repositories/catalog-repo";
import { getServerSessionUser } from "@/server/session-rsc";
import { CourseCard } from "@/components/course-card";
import {
  HeroStaggerItem,
  MaskedHeadline,
  ScrollReveal,
} from "@/components/motion-primitives";
import { CareerTracksCarousel } from "@/components/career-tracks-carousel";
import { HeroWebglLoader } from "@/components/hero-webgl-loader";
import { WhyBrainRepsSection } from "@/components/why-brainreps-section";
import { HowItWorksSection } from "@/components/how-it-works-section";
import { HomeFaq } from "@/components/home-faq";
import { FeaturedIconFlow } from "@/components/featured-icon-flow";
import { TrustedBrandsBanner } from "@/components/trusted-brands-banner";
import { AuthenticatedHome } from "@/components/authenticated-home";

export const dynamic = "force-dynamic";

export default async function HomePage() {
  const user = await getServerSessionUser();
  const { categories, enrollments, allCourses } =
    await catalogRepo.getWorkspaceSnapshot(user?.id);

  if (user) {
    return (
      <AuthenticatedHome
        user={user}
        enrollments={enrollments}
        categories={categories}
        allCourses={allCourses}
      />
    );
  }

  const featured = allCourses.filter((c) => c.isFeatured).slice(0, 4);
  const featuredIds = new Set(featured.map((c) => c.id));
  const displayedFeatured = [
    ...featured,
    ...allCourses.filter((c) => !featuredIds.has(c.id)),
  ].slice(0, 4);
  const shownInFeatured = new Set(displayedFeatured.map((c) => c.id));
  const morePopular = allCourses.filter((c) => !shownInFeatured.has(c.id)).slice(0, 4);

  return (
    <div className="space-y-10 pb-2">
      {/* Hero */}
      <section className="relative flex min-h-[76vh] items-center overflow-hidden border-b border-stone-200 bg-gradient-to-b from-white via-orange-50/50 to-stone-50">
        {/* Lazy-loaded Three.js WebGL ambient shader backdrop */}
        <HeroWebglLoader />

        <div className="relative z-10 mx-auto w-full max-w-7xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
          <div className="max-w-3xl">
            <MaskedHeadline
              text="Build job-ready skills for your next career move."
              className="text-balance text-5xl font-extrabold leading-[1.06] tracking-tight text-stone-900 sm:text-6xl lg:text-[68px]"
              delay={0.04}
            />

            <HeroStaggerItem delay={0.34}>
              <p className="mt-6 max-w-2xl text-lg leading-relaxed text-stone-600 sm:text-xl lg:text-[22px]">
                Explore practical, mentor-led courses for graduates targeting roles in Data &amp; AI,
                Software Engineering, Cloud &amp; DevOps, Product Management, and Business Analytics.
              </p>
            </HeroStaggerItem>

            <HeroStaggerItem delay={0.44}>
              <div className="mt-10 flex flex-wrap items-center gap-4">
                <Link
                  href="/courses"
                  className="inline-flex items-center gap-2.5 rounded-xl bg-orange-600 px-8 py-4 text-base font-semibold text-white shadow-md transition-colors hover:bg-orange-700"
                >
                  Explore All Courses
                  <ArrowRight className="h-5 w-5" />
                </Link>
                <Link
                  href={user ? "/dashboard" : "/register"}
                  className="inline-flex items-center gap-2 rounded-xl border border-stone-300 bg-white/90 px-8 py-4 text-base font-semibold text-stone-700 backdrop-blur-sm transition-colors hover:bg-white"
                >
                  {user ? "Go to Dashboard" : "Create Account"}
                </Link>
              </div>
            </HeroStaggerItem>
          </div>
        </div>
      </section>

      {/* Browse by Career Track (Sticky Vertical-to-Horizontal Scroll) */}
      <section id="career-tracks" className="w-full">
        <CareerTracksCarousel categories={categories} />
      </section>

      <div aria-hidden="true" className="w-full border-t border-stone-200/90" />

      {/* Featured Courses */}
      <section className="w-full">
        <FeaturedIconFlow>
          <ScrollReveal>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
                  Featured courses
                </h2>
                <p className="mt-1 text-sm text-stone-600 sm:text-base">
                  High-impact upskilling tracks built around real production workflows and portfolios.
                </p>
              </div>
              <Link
                href="/courses"
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-sm font-semibold text-orange-600 hover:text-orange-700"
              >
                See all {allCourses.length} courses
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </ScrollReveal>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {displayedFeatured.map((course, idx) => (
              <ScrollReveal key={course.id} delay={idx * 0.05} className="h-full">
                <CourseCard course={course} />
              </ScrollReveal>
            ))}
          </div>
        </FeaturedIconFlow>
      </section>

      {/* Popular Right Now */}
      <section className="w-full">
        <FeaturedIconFlow>
          <ScrollReveal>
            <div className="flex flex-wrap items-end justify-between gap-3">
              <div>
                <h2 className="text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
                  Popular across BrainReps
                </h2>
                <p className="mt-1 text-sm text-stone-600 sm:text-base">
                  Most-enrolled foundational and career programs picked by graduates.
                </p>
              </div>
              <Link
                href="/courses?sort=popular"
                className="inline-flex shrink-0 items-center gap-1 whitespace-nowrap text-sm font-semibold text-orange-600 hover:text-orange-700"
              >
                Browse all popular
                <ArrowRight className="h-4 w-4" />
              </Link>
            </div>
          </ScrollReveal>

          <div className="mt-5 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {morePopular.map((course, idx) => (
              <ScrollReveal key={course.id} delay={idx * 0.05} className="h-full">
                <CourseCard course={course} />
              </ScrollReveal>
            ))}
          </div>
        </FeaturedIconFlow>
      </section>

      {/* Why BrainReps */}
      <WhyBrainRepsSection />

      {/* How BrainReps Works */}
      <HowItWorksSection />

      {/* Trusted Brands Strip */}
      <TrustedBrandsBanner />

      {/* FAQ */}
      <section id="faq" className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="mb-5 text-left">
            <p className="text-xs font-bold uppercase tracking-wider text-orange-600">
              Common Questions
            </p>
            <h2 className="mt-1.5 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
              Frequently asked questions
            </h2>
          </div>
        </ScrollReveal>
        <ScrollReveal delay={0.06}>
          <HomeFaq />
        </ScrollReveal>
      </section>

      {/* Bottom CTA Banner */}
      <section className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <ScrollReveal>
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-stone-950 via-orange-950 to-amber-900 px-6 py-10 text-white shadow-xl sm:px-10 sm:py-12 lg:px-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -left-20 -top-20 h-64 w-64 rounded-full bg-amber-400/20 blur-3xl"
            />
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -bottom-20 -right-20 h-72 w-72 rounded-full bg-orange-500/25 blur-3xl"
            />

            <div className="relative z-10 flex flex-col gap-7 lg:flex-row lg:items-center lg:justify-between lg:gap-10">
              <div className="max-w-2xl text-left">
                <h2 className="text-3xl font-extrabold leading-tight tracking-tight sm:text-4xl lg:text-[44px]">
                  Ready to start your next skill track?
                </h2>
                <p className="mt-3 text-base leading-relaxed text-orange-100/90 sm:text-lg lg:text-xl">
                  Skip passive video loops. Ship production projects week by week with structured
                  syllabi and live milestone tracking built to get you hired.
                </p>
              </div>

              <div className="flex shrink-0 flex-wrap items-center gap-3.5 lg:justify-end">
                <Link
                  href="/courses"
                  className="inline-flex items-center gap-2 whitespace-nowrap rounded-xl bg-orange-500 px-7 py-3.5 text-sm font-semibold text-white shadow-md transition-colors hover:bg-orange-400 sm:text-base"
                >
                  Explore All Courses
                  <ArrowRight className="h-4 w-4" />
                </Link>
                <Link
                  href={user ? "/dashboard" : "/register"}
                  className="inline-flex items-center whitespace-nowrap rounded-xl border border-white/25 bg-white/10 px-7 py-3.5 text-sm font-semibold text-white backdrop-blur-sm transition-colors hover:bg-white/20 sm:text-base"
                >
                  {user ? "Open Dashboard" : "Create Free Account"}
                </Link>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>
    </div>
  );
}
