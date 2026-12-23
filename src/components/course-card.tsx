"use client";

import { useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { ArrowRight, BookOpen, CheckCircle2, Clock } from "lucide-react";
import type { CourseWithMeta } from "@/lib/types";
import { cn, formatLevel } from "@/lib/utils";

interface CourseCardProps {
  course: CourseWithMeta;
}

export function CourseCard({ course }: CourseCardProps) {
  const [spot, setSpot] = useState<{ x: number; y: number; active: boolean }>({
    x: 50,
    y: 50,
    active: false,
  });

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.pointerType === "touch") return;
    const rect = e.currentTarget.getBoundingClientRect();
    setSpot({
      x: ((e.clientX - rect.left) / rect.width) * 100,
      y: ((e.clientY - rect.top) / rect.height) * 100,
      active: true,
    });
  };

  return (
    <motion.div
      whileHover={{ y: -4 }}
      whileTap={{ scale: 0.992 }}
      transition={{ type: "spring", stiffness: 360, damping: 26 }}
      onPointerMove={handlePointerMove}
      onPointerLeave={() => setSpot((prev) => ({ ...prev, active: false }))}
      className="relative h-full"
    >
      <Link
        href={`/courses/${course.slug}`}
        className="group relative flex h-full flex-col overflow-hidden rounded-2xl border border-stone-200/90 bg-white shadow-xs transition-all duration-200 hover:border-orange-300/80 hover:shadow-lg"
      >
        {/* Subtle warm cursor spotlight glare */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 z-20 transition-opacity duration-300"
          style={{
            opacity: spot.active ? 1 : 0,
            background: `radial-gradient(240px circle at ${spot.x}% ${spot.y}%, rgba(251, 146, 60, 0.12), transparent 65%)`,
          }}
        />

        {/* Framed 16:9 Artwork */}
        <div className="p-2 pb-0">
          <div
            className={cn(
              "relative aspect-video w-full overflow-hidden rounded-xl border border-stone-100 bg-gradient-to-br",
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

        {/* Clean Card Body */}
        <div className="flex flex-1 flex-col p-4 pt-3">
          {/* Understated Labels */}
          <div className="mb-2 flex flex-wrap items-center gap-1.5">
            <span className="inline-flex rounded-md bg-orange-50/90 px-2 py-0.5 text-[10.5px] font-semibold text-orange-700/90 ring-1 ring-orange-200/60">
              {course.category.name}
            </span>
            <span className="inline-flex rounded-md bg-stone-100 px-2 py-0.5 text-[10.5px] font-medium text-stone-600">
              {formatLevel(course.level)}
            </span>
            {course.isEnrolled && (
              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[10.5px] font-semibold text-emerald-700 ring-1 ring-emerald-200/70">
                <CheckCircle2 className="h-2.5 w-2.5" />
                Enrolled
              </span>
            )}
          </div>

          <h3 className="line-clamp-2 text-[15px] font-bold leading-snug tracking-tight text-stone-900 transition-colors group-hover:text-orange-700">
            {course.title}
          </h3>
          <p className="mb-3 mt-1.5 line-clamp-2 text-xs leading-relaxed text-stone-500">
            {course.summary}
          </p>

          {/* Compact Footer Metadata + CTA */}
          <div className="mt-auto flex items-center justify-between gap-2 border-t border-stone-100 pt-3">
            <div className="flex items-center gap-2.5 text-[11px] font-medium text-stone-500">
              <span className="inline-flex items-center gap-1">
                <Clock className="h-3 w-3 text-stone-400" />
                {course.durationLabel}
              </span>
              <span className="inline-flex items-center gap-1">
                <BookOpen className="h-3 w-3 text-stone-400" />
                {course.lessonsCount}
              </span>
            </div>

            <span className="inline-flex shrink-0 items-center gap-1 text-xs font-semibold text-orange-600 transition-colors group-hover:text-orange-700">
              Open course
              <ArrowRight className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-0.5" />
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  );
}
