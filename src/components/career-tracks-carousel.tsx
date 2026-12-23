"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  motion,
  useMotionValue,
  useReducedMotion,
  useScroll,
  useSpring,
  useTransform,
} from "motion/react";
import {
  Atom,
  Brackets,
  CloudCog,
  Landmark,
  Milestone,
  type LucideIcon,
} from "lucide-react";
import type { Category } from "@/lib/types";
import { cn } from "@/lib/utils";

interface CareerTracksCarouselProps {
  categories: Category[];
}

const TRACK_SUBTEXTS: Record<string, string> = {
  "data-ai-engineering":
    "Machine learning, SQL & dbt pipelines, and production LLM engineering.",
  "software-engineering":
    "Full-stack TypeScript, API design, security, and distributed systems.",
  "cloud-devops":
    "Cloud architecture, Kubernetes observability, and Terraform automation.",
  "product-management":
    "Roadmap strategy, growth experimentation, and technical API delivery.",
  "business-finance-analytics":
    "Financial modeling, SaaS forecasting, BI storytelling, and capital markets.",
};

const TRACK_STYLES: Record<
  string,
  {
    card: string;
    glow: string;
    borderHover: string;
    spotRgba: string;
    titleHover: string;
    iconColor: string;
    icon: LucideIcon;
  }
> = {
  "data-ai-engineering": {
    card: "bg-gradient-to-br from-white via-orange-50/75 to-amber-50/90",
    glow: "bg-orange-300/45",
    borderHover: "hover:border-orange-300",
    spotRgba: "rgba(234, 88, 12, 0.16)",
    titleHover: "group-hover:text-orange-700",
    iconColor: "text-orange-500",
    icon: Atom,
  },
  "software-engineering": {
    card: "bg-gradient-to-br from-white via-slate-50/90 to-sky-50/70",
    glow: "bg-sky-300/40",
    borderHover: "hover:border-sky-300",
    spotRgba: "rgba(14, 165, 233, 0.15)",
    titleHover: "group-hover:text-sky-700",
    iconColor: "text-sky-500",
    icon: Brackets,
  },
  "cloud-devops": {
    card: "bg-gradient-to-br from-white via-sky-50/75 to-teal-50/75",
    glow: "bg-teal-300/40",
    borderHover: "hover:border-teal-300",
    spotRgba: "rgba(20, 184, 166, 0.16)",
    titleHover: "group-hover:text-teal-700",
    iconColor: "text-teal-500",
    icon: CloudCog,
  },
  "product-management": {
    card: "bg-gradient-to-br from-white via-amber-50/80 to-rose-50/65",
    glow: "bg-amber-300/45",
    borderHover: "hover:border-amber-300",
    spotRgba: "rgba(245, 158, 11, 0.18)",
    titleHover: "group-hover:text-amber-700",
    iconColor: "text-amber-500",
    icon: Milestone,
  },
  "business-finance-analytics": {
    card: "bg-gradient-to-br from-white via-emerald-50/75 to-stone-50/90",
    glow: "bg-emerald-300/40",
    borderHover: "hover:border-emerald-300",
    spotRgba: "rgba(16, 185, 129, 0.15)",
    titleHover: "group-hover:text-emerald-700",
    iconColor: "text-emerald-500",
    icon: Landmark,
  },
};

const DEFAULT_STYLE = {
  card: "bg-gradient-to-br from-white via-stone-50 to-orange-50/60",
  glow: "bg-orange-300/40",
  borderHover: "hover:border-orange-300",
  spotRgba: "rgba(234, 88, 12, 0.16)",
  titleHover: "group-hover:text-orange-700",
  iconColor: "text-orange-500",
  icon: Milestone,
};

const CORNER_BURST_VECTORS = [
  { x: -96, y: -14, rotate: -22, scale: 0.9, delay: 0 },
  { x: -82, y: -58, rotate: 18, scale: 1.05, delay: 0.03 },
  { x: -50, y: -90, rotate: -14, scale: 0.85, delay: 0.05 },
  { x: -16, y: -98, rotate: 24, scale: 0.78, delay: 0.07 },
];

