import Link from "next/link";
import { ArrowRight, Award, Briefcase, CheckCircle2 } from "lucide-react";
import { BrainRepsLogo } from "./brainreps-logo";
import { AuthCourseSymbolFlow } from "./auth-course-symbol-flow";
import {
  FloatingGlow,
  HeroStaggerItem,
  MaskedHeadline,
} from "./motion-primitives";

interface AuthSplitLayoutProps {
  children: React.ReactNode;
}

const highlights = [
  "Mentor-led programs built for real workflows",
  "Structured weekly roadmaps with capstones",
  "Track every enrolled course in one place",
];

const tracks = [
  "Data & AI",
  "Software Eng",
  "Cloud & DevOps",
  "Product Mgmt",
  "Business & Finance",
];

export function AuthSplitLayout({ children }: AuthSplitLayoutProps) {
  return (
    <div className="mx-auto grid h-full max-w-7xl overflow-hidden lg:grid-cols-12">
      {/* Left Themed Visual Panel */}
      <section className="relative hidden overflow-hidden bg-gradient-to-br from-stone-950 via-orange-950 to-amber-900 px-4 py-6 text-white sm:px-6 lg:col-span-6 lg:flex lg:flex-col lg:justify-between lg:px-8 xl:col-span-7">
        {/* Ambient breathing glow shapes */}
        <FloatingGlow className="pointer-events-none absolute -left-24 -top-24 h-96 w-96 rounded-full bg-amber-400/25 blur-3xl" />
        <FloatingGlow className="pointer-events-none absolute -bottom-28 right-0 h-[420px] w-[420px] rounded-full bg-orange-500/30 blur-3xl" />
        <AuthCourseSymbolFlow />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 opacity-[0.07]"
          style={{
            backgroundImage:
              "radial-gradient(circle at 1px 1px, #ffffff 1px, transparent 0)",
            backgroundSize: "28px 28px",
          }}
        />

        {/* Top Brand + Tagline */}
        <HeroStaggerItem delay={0.02} className="relative z-10 flex items-center justify-between">
          <Link href="/" className="inline-flex items-center gap-2.5 text-white">
            <BrainRepsLogo size="md" className="ring-white/30" />
            <span className="text-lg font-bold tracking-tight">BrainReps</span>
          </Link>

          <Link
            href="/courses"
            className="inline-flex items-center gap-1.5 rounded-full bg-white/10 px-3.5 py-1.5 text-xs font-semibold text-white/90 ring-1 ring-white/20 backdrop-blur-sm transition-colors hover:bg-white/20"
          >
            Browse Catalog
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </HeroStaggerItem>

        {/* Center Message & Summary Cards */}
        <div className="relative z-10 my-auto max-w-xl py-4">
          <MaskedHeadline
            as="h2"
            text="Turn ambition into job-ready capability."
            className="text-balance text-3xl font-extrabold leading-tight tracking-tight text-white xl:text-[40px]"
            delay={0.08}
          />
          <HeroStaggerItem delay={0.28}>
            <p className="mt-3 text-sm leading-relaxed text-orange-100/90 xl:text-base">
              30 practical programs built around the skills that move you closer to your next
              role.
            </p>
          </HeroStaggerItem>

          <div className="mt-6 grid grid-cols-2 gap-3">
            <HeroStaggerItem delay={0.34}>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-md transition-colors hover:bg-white/15">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-400/20 text-amber-200">
                  <Briefcase className="h-4 w-4" />
                </div>
                <p className="mt-2.5 text-sm font-bold text-white">5 Career Tracks</p>
                <p className="mt-0.5 text-xs text-orange-100/80">
                  AI, Engineering, Cloud, Product &amp; Finance
                </p>
              </div>
            </HeroStaggerItem>
            <HeroStaggerItem delay={0.42}>
              <div className="rounded-2xl border border-white/15 bg-white/10 p-3.5 backdrop-blur-md transition-colors hover:bg-white/15">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-400/25 text-orange-200">
                  <Award className="h-4 w-4" />
                </div>
                <p className="mt-2.5 text-sm font-bold text-white">30 Courses</p>
                <p className="mt-0.5 text-xs text-orange-100/80">
                  Roadmaps, capstones &amp; certificates
                </p>
              </div>
            </HeroStaggerItem>
          </div>

          <ul className="mt-5 space-y-2 text-[13px] text-orange-50/95">
            {highlights.map((item, idx) => (
              <li key={item}>
                <HeroStaggerItem delay={0.48 + idx * 0.06} className="flex items-start gap-2.5">
                  <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
                  <span>{item}</span>
                </HeroStaggerItem>
              </li>
            ))}
          </ul>
        </div>

        {/* Bottom Track Chips */}
        <HeroStaggerItem delay={0.62} className="relative z-10 flex flex-wrap gap-2">
          {tracks.map((track) => (
            <span
              key={track}
              className="rounded-full bg-white/10 px-3 py-1 text-xs font-medium text-orange-100 ring-1 ring-white/15 transition-colors hover:bg-white/20"
            >
              {track}
            </span>
          ))}
        </HeroStaggerItem>
      </section>

      {/* Right Auth Form Area — aligned flush with the Register button in Navbar */}
      <section className="flex h-full flex-col items-center justify-center overflow-hidden px-4 py-4 sm:px-6 lg:col-span-6 lg:items-end lg:px-8 xl:col-span-5">
        <HeroStaggerItem delay={0.1} className="w-full max-w-[26rem] lg:ml-auto">
          {children}
        </HeroStaggerItem>
      </section>
    </div>
  );
}
