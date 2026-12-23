"use client";

import { useEffect, useRef, useState } from "react";
import {
  motion,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import { BookOpenCheck, Compass, Target } from "lucide-react";
import { cn } from "@/lib/utils";

const STEPS = [
  {
    number: "01",
    title: "Pick a career track",
    description:
      "Browse 30 programs organized across AI, Software Engineering, Cloud & DevOps, Product, and Finance Analytics.",
    icon: Compass,
  },
  {
    number: "02",
    title: "Inspect the syllabus",
    description:
      "Review clear learning outcomes, weekly modules, duration, and experience level before committing your time.",
    icon: BookOpenCheck,
  },
  {
    number: "03",
    title: "Enroll & stay focused",
    description:
      "Enroll in one or multiple tracks and organize everything cleanly inside your personal BrainReps workspace.",
    icon: Target,
  },
];

export function HowItWorksSection() {
  const rightColRef = useRef<HTMLDivElement>(null);
  const stepRefs = useRef<(HTMLDivElement | null)[]>([]);
  const prefersReduced = useReducedMotion();

  const [activeIndex, setActiveIndex] = useState(0);
  const [stepCenters, setStepCenters] = useState<number[]>([64, 240, 416]);
  const [trackHeight, setTrackHeight] = useState(480);

  useEffect(() => {
    const rightCol = rightColRef.current;
    if (!rightCol) return;

    const measure = () => {
      const centers = STEPS.map((_, idx) => {
        const el = stepRefs.current[idx];
        if (!el) return idx * 176 + 64;
        return el.offsetTop + el.offsetHeight / 2;
      });
      setStepCenters(centers);
      setTrackHeight(rightCol.offsetHeight);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(rightCol);
    stepRefs.current.forEach((el) => {
      if (el) ro.observe(el);
    });
    return () => ro.disconnect();
  }, []);

  const { scrollYProgress } = useScroll({
    target: rightColRef,
    offset: ["start 62%", "end 42%"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 200,
    damping: 30,
    restDelta: 0.001,
  });

  useEffect(() => {
    return scrollYProgress.on("change", (val) => {
      const idx = Math.min(
        STEPS.length - 1,
        Math.max(0, Math.round(val * (STEPS.length - 1)))
      );
      setActiveIndex(idx);
    });
  }, [scrollYProgress]);

  const firstCenter = stepCenters[0] ?? 64;
  const lastCenter = stepCenters[2] ?? 416;

  const lineFillScaleY = useTransform(
    smoothProgress,
    [0, 1],
    [
      Math.min(1, firstCenter / Math.max(1, trackHeight)),
      Math.min(1, lastCenter / Math.max(1, trackHeight)),
    ]
  );

  return (
    <section
      id="how-it-works"
      className="border-y border-stone-200/80 bg-white/85 py-12 sm:py-16"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-0">
          {/* Left Static / Sticky Column */}
          <div className="lg:col-span-5 lg:sticky lg:top-28 lg:self-start lg:pr-10">
            <h2 className="text-4xl font-extrabold leading-[1.05] tracking-tight text-stone-900 sm:text-5xl lg:text-6xl">
              How It Works<span className="text-orange-600">?</span>
            </h2>
          </div>

          {/* Center Dividing Line with Step Dots (active dot scales up on alignment) */}
          <div
            aria-hidden="true"
            className="relative hidden lg:col-span-1 lg:flex lg:justify-center"
          >
            <div className="relative h-full w-px bg-stone-200">
              <motion.div
                style={
                  prefersReduced
                    ? undefined
                    : { scaleY: lineFillScaleY, transformOrigin: "top center" }
                }
                className="h-full w-full bg-gradient-to-b from-orange-400 via-orange-500 to-orange-600"
              />

              {stepCenters.map((center, idx) => {
                const isActive = activeIndex === idx;
                const isPassed = activeIndex > idx;

                return (
                  <motion.span
                    key={STEPS[idx]?.number}
                    style={{ top: center }}
                    animate={
                      prefersReduced
                        ? undefined
                        : {
                            scale: isActive ? 1.85 : 1,
                          }
                    }
                    transition={{ type: "spring", stiffness: 360, damping: 24 }}
                    className={cn(
                      "absolute left-1/2 z-10 h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full transition-colors duration-300",
                      isActive
                        ? "bg-orange-600 ring-4 ring-orange-100 shadow-sm"
                        : isPassed
                          ? "bg-orange-400"
                          : "bg-stone-300"
                    )}
                  />
                );
              })}
            </div>
          </div>

          {/* Right Vertically Scrolling Steps (open typography, no card boxes) */}
          <div
            ref={rightColRef}
            className="relative space-y-10 border-l-2 border-stone-200 pl-6 sm:space-y-14 lg:col-span-6 lg:border-l-0 lg:pl-10"
          >
            {STEPS.map((step, idx) => {
              const Icon = step.icon;
              const isActive = activeIndex === idx;

              return (
                <div
                  key={step.number}
                  ref={(el) => {
                    stepRefs.current[idx] = el;
                  }}
                  className="relative py-4 sm:py-6"
                >
                  {/* Mobile dot along left track */}
                  <motion.span
                    aria-hidden="true"
                    animate={prefersReduced ? undefined : { scale: isActive ? 1.6 : 1 }}
                    transition={{ type: "spring", stiffness: 360, damping: 24 }}
                    className={cn(
                      "absolute -left-[31px] top-1/2 h-3 w-3 -translate-y-1/2 rounded-full ring-4 ring-white transition-colors lg:hidden",
                      isActive ? "bg-orange-600" : "bg-stone-300"
                    )}
                  />

                  <div className="flex items-center gap-3">
                    <span
                      className={cn(
                        "flex h-9 w-9 items-center justify-center rounded-lg transition-colors duration-300",
                        isActive
                          ? "bg-orange-600 text-white"
                          : "bg-stone-100 text-stone-400"
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span
                      className={cn(
                        "font-mono text-sm font-extrabold tracking-wider transition-colors duration-300",
                        isActive ? "text-orange-600" : "text-stone-400"
                      )}
                    >
                      STEP {step.number}
                    </span>
                  </div>

                  <h3
                    className={cn(
                      "mt-3.5 text-2xl font-extrabold tracking-tight transition-colors duration-300 sm:text-3xl lg:text-[34px] lg:leading-tight",
                      isActive ? "text-stone-900" : "text-stone-400"
                    )}
                  >
                    {step.title}
                  </h3>
                  <p
                    className={cn(
                      "mt-2.5 text-base font-bold leading-relaxed transition-colors duration-300 sm:text-lg",
                      isActive ? "text-stone-700" : "text-stone-400"
                    )}
                  >
                    {step.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}