function TrackCard({
  cat,
  prefersReduced,
  className,
}: {
  cat: Category;
  prefersReduced: boolean | null;
  className?: string;
}) {
  const style = TRACK_STYLES[cat.slug] ?? DEFAULT_STYLE;
  const Icon = style.icon;
  const [hovered, setHovered] = useState(false);
  const [spot, setSpot] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 50,
    active: false,
  });

  const rawRotateX = useMotionValue(0);
  const rawRotateY = useMotionValue(0);
  const rotateX = useSpring(rawRotateX, { stiffness: 280, damping: 24 });
  const rotateY = useSpring(rawRotateY, { stiffness: 280, damping: 24 });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (prefersReduced || e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    const nx = (e.clientX - rect.left) / rect.width;
    const ny = (e.clientY - rect.top) / rect.height;

    setSpot({ x: nx * 100, y: ny * 100, active: true });
    rawRotateY.set((nx - 0.5) * 8);
    rawRotateX.set((0.5 - ny) * 8);
  };

  const handlePointerLeave = () => {
    setHovered(false);
    setSpot((prev) => ({ ...prev, active: false }));
    rawRotateX.set(0);
    rawRotateY.set(0);
  };

  return (
    <motion.div
      onPointerEnter={() => {
        if (!prefersReduced) setHovered(true);
      }}
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
      whileHover={prefersReduced ? undefined : { y: -8, scale: 1.015 }}
      whileTap={prefersReduced ? undefined : { scale: 0.99 }}
      style={
        prefersReduced
          ? undefined
          : {
              rotateX,
              rotateY,
              transformPerspective: 950,
            }
      }
      transition={{ type: "spring", stiffness: 340, damping: 24 }}
      className={cn("will-change-transform", className)}
    >
      <Link
        href={`/courses?category=${encodeURIComponent(cat.slug)}`}
        className={cn(
          "group relative flex aspect-[4/3] w-full flex-col justify-center overflow-hidden rounded-2xl border border-stone-200/90 p-7 text-left shadow-sm transition-all duration-300 hover:shadow-xl sm:p-9",
          style.card,
          style.borderHover
        )}
      >
        {/* Cursor-tracking radial spotlight glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-10 transition-opacity duration-300"
          style={{
            opacity: spot.active ? 1 : 0,
            background: `radial-gradient(320px circle at ${spot.x}% ${spot.y}%, ${style.spotRgba}, transparent 68%)`,
          }}
        />

        {/* Ambient corner orb expanding smoothly on hover */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute -bottom-16 -right-16 h-52 w-52 rounded-full opacity-70 blur-3xl transition-all duration-500 group-hover:scale-125 group-hover:opacity-100",
            style.glow
          )}
        />

        {/* Corner Icon Cluster exploding outward from bottom-right on hover */}
        <div
          aria-hidden="true"
          className={cn(
            "pointer-events-none absolute bottom-4 right-4 z-10 flex items-center justify-center",
            style.iconColor
          )}
        >
          {CORNER_BURST_VECTORS.map((vec, i) => (
            <motion.span
              key={i}
              initial={false}
              animate={
                prefersReduced || !hovered
                  ? { x: 0, y: 0, scale: 0.25, opacity: 0, rotate: 0 }
                  : {
                      x: vec.x,
                      y: vec.y,
                      scale: vec.scale,
                      opacity: 0.42,
                      rotate: vec.rotate,
                    }
              }
              transition={{
                type: "spring",
                stiffness: 290,
                damping: 20,
                delay: hovered ? vec.delay : 0,
              }}
              className="absolute"
            >
              <Icon className="h-6 w-6" strokeWidth={1.75} />
            </motion.span>
          ))}

          <motion.span
            initial={false}
            animate={
              prefersReduced || !hovered
                ? { x: 0, y: 0, scale: 1, rotate: 0, opacity: 0.28 }
                : { x: -10, y: -10, scale: 1.18, rotate: -10, opacity: 0.55 }
            }
            transition={{ type: "spring", stiffness: 320, damping: 20 }}
            className="relative"
          >
            <Icon className="h-16 w-16 sm:h-20 sm:w-20" strokeWidth={1.5} />
          </motion.span>
        </div>

        <div className="relative z-20 max-w-[26ch] transition-transform duration-300 ease-out group-hover:translate-x-1">
          <h3
            className={cn(
              "text-2xl font-extrabold leading-tight tracking-tight text-stone-900 transition-colors duration-200 sm:text-[26px]",
              style.titleHover
            )}
          >
            {cat.name}
          </h3>
          <p className="mt-3 text-sm font-medium leading-relaxed text-stone-600 transition-colors duration-200 group-hover:text-stone-700 sm:text-base">
            {TRACK_SUBTEXTS[cat.slug] ?? cat.description}
          </p>
        </div>
      </Link>
    </motion.div>
  );
}

