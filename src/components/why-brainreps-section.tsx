"use client";

import { useRef } from "react";
import Link from "next/link";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { ArrowRight, Briefcase, Clock, Layers, Target } from "lucide-react";

const PILLARS = [
  {
    title: "Built for graduates",
    description:
      "Skip introductory fluff and focus on the practical workflows hiring managers expect in real teams.",
    icon: Briefcase,
  },
  {
    title: "Structured weekly pacing",
    description:
      "Every program breaks complex topics into manageable weekly modules suited to full-time schedules.",
    icon: Clock,
  },
  {
    title: "Clear learning outcomes",
    description:
      "Know exactly what capabilities, architecture patterns, and artifacts you will build before enrolling.",
    icon: Layers,
  },
  {
    title: "Practitioner-led design",
    description:
      "Curated around modern production stacks, analytical rigor, and portfolio-ready decision making.",
    icon: Target,
  },
];

export function WhyBrainRepsSection() {
  const sectionRef = useRef<HTMLElement>(null);
  const prefersReduced = useReducedMotion();

  const { scrollYProgress } = useScroll({
    target: sectionRef,
    offset: ["start 92%", "center 56%"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 170,
    damping: 28,
    restDelta: 0.001,
  });

  // Staggered vertical scrub that aligns all 4 side-by-side cards' text into place on scroll
  const y0 = useTransform(smoothProgress, [0, 1], [32, 0]);
  const y1 = useTransform(smoothProgress, [0, 1], [56, 0]);
  const y2 = useTransform(smoothProgress, [0, 1], [80, 0]);
  const y3 = useTransform(smoothProgress, [0, 1], [104, 0]);
  const textOpacity = useTransform(smoothProgress, [0, 0.75, 1], [0.35, 0.9, 1]);

  const yOffsets = [y0, y1, y2, y3];

  return (
    <section
      ref={sectionRef}
      className="relative w-full overflow-hidden border-y border-orange-200/80 bg-gradient-to-br from-orange-50 via-amber-50/75 to-orange-100/80 py-14 text-stone-900 sm:py-16"
    >
      {/* Subtle warm ambient glows */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -left-24 -top-24 h-72 w-72 rounded-full bg-orange-200/45 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -bottom-24 right-0 h-80 w-80 rounded-full bg-amber-200/45 blur-3xl"
      />

      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        {/* Big Bold Heading */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="text-4xl font-extrabold leading-[1.06] tracking-tight text-stone-900 sm:text-5xl lg:text-6xl">
            Why{" "}
            <span className="bg-gradient-to-r from-orange-600 to-amber-500 bg-clip-text text-transparent">
              BrainReps
            </span>
          </h2>

          <Link
            href="/courses"
            className="inline-flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-full border border-orange-200 bg-white/85 px-4 py-2 text-xs font-semibold text-orange-700 shadow-xs backdrop-blur-sm transition-colors hover:border-orange-300 hover:bg-white sm:text-sm"
          >
            Browse catalog
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>

        {/* 4 Side-by-Side Light Cards with Scroll-Synced Text Alignment */}
        <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {PILLARS.map((pillar, idx) => {
            const Icon = pillar.icon;
            return (
              <div
                key={pillar.title}
                className="flex h-full flex-col overflow-hidden rounded-2xl border border-orange-200/75 bg-white/90 p-5 shadow-sm backdrop-blur-sm transition-all duration-300 hover:border-orange-300 hover:bg-white hover:shadow-md sm:p-6"
              >
                <motion.div
                  style={
                    prefersReduced
                      ? undefined
                      : { y: yOffsets[idx], opacity: textOpacity }
                  }
                  className="flex flex-1 flex-col will-change-transform"
                >
                  <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-orange-100/90 text-orange-600 ring-1 ring-orange-200/80">
                    <Icon className="h-5 w-5" />
                  </span>
                  <h3 className="mt-4 text-base font-bold text-stone-900 sm:text-lg">
                    {pillar.title}
                  </h3>
                  <p className="mt-2 text-xs leading-relaxed text-stone-600 sm:text-sm">
                    {pillar.description}
                  </p>
                </motion.div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