export function CareerTracksCarousel({ categories }: CareerTracksCarouselProps) {
  const runwayRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const prefersReduced = useReducedMotion();
  const [overflowPx, setOverflowPx] = useState(1100);

  useEffect(() => {
    const stage = stageRef.current;
    const track = trackRef.current;
    if (!stage || !track) return;

    const measure = () => {
      const diff = Math.max(0, track.scrollWidth - stage.clientWidth);
      setOverflowPx(diff);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(stage);
    ro.observe(track);
    return () => ro.disconnect();
  }, [categories.length]);

  const { scrollYProgress } = useScroll({
    target: runwayRef,
    offset: ["start start", "end end"],
  });

  const smoothProgress = useSpring(scrollYProgress, {
    stiffness: 180,
    damping: 30,
    restDelta: 0.001,
  });

  // Pins the page while sweeping all 5 large 4:3 cards cleanly from right to left
  const endX = overflowPx > 0 ? -overflowPx : -140;
  const x = useTransform(smoothProgress, [0, 1], [0, endX]);

  const sectionHeading = (
    <div className="mb-6">
      <h2 className="text-4xl font-extrabold leading-[1.08] tracking-tight text-stone-900 sm:text-5xl lg:text-[52px]">
        Browse by{" "}
        <span className="bg-gradient-to-r from-orange-600 via-orange-500 to-amber-500 bg-clip-text text-transparent">
          career track
        </span>
      </h2>
    </div>
  );

  if (prefersReduced) {
    return (
      <div className="mx-auto w-full max-w-7xl px-4 py-4 sm:px-6 lg:px-8">
        {sectionHeading}
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
          {categories.map((cat) => (
            <TrackCard key={cat.id} cat={cat} prefersReduced={prefersReduced} />
          ))}
        </div>
      </div>
    );
  }

  return (
    <div
      ref={runwayRef}
      style={{ height: `calc(100vh + ${Math.max(520, overflowPx)}px)` }}
      className="relative w-full"
    >
      {/* Sticky viewport stage: locks vertical page progression until the carousel finishes scrolling */}
      <div className="sticky top-16 flex h-[calc(100vh-4rem)] flex-col justify-center overflow-hidden">
        <div className="mx-auto w-full max-w-7xl px-4 sm:px-6 lg:px-8">
          {sectionHeading}

          {/* Horizontal 4:3 Carousel Track */}
          <div ref={stageRef} className="w-full">
            <motion.div
              ref={trackRef}
              style={{ x }}
              className="flex w-max gap-5 will-change-transform lg:gap-6"
            >
              {categories.map((cat) => (
                <TrackCard
                  key={cat.id}
                  cat={cat}
                  prefersReduced={prefersReduced}
                  className="w-[320px] shrink-0 sm:w-[400px] lg:w-[460px]"
                />
              ))}
            </motion.div>
          </div>
        </div>
      </div>
    </div>
  );
}
