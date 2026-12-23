"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  ArrowRight,
  Award,
  BookOpen,
  Calendar,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Compass,
  Filter,
  Flame,
  Layers,
  Loader2,
  PieChart,
  RotateCcw,
  Search,
  TrendingUp,
  X,
} from "lucide-react";
import { apiClient } from "@/lib/api-client";
import type {
  Category,
  CourseWithMeta,
  EnrolledCourseItem,
  ModuleProgressItem,
} from "@/lib/types";
import { filterCoursesWithFallback } from "@/lib/search";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { AnimatedCounter, ScrollReveal } from "./motion-primitives";
import { cn, formatLevel } from "@/lib/utils";

const studioEase = [0.16, 1, 0.3, 1] as const;

interface DashboardAnalyticsProps {
  enrollments: EnrolledCourseItem[];
  categories: Category[];
  allCourses: CourseWithMeta[];
  initialProgress: ModuleProgressItem[];
  initialWeeklyGoalHours: number;
}

type ProgressMap = Record<string, string[]>;

function toLocalDateKey(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function parseWeeks(durationLabel: string): number {
  const match = durationLabel.match(/[\d.]+/);
  return match ? Number(match[0]) : 6;
}

function buildSmoothPath(points: { x: number; y: number }[]): string {
  if (points.length === 0) return "";
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;
  let d = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const p0 = points[i];
    const p1 = points[i + 1];
    const cx = (p0.x + p1.x) / 2;
    d += ` C ${cx} ${p0.y}, ${cx} ${p1.y}, ${p1.x} ${p1.y}`;
  }
  return d;
}

const TRACK_PALETTE = [
  { hex: "#ea580c", bar: "bg-orange-600", soft: "bg-orange-50 text-orange-700", dot: "bg-orange-600" },
  { hex: "#f59e0b", bar: "bg-amber-500", soft: "bg-amber-50 text-amber-700", dot: "bg-amber-500" },
  { hex: "#10b981", bar: "bg-emerald-500", soft: "bg-emerald-50 text-emerald-700", dot: "bg-emerald-500" },
  { hex: "#0ea5e9", bar: "bg-sky-500", soft: "bg-sky-50 text-sky-700", dot: "bg-sky-500" },
  { hex: "#8b5cf6", bar: "bg-violet-500", soft: "bg-violet-50 text-violet-700", dot: "bg-violet-500" },
];

function MiniSparkline({
  values,
  color,
  id,
}: {
  values: number[];
  color: string;
  id: string;
}) {
  const prefersReduced = useReducedMotion();
  const w = 92;
  const h = 28;
  const max = Math.max(1, ...values);
  const pts = values.map((v, i) => ({
    x: values.length > 1 ? (i / (values.length - 1)) * w : w / 2,
    y: h - 3 - (v / max) * (h - 6),
  }));
  const d = buildSmoothPath(pts);
  const area = `${d} L ${w} ${h} L 0 ${h} Z`;

  return (
    <svg viewBox={`0 0 ${w} ${h}`} className="h-7 w-24 shrink-0 overflow-visible" aria-hidden="true">
      <defs>
        <linearGradient id={id} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.28" />
          <stop offset="100%" stopColor={color} stopOpacity="0.02" />
        </linearGradient>
      </defs>
      <path d={area} fill={`url(#${id})`} />
      <motion.path
        d={d}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        initial={prefersReduced ? false : { pathLength: 0 }}
        animate={{ pathLength: 1 }}
        transition={{ duration: 0.75, ease: studioEase }}
      />
    </svg>
  );
}

export function DashboardAnalytics({
  enrollments,
  categories,
  allCourses,
  initialProgress,
  initialWeeklyGoalHours,
}: DashboardAnalyticsProps) {
  const prefersReduced = useReducedMotion();
  const [progressItems, setProgressItems] = useState<ModuleProgressItem[]>(initialProgress);
  const [weeklyGoalHours, setWeeklyGoalHours] = useState<number>(initialWeeklyGoalHours);
  const [sessionMinutes, setSessionMinutes] = useState<number>(45);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [hoveredTrackId, setHoveredTrackId] = useState<string | null>(null);
  const [hoveredRadarId, setHoveredRadarId] = useState<string | null>(null);
  const [selectedTrackId, setSelectedTrackId] = useState<string | null>(null);
  const [hoveredDay, setHoveredDay] = useState<{
    index: number;
    label: string;
    weekdayShort: string;
    minutes: number;
    level: number;
  } | null>(null);
  const [expandedCourseId, setExpandedCourseId] = useState<string | null>(
    enrollments[0]?.course.id ?? null
  );
  const [moduleSearch, setModuleSearch] = useState("");
  const [confirmReset, setConfirmReset] = useState(false);
  const [chartStyle] = useState<"area" | "bars">("area");
  const [timeframe] = useState<"4W" | "8W" | "12W">("8W");
  const [velocityMetric] = useState<"lessons" | "hours" | "modules">("hours");

  const { debouncedValue: debouncedModuleSearch, isDebouncing: isModuleDebouncing } =
    useDebouncedValue(moduleSearch.trim(), 250);

  useEffect(() => {
    setProgressItems(initialProgress);
  }, [initialProgress]);

  useEffect(() => {
    setWeeklyGoalHours(initialWeeklyGoalHours);
  }, [initialWeeklyGoalHours]);

  const progress = useMemo<ProgressMap>(() => {
    const map: ProgressMap = {};
    for (const item of progressItems) {
      if (!map[item.courseId]) map[item.courseId] = [];
      map[item.courseId].push(item.moduleId);
    }
    return map;
  }, [progressItems]);

  const progressItemMap = useMemo(() => {
    const map = new Map<string, ModuleProgressItem>();
    for (const item of progressItems) {
      map.set(`${item.courseId}:${item.moduleId}`, item);
    }
    return map;
  }, [progressItems]);

  const toggleModule = (courseId: string, moduleId: string) => {
    const isCompleted = progressItems.some(
      (item) => item.courseId === courseId && item.moduleId === moduleId
    );
    const nextCompleted = !isCompleted;

    setProgressItems((prev) => {
      if (!nextCompleted) {
        return prev.filter(
          (item) => !(item.courseId === courseId && item.moduleId === moduleId)
        );
      }
      return [
        {
          courseId,
          moduleId,
          minutesSpent: sessionMinutes,
          completedAt: new Date().toISOString(),
        },
        ...prev.filter((item) => !(item.courseId === courseId && item.moduleId === moduleId)),
      ];
    });
    setConfirmReset(false);

    void apiClient.api.v1.progress.toggle
      .$post({
        json: {
          courseId,
          moduleId,
          completed: nextCompleted,
          minutesSpent: sessionMinutes,
        },
      })
      .catch(() => {
        // Keep optimistic state if offline/transiently unavailable
      });
  };

  const resetAllProgress = () => {
    setProgressItems([]);
    setConfirmReset(false);
    void apiClient.api.v1.progress.$delete().catch(() => {});
  };

  // Core derived metrics grounded in real enrollments + Postgres module completions
  const stats = useMemo(() => {
    const enrolledCourses = enrollments.map((e) => e.course);
    const totalModules = enrolledCourses.reduce((sum, c) => sum + c.syllabus.length, 0);
    const completedModules = enrolledCourses.reduce((sum, c) => {
      const done = (progress[c.id] ?? []).filter((id) =>
        c.syllabus.some((m) => m.id === id)
      ).length;
      return sum + done;
    }, 0);

    const totalLessons = enrolledCourses.reduce((sum, c) => sum + c.lessonsCount, 0);
    const completedLessons = enrolledCourses.reduce((sum, c) => {
      if (c.syllabus.length === 0) return sum;
      const doneCount = (progress[c.id] ?? []).filter((id) =>
        c.syllabus.some((m) => m.id === id)
      ).length;
      return sum + Math.round((doneCount / c.syllabus.length) * c.lessonsCount);
    }, 0);

    const enrolledIdSet = new Set(enrolledCourses.map((c) => c.id));
    const totalLoggedMinutes = progressItems
      .filter((item) => enrolledIdSet.has(item.courseId))
      .reduce((sum, item) => sum + item.minutesSpent, 0);
    const totalLoggedHours = Math.round((totalLoggedMinutes / 60) * 10) / 10;

    const remainingModules = Math.max(0, totalModules - completedModules);
    const avgHoursPerModule =
      completedModules > 0 ? Math.max(0.5, totalLoggedMinutes / 60 / completedModules) : 0.75;
    const remainingHours = Math.round(remainingModules * avgHoursPerModule * 10) / 10;
    const estimatedWeeksLeft =
      remainingModules > 0 && weeklyGoalHours > 0
        ? Math.max(1, Math.ceil(remainingHours / weeklyGoalHours))
        : 0;

    const totalCredits = enrolledCourses.reduce((sum, c) => sum + c.credits, 0);
    const totalWeeks = enrolledCourses.reduce((sum, c) => sum + parseWeeks(c.durationLabel), 0);
    const coveredIds = new Set(enrolledCourses.map((c) => c.category.id));
    const overallPct = totalModules > 0 ? Math.round((completedModules / totalModules) * 100) : 0;
    const completedCourses = enrolledCourses.filter((c) => {
      if (c.syllabus.length === 0) return false;
      const doneCount = (progress[c.id] ?? []).filter((id) =>
        c.syllabus.some((m) => m.id === id)
      ).length;
      return doneCount === c.syllabus.length;
    }).length;

    return {
      enrolledCount: enrolledCourses.length,
      totalModules,
      completedModules,
      remainingModules,
      totalLessons,
      completedLessons,
      totalLoggedMinutes,
      totalLoggedHours,
      estimatedWeeksLeft,
      totalCredits,
      totalWeeks,
      coveredIds,
      coveredTracks: coveredIds.size,
      overallPct,
      completedCourses,
    };
  }, [enrollments, progress, progressItems, weeklyGoalHours]);

  // Career track stats for Donut, Bars, and Cross-filtering
  const trackData = useMemo(() => {
    return categories.map((cat, idx) => {
      const available = allCourses.filter((c) => c.category.id === cat.id).length;
      const enrolledInTrack = enrollments.filter((e) => e.course.category.id === cat.id);
      const enrolledCount = enrolledInTrack.length;
      const modTotal = enrolledInTrack.reduce((s, e) => s + e.course.syllabus.length, 0);
      const modDone = enrolledInTrack.reduce(
        (s, e) =>
          s +
          (progress[e.course.id] ?? []).filter((id) =>
            e.course.syllabus.some((m) => m.id === id)
          ).length,
        0
      );
      const pct = modTotal > 0 ? Math.round((modDone / modTotal) * 100) : 0;
      const catalogShare =
        allCourses.length > 0 ? Math.round((available / allCourses.length) * 100) : 0;
      return {
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        available,
        enrolledCount,
        modDone,
        modTotal,
        pct,
        catalogShare,
        color: TRACK_PALETTE[idx % TRACK_PALETTE.length],
      };
    });
  }, [categories, allCourses, enrollments, progress]);

  // Velocity series bucketed by real `completedAt` calendar weeks & user's weekly study goal
  const velocitySeries = useMemo(() => {
    const count = 8;
    const today = new Date();
    const todayMonIdx = (today.getDay() + 6) % 7;
    const currentWeekStart = new Date(today.getFullYear(), today.getMonth(), today.getDate() - todayMonIdx);
    const windowStartMs = currentWeekStart.getTime() - (count - 1) * 7 * 86_400_000;
    const weekMs = 7 * 86_400_000;
    const targetPerWeek = weeklyGoalHours;

    const courseMetaMap = new Map(enrollments.map((e) => [e.course.id, e.course]));
    const trackColorMap = new Map(trackData.map((t) => [t.id, t]));

    type WeekBucket = {
      value: number;
      byTrack: Map<string, number>;
    };
    const buckets: WeekBucket[] = Array.from({ length: count }, () => ({
      value: 0,
      byTrack: new Map(),
    }));

    for (const item of progressItems) {
      const course = courseMetaMap.get(item.courseId);
      if (!course) continue;
      const ts = new Date(item.completedAt).getTime();
      const weekIdx = Math.floor((ts - windowStartMs) / weekMs);
      if (weekIdx < 0 || weekIdx >= count) continue;

      const contribution = item.minutesSpent / 60;

      const bucket = buckets[weekIdx];
      bucket.value += contribution;
      bucket.byTrack.set(
        course.category.id,
        (bucket.byTrack.get(course.category.id) ?? 0) + contribution
      );
    }

    const rawPoints = buckets.map((bucket, i) => {
      const roundedValue = Math.round(bucket.value * 10) / 10;
      const deltaPct =
        targetPerWeek > 0 ? Math.round(((roundedValue - targetPerWeek) / targetPerWeek) * 100) : 0;

      const segments = Array.from(bucket.byTrack.entries())
        .map(([trackId, rawVal]) => {
          const tr = trackColorMap.get(trackId);
          if (!tr) return null;
          const val = Math.round(rawVal * 10) / 10;
          return val > 0 ? { id: tr.id, name: tr.name, hex: tr.color.hex, value: val } : null;
        })
        .filter((s): s is { id: string; name: string; hex: string; value: number } => s !== null);

      return {
        label: i === count - 1 ? "This wk" : `W${i + 1}`,
        target: targetPerWeek,
        value: roundedValue,
        deltaPct,
        segments,
      };
    });

    return rawPoints.map((pt, i) => {
      const start = Math.max(0, i - 1);
      const end = Math.min(rawPoints.length - 1, i + 1);
      const slice = rawPoints.slice(start, end + 1);
      const avgValue =
        Math.round((slice.reduce((acc, s) => acc + s.value, 0) / slice.length) * 10) / 10;
      return { ...pt, avgValue };
    });
  }, [enrollments, progressItems, trackData, weeklyGoalHours]);

  // 12-week calendar-aligned activity punchcard + weekday rhythm grounded in real timestamps
  const heatmapDays = useMemo(() => {
    const numWeeks = 12;
    const today = new Date();
    const todayLocal = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    const todayMonIdx = (todayLocal.getDay() + 6) % 7; // Mon=0 .. Sun=6
    const startOfCurrentWeek = new Date(todayLocal);
    startOfCurrentWeek.setDate(todayLocal.getDate() - todayMonIdx);
    const gridStart = new Date(startOfCurrentWeek);
    gridStart.setDate(startOfCurrentWeek.getDate() - (numWeeks - 1) * 7);

    const enrolledIdSet = new Set(enrollments.map((e) => e.course.id));
    const minutesByDate = new Map<string, number>();
    for (const item of progressItems) {
      if (!enrolledIdSet.has(item.courseId)) continue;
      const key = toLocalDateKey(new Date(item.completedAt));
      minutesByDate.set(key, (minutesByDate.get(key) ?? 0) + item.minutesSpent);
    }

    const days: {
      index: number;
      weekCol: number;
      weekday: number;
      weekdayShort: string;
      label: string;
      minutes: number;
      level: number;
      isFuture: boolean;
    }[] = [];

    const monthHeaders: { weekCol: number; month: string }[] = [];
    let lastMonth = "";

    for (let weekCol = 0; weekCol < numWeeks; weekCol++) {
      for (let weekday = 0; weekday < 7; weekday++) {
        const idx = weekCol * 7 + weekday;
        const d = new Date(gridStart);
        d.setDate(gridStart.getDate() + idx);
        const isFuture = d.getTime() > todayLocal.getTime();
        const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
        const weekdayShort = d.toLocaleDateString("en-US", { weekday: "short" });

        if (weekday === 0) {
          const m = d.toLocaleDateString("en-US", { month: "short" });
          if (m !== lastMonth) {
            monthHeaders.push({ weekCol, month: m });
            lastMonth = m;
          }
        }

        if (isFuture) {
          days.push({
            index: idx,
            weekCol,
            weekday,
            weekdayShort,
            label,
            minutes: 0,
            level: 0,
            isFuture,
          });
          continue;
        }

        const minutes = minutesByDate.get(toLocalDateKey(d)) ?? 0;
        let level = 0;
        if (minutes >= 120) level = 4;
        else if (minutes >= 75) level = 3;
        else if (minutes >= 45) level = 2;
        else if (minutes > 0) level = 1;

        days.push({
          index: idx,
          weekCol,
          weekday,
          weekdayShort,
          label,
          minutes,
          level,
          isFuture,
        });
      }
    }

    const chronologicalActive = days.filter((d) => !d.isFuture);
    let streak = 0;
    for (let i = chronologicalActive.length - 1; i >= 0; i--) {
      if (chronologicalActive[i].level > 0) streak++;
      else if (i < chronologicalActive.length - 1) break;
    }

    const activeDays = chronologicalActive.filter((d) => d.level > 0).length;
    const peakMinutes = Math.max(0, ...chronologicalActive.map((d) => d.minutes));

    const weekdayLabels = ["M", "T", "W", "T", "F", "S", "S"];
    const weekdayTotals = weekdayLabels.map((short, wIdx) => {
      const mins = chronologicalActive
        .filter((d) => d.weekday === wIdx)
        .reduce((sum, d) => sum + d.minutes, 0);
      return { short, mins, weekday: wIdx };
    });
    const maxWeekdayMins = Math.max(1, ...weekdayTotals.map((w) => w.mins));

    return {
      days,
      monthHeaders,
      weekdayTotals,
      maxWeekdayMins,
      streak,
      activeDays,
      peakMinutes,
    };
  }, [enrollments, progressItems]);

  // Experience Level breakdown
  const levelData = useMemo(() => {
    const source = enrollments.length > 0 ? enrollments.map((e) => e.course) : allCourses;
    const total = Math.max(1, source.length);
    return [
      { key: "beginner" as const, label: "Beginner", color: "bg-emerald-500", hex: "#10b981" },
      { key: "intermediate" as const, label: "Intermediate", color: "bg-orange-500", hex: "#ea580c" },
      { key: "advanced" as const, label: "Advanced", color: "bg-stone-800", hex: "#292524" },
    ].map((lvl) => {
      const count = source.filter((c) => c.level === lvl.key).length;
      return { ...lvl, count, pct: Math.round((count / total) * 100) };
    });
  }, [enrollments, allCourses]);

  // Multi-segment Donut math
  const donutSize = 188;
  const donutStroke = 18;
  const donutRadius = (donutSize - donutStroke) / 2;
  const donutCirc = 2 * Math.PI * donutRadius;

  const donutSegments = useMemo(() => {
    const sourceValues = trackData.map((t) =>
      stats.enrolledCount > 0 ? Math.max(t.enrolledCount, 0) : t.available
    );
    const total = Math.max(
      1,
      sourceValues.reduce((a, b) => a + b, 0)
    );
    let cumulative = 0;

    return trackData.map((track, idx) => {
      const val = sourceValues[idx];
      const fraction = val / total;
      const gap = val > 0 && sourceValues.filter((v) => v > 0).length > 1 ? 4 : 0;
      const length = Math.max(0, fraction * donutCirc - gap);
      const offset = -cumulative * donutCirc;
      cumulative += fraction;
      return { ...track, val, fraction, length, offset };
    });
  }, [trackData, stats.enrolledCount, donutCirc]);

  const focusedTrackId = hoveredTrackId ?? selectedTrackId;
  const focusedTrack = trackData.find((t) => t.id === focusedTrackId) ?? null;

  // Area / Bar SVG geometry
  const svgW = 640;
  const svgH = 228;
  const padL = 36;
  const padR = 16;
  const padT = 20;
  const padB = 30;
  const innerW = svgW - padL - padR;
  const innerH = svgH - padT - padB;
  const maxVal = Math.max(4, ...velocitySeries.map((d) => Math.max(d.value, d.target)));
  const niceMax = Math.ceil(maxVal / 2) * 2;

  const chartPoints = velocitySeries.map((d, i) => ({
    ...d,
    x:
      velocitySeries.length > 1
        ? padL + (i / (velocitySeries.length - 1)) * innerW
        : padL + innerW / 2,
    y: padT + innerH - (d.value / niceMax) * innerH,
    avgY: padT + innerH - (d.avgValue / niceMax) * innerH,
    targetY: padT + innerH - (d.target / niceMax) * innerH,
  }));
  const linePath = buildSmoothPath(chartPoints);
  const avgLinePath = buildSmoothPath(chartPoints.map((pt) => ({ x: pt.x, y: pt.avgY })));
  const areaPath =
    chartPoints.length > 0
      ? `${linePath} L ${chartPoints[chartPoints.length - 1].x} ${padT + innerH} L ${chartPoints[0].x} ${padT + innerH} Z`
      : "";
  const goalY = chartPoints[0]?.targetY ?? padT + innerH / 2;

  const metricLabel = "hrs";
  const metricTitle = "Study Hours";
  const timeframeLabel = "8-Week Pace";

  const selectedTrackName = trackData.find((t) => t.id === selectedTrackId)?.name;

  // Filtered enrollments for interactive module checklist
  const filteredChecklist = useMemo(() => {
    const byTrack = selectedTrackId
      ? enrollments.filter((e) => e.course.category.id === selectedTrackId)
      : enrollments;

    const q = debouncedModuleSearch.trim();
    if (!q) return { items: byTrack, matchType: "prefix" as const };

    return filterCoursesWithFallback(
      byTrack,
      q,
      ({ course }) => ({
        title: course.title,
        summary: course.summary,
        instructorName: course.instructorName,
        categoryName: course.category.name,
        syllabusTexts: course.syllabus.flatMap((mod) => [mod.title, ...mod.topics]),
      }),
      (a, b) => a.course.title.localeCompare(b.course.title)
    );
  }, [enrollments, selectedTrackId, debouncedModuleSearch]);

  const activeTrackFilter = (trackId: string) => {
    setSelectedTrackId((prev) => (prev === trackId ? null : trackId));
  };

  return (
    <div className="space-y-5">
      {/* KPI Metrics Row with Live Sparklines */}
      <section className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <ScrollReveal delay={0.02}>
          <motion.div
            whileHover={{ y: -3 }}
            transition={{ type: "spring", stiffness: 360, damping: 26 }}
            className="flex h-full flex-col justify-between rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm transition-shadow hover:border-orange-200 hover:shadow-md"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-orange-50 text-orange-600 ring-1 ring-orange-200/60">
                <BookOpen className="h-4 w-4" />
              </span>
              <span className="rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-orange-700">
                {stats.completedCourses} done
              </span>
            </div>
            <div className="mt-3 flex items-end justify-between gap-2">
              <div>
                <p className="text-2xl font-extrabold tracking-tight text-stone-900">
                  <AnimatedCounter value={stats.enrolledCount} />
                </p>
                <p className="text-[11px] font-medium text-stone-500">Enrolled Courses</p>
              </div>
              <MiniSparkline
                id="sp-enrolled"
                color="#ea580c"
                values={trackData.map((t) => t.enrolledCount || 0.2)}
              />
            </div>
          </motion.div>
        </ScrollReveal>

        <ScrollReveal delay={0.06}>
          <motion.div
            whileHover={{ y: -3 }}
            transition={{ type: "spring", stiffness: 360, damping: 26 }}
            className="flex h-full flex-col justify-between rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm transition-shadow hover:border-emerald-200 hover:shadow-md"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-emerald-600 ring-1 ring-emerald-200/60">
                <CheckCircle2 className="h-4 w-4" />
              </span>
              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                {stats.overallPct}%
              </span>
            </div>
            <div className="mt-3 flex items-end justify-between gap-2">
              <div>
                <p className="text-2xl font-extrabold tracking-tight text-stone-900">
                  <AnimatedCounter value={stats.completedModules} />
                  <span className="ml-1 text-sm font-semibold text-stone-400">
                    / {stats.totalModules}
                  </span>
                </p>
                <p className="text-[11px] font-medium text-stone-500">Modules Completed</p>
              </div>
              <svg viewBox="0 0 36 36" className="h-8 w-8 -rotate-90" aria-hidden="true">
                <circle cx="18" cy="18" r="14" fill="none" stroke="#e7e5e4" strokeWidth="4" />
                <motion.circle
                  cx="18"
                  cy="18"
                  r="14"
                  fill="none"
                  stroke="#10b981"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 14}
                  animate={{ strokeDashoffset: 2 * Math.PI * 14 * (1 - stats.overallPct / 100) }}
                  transition={{ duration: 0.75, ease: studioEase }}
                />
              </svg>
            </div>
          </motion.div>
        </ScrollReveal>

        <ScrollReveal delay={0.1}>
          <motion.div
            whileHover={{ y: -3 }}
            transition={{ type: "spring", stiffness: 360, damping: 26 }}
            className="flex h-full flex-col justify-between rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm transition-shadow hover:border-amber-200 hover:shadow-md"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-amber-50 text-amber-600 ring-1 ring-amber-200/60">
                <Layers className="h-4 w-4" />
              </span>
              <span className="rounded-full bg-amber-50 px-2 py-0.5 text-[10px] font-bold text-amber-700">
                {stats.totalCredits} credits
              </span>
            </div>
            <div className="mt-3 flex items-end justify-between gap-2">
              <div>
                <p className="text-2xl font-extrabold tracking-tight text-stone-900">
                  <AnimatedCounter value={stats.completedLessons} />
                  <span className="ml-1 text-sm font-semibold text-stone-400">
                    / {stats.totalLessons}
                  </span>
                </p>
                <p className="text-[11px] font-medium text-stone-500">Lessons Progressed</p>
              </div>
              <MiniSparkline
                id="sp-lessons"
                color="#f59e0b"
                values={velocitySeries.map((v) => v.value || 0.2)}
              />
            </div>
          </motion.div>
        </ScrollReveal>

        <ScrollReveal delay={0.14}>
          <motion.div
            whileHover={{ y: -3 }}
            transition={{ type: "spring", stiffness: 360, damping: 26 }}
            className="flex h-full flex-col justify-between rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm transition-shadow hover:border-sky-200 hover:shadow-md"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-sky-50 text-sky-600 ring-1 ring-sky-200/60">
                <Compass className="h-4 w-4" />
              </span>
              <span className="rounded-full bg-sky-50 px-2 py-0.5 text-[10px] font-bold text-sky-700">
                {categories.length > 0
                  ? Math.round((stats.coveredTracks / categories.length) * 100)
                  : 0}
                %
              </span>
            </div>
            <div className="mt-3 flex items-end justify-between gap-2">
              <div>
                <p className="text-2xl font-extrabold tracking-tight text-stone-900">
                  <AnimatedCounter value={stats.coveredTracks} />
                  <span className="ml-1 text-sm font-semibold text-stone-400">
                    / {categories.length}
                  </span>
                </p>
                <p className="text-[11px] font-medium text-stone-500">Active Tracks</p>
              </div>
              <div className="flex items-center gap-1.5 pb-1">
                {trackData.map((t) => (
                  <span
                    key={t.id}
                    title={`${t.name}: ${t.enrolledCount} enrolled`}
                    className={cn(
                      "h-2.5 w-2.5 rounded-full transition-transform",
                      t.enrolledCount > 0 ? t.color.dot : "bg-stone-200"
                    )}
                  />
                ))}
              </div>
            </div>
          </motion.div>
        </ScrollReveal>
      </section>

      {/* Primary Interactive Charts Row */}
      <section className="grid gap-4 lg:grid-cols-12">
        {/* Weekly Study Time Chart */}
        <ScrollReveal delay={0.05} className="lg:col-span-8">
          <div className="flex h-full flex-col rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <TrendingUp className="h-4 w-4 text-orange-600" />
                  <h2 className="text-base font-bold text-stone-900">Weekly Study Time</h2>
                </div>
                <p className="mt-0.5 text-xs text-stone-500">
                  {stats.enrolledCount === 0
                    ? "Enroll in a course to start tracking study time."
                    : stats.completedModules > 0
                      ? `${stats.totalLoggedHours}h logged across ${stats.completedModules} modules${
                          stats.estimatedWeeksLeft > 0
                            ? ` · ~${stats.estimatedWeeksLeft}w left at ${weeklyGoalHours}h/wk`
                            : " · All complete!"
                        }`
                      : `${weeklyGoalHours}h weekly target · complete a module to log study time.`}
                </p>
              </div>
              <span className="rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-[11px] font-bold text-stone-600">
                Last 8 weeks
              </span>
            </div>

            <div className="relative mt-4 flex-1">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                onMouseLeave={() => setHoveredIdx(null)}
                className="h-56 w-full overflow-visible sm:h-60"
                role="img"
                aria-label="Weekly study time area chart"
              >
                <defs>
                  <linearGradient id="brVelArea" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ea580c" stopOpacity="0.32" />
                    <stop offset="100%" stopColor="#f59e0b" stopOpacity="0.02" />
                  </linearGradient>
                  <linearGradient id="brVelBar" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#ea580c" />
                    <stop offset="100%" stopColor="#fb923c" />
                  </linearGradient>
                  <linearGradient id="brVelBarActive" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#c2410c" />
                    <stop offset="100%" stopColor="#f97316" />
                  </linearGradient>
                </defs>

                {/* Gridlines */}
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const y = padT + innerH - t * innerH;
                  return (
                    <g key={t}>
                      <line
                        x1={padL}
                        y1={y}
                        x2={svgW - padR}
                        y2={y}
                        stroke="#f1f0ee"
                        strokeWidth="1"
                      />
                      <text
                        x={padL - 8}
                        y={y + 4}
                        textAnchor="end"
                        className="fill-stone-400 text-[10px] font-medium"
                      >
                        {Math.round(t * niceMax)}
                      </text>
                    </g>
                  );
                })}

                {/* Target Dashed Line */}
                {stats.enrolledCount > 0 && (
                  <g>
                    <line
                      x1={padL}
                      y1={goalY}
                      x2={svgW - padR}
                      y2={goalY}
                      stroke="#f59e0b"
                      strokeWidth="1.5"
                      strokeDasharray="5 5"
                    />
                    <text
                      x={svgW - padR}
                      y={Math.max(12, goalY - 6)}
                      textAnchor="end"
                      className="fill-amber-600 text-[10px] font-semibold"
                    >
                      Goal: {velocitySeries[0]?.target} {metricLabel}/wk
                    </text>
                  </g>
                )}

                {/* Smooth gliding column spotlight on hover (prevents flicker between bars) */}
                {hoveredIdx !== null && chartPoints[hoveredIdx] && (
                  <motion.rect
                    initial={{ opacity: 0 }}
                    animate={{
                      opacity: 1,
                      x: chartPoints[hoveredIdx].x - 22,
                    }}
                    transition={{
                      x: { duration: 0.28, ease: studioEase },
                      opacity: { duration: 0.16, ease: studioEase },
                    }}
                    y={padT}
                    width={44}
                    height={innerH}
                    rx={10}
                    fill="#fff7ed"
                  />
                )}

                {chartStyle === "area" ? (
                  <>
                    <motion.path
                      key={`area-${timeframe}-${velocityMetric}`}
                      d={areaPath}
                      fill="url(#brVelArea)"
                      initial={{ opacity: 0 }}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.55, ease: studioEase }}
                    />
                    <motion.path
                      key={`line-${timeframe}-${velocityMetric}`}
                      d={linePath}
                      fill="none"
                      stroke="#ea580c"
                      strokeWidth="2.75"
                      strokeLinecap="round"
                      initial={prefersReduced ? false : { pathLength: 0 }}
                      animate={{ pathLength: 1 }}
                      transition={{ duration: 0.85, ease: studioEase }}
                    />
                  </>
                ) : (
                  <>
                    {/* Stacked Career-Track Bars */}
                    {chartPoints.map((pt, idx) => {
                      const stepW =
                        chartPoints.length > 1 ? innerW / (chartPoints.length - 1) : innerW;
                      const barW = Math.min(34, stepW * 0.56);
                      const isHovered = hoveredIdx === idx;
                      const totalBarH = Math.max(0, padT + innerH - pt.y);
                      const liftPx = isHovered && totalBarH > 0 ? Math.min(4, pt.y - padT) : 0;

                      if (pt.segments.length <= 1) {
                        const singleColor = pt.segments[0]?.hex;
                        const fillVal = singleColor
                          ? singleColor
                          : isHovered
                            ? "url(#brVelBarActive)"
                            : "url(#brVelBar)";
                        return (
                          <motion.rect
                            key={`bar-${timeframe}-${velocityMetric}-${pt.label}`}
                            x={pt.x - barW / 2}
                            width={barW}
                            rx={Math.min(8, barW / 2)}
                            fill={fillVal}
                            initial={{ y: padT + innerH, height: 0, opacity: 0.25 }}
                            animate={{
                              y: pt.y - liftPx,
                              height: totalBarH + liftPx,
                              opacity: hoveredIdx === null || isHovered ? 1 : 0.45,
                            }}
                            transition={{
                              y: { duration: 0.36, ease: studioEase },
                              height: { duration: 0.36, ease: studioEase },
                              opacity: { duration: 0.18, ease: studioEase },
                            }}
                          />
                        );
                      }

                      // Multi-track vertical stack from bottom baseline upward
                      let cursorY = padT + innerH;
                      const totalSegValue = Math.max(
                        1,
                        pt.segments.reduce((s, seg) => s + seg.value, 0)
                      );
                      return (
                        <g key={`stack-${timeframe}-${velocityMetric}-${pt.label}`}>
                          {pt.segments.map((seg, sIdx) => {
                            const isTop = sIdx === pt.segments.length - 1;
                            const segShareH =
                              isTop
                                ? Math.max(0, cursorY - (pt.y - liftPx))
                                : Math.max(
                                    2,
                                    Math.round((seg.value / totalSegValue) * (totalBarH + liftPx))
                                  );
                            const segY = cursorY - segShareH;
                            cursorY = segY - 1.5;

                            return (
                              <motion.rect
                                key={`${pt.label}-${seg.id}`}
                                x={pt.x - barW / 2}
                                width={barW}
                                rx={isTop ? Math.min(7, barW / 2) : 2.5}
                                fill={seg.hex}
                                initial={{ y: padT + innerH, height: 0, opacity: 0.25 }}
                                animate={{
                                  y: segY,
                                  height: Math.max(0, segShareH),
                                  opacity: hoveredIdx === null || isHovered ? 1 : 0.42,
                                }}
                                transition={{
                                  y: { duration: 0.36, ease: studioEase },
                                  height: { duration: 0.36, ease: studioEase },
                                  opacity: { duration: 0.18, ease: studioEase },
                                }}
                              />
                            );
                          })}
                        </g>
                      );
                    })}

                    {/* Rolling 3-week pace average overlay */}
                    {stats.enrolledCount > 0 && (
                      <motion.path
                        key={`avg-${timeframe}-${velocityMetric}`}
                        d={avgLinePath}
                        fill="none"
                        stroke="#44403c"
                        strokeWidth="1.75"
                        strokeDasharray="4 4"
                        strokeLinecap="round"
                        initial={prefersReduced ? false : { pathLength: 0, opacity: 0 }}
                        animate={{ pathLength: 1, opacity: 0.75 }}
                        transition={{ duration: 0.7, ease: studioEase }}
                      />
                    )}
                  </>
                )}

                {/* Contiguous hover zones (no dead gaps between columns) & axis labels */}
                {chartPoints.map((pt, idx) => {
                  const isHovered = hoveredIdx === idx;
                  const stepW =
                    chartPoints.length > 1 ? innerW / (chartPoints.length - 1) : innerW;
                  return (
                    <g
                      key={pt.label}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      className="cursor-pointer"
                    >
                      {isHovered && chartStyle === "area" && (
                        <line
                          x1={pt.x}
                          y1={padT}
                          x2={pt.x}
                          y2={padT + innerH}
                          stroke="#fdba74"
                          strokeWidth="1.5"
                          strokeDasharray="3 3"
                        />
                      )}
                      {chartStyle === "area" && (
                        <>
                          {isHovered && (
                            <motion.circle
                              cx={pt.x}
                              cy={pt.y}
                              initial={{ r: 6, opacity: 0.6 }}
                              animate={{ r: 11, opacity: 0.22 }}
                              transition={{
                                duration: 0.45,
                                ease: studioEase,
                              }}
                              className="fill-orange-400"
                            />
                          )}
                          <motion.circle
                            cx={pt.x}
                            cy={pt.y}
                            animate={{ r: isHovered ? 6.5 : 3.5 }}
                            transition={{ duration: 0.28, ease: studioEase }}
                            className="fill-white stroke-orange-600"
                            strokeWidth={isHovered ? 3 : 2.25}
                          />
                        </>
                      )}
                      <rect
                        x={pt.x - stepW / 2}
                        y={padT}
                        width={stepW}
                        height={innerH + padB}
                        fill="transparent"
                      />
                      <text
                        x={pt.x}
                        y={svgH - 8}
                        textAnchor="middle"
                        className={cn(
                          "text-[11px] font-semibold transition-colors duration-150",
                          isHovered ? "fill-orange-600" : "fill-stone-400"
                        )}
                      >
                        {pt.label}
                      </text>
                    </g>
                  );
                })}
              </svg>

              {/* Gliding Descriptive Tooltip */}
              <AnimatePresence>
                {hoveredIdx !== null && chartPoints[hoveredIdx] && (() => {
                  const pt = chartPoints[hoveredIdx];
                  const delta = Math.round((pt.value - pt.target) * 10) / 10;
                  const onTrack = delta >= 0;
                  const leftPct = Math.min(82, Math.max(18, (pt.x / svgW) * 100));

                  return (
                    <motion.div
                      key="velocity-tooltip"
                      initial={{ opacity: 0, y: 6, scale: 0.95 }}
                      animate={{
                        opacity: 1,
                        y: 0,
                        scale: 1,
                        left: `${leftPct}%`,
                      }}
                      exit={{ opacity: 0, y: 6, scale: 0.95 }}
                      transition={{
                        left: { duration: 0.28, ease: studioEase },
                        opacity: { duration: 0.14, ease: studioEase },
                        y: { duration: 0.16, ease: studioEase },
                        scale: { duration: 0.16, ease: studioEase },
                      }}
                      className="pointer-events-none absolute -top-4 z-20 min-w-[190px] -translate-x-1/2 rounded-xl border border-stone-700/80 bg-stone-900/95 px-3.5 py-2.5 text-xs text-white shadow-xl backdrop-blur-sm"
                    >
                      <div className="flex items-center justify-between gap-3">
                        <span className="font-bold text-orange-300">
                          Week {hoveredIdx + 1} · {metricTitle}
                        </span>
                        <span className="rounded bg-white/10 px-1.5 py-0.5 text-[10px] font-medium text-stone-300">
                          {timeframeLabel}
                        </span>
                      </div>
                      <p className="mt-1 whitespace-nowrap text-sm font-extrabold text-white">
                        {pt.value} {metricLabel}
                        <span className="ml-1.5 text-xs font-normal text-stone-400">
                          vs {pt.target} {metricLabel}/wk goal
                        </span>
                      </p>
                      <p
                        className={cn(
                          "mt-0.5 text-[11px] font-semibold",
                          onTrack ? "text-emerald-400" : "text-amber-300"
                        )}
                      >
                        {onTrack
                          ? delta === 0
                            ? "Met weekly target"
                            : `+${delta} ${metricLabel} ahead of goal`
                          : `${Math.abs(delta)} ${metricLabel} below weekly goal`}
                      </p>
                      {chartStyle === "bars" && pt.segments.length > 1 && (
                        <div className="mt-1.5 flex flex-wrap gap-1.5 border-t border-white/10 pt-1.5">
                          {pt.segments.map((seg) => (
                            <span
                              key={seg.id}
                              className="inline-flex items-center gap-1 text-[10px] text-stone-300"
                            >
                              <span
                                className="h-1.5 w-1.5 rounded-full"
                                style={{ backgroundColor: seg.hex }}
                              />
                              {seg.name.split(" ")[0]}: {seg.value}
                            </span>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  );
                })()}
              </AnimatePresence>

              {/* Compact Chart Legend */}
              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-2.5 text-[11px] text-stone-500">
                <div className="flex flex-wrap items-center gap-3">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="h-0.5 w-3.5 border-t-2 border-dashed border-amber-500" />
                    Weekly goal
                  </span>
                  {chartStyle === "bars" && stats.enrolledCount > 0 && (
                    <span className="inline-flex items-center gap-1.5">
                      <span className="h-0.5 w-3.5 border-t-2 border-dashed border-stone-600" />
                      Rolling avg
                    </span>
                  )}
                </div>
                {chartStyle === "bars" && (
                  <div className="flex flex-wrap items-center gap-2.5">
                    {trackData
                      .filter((t) => t.enrolledCount > 0)
                      .map((tr) => (
                        <span key={tr.id} className="inline-flex items-center gap-1 font-medium">
                          <span className={cn("h-2 w-2 rounded-full", tr.color.dot)} />
                          {tr.name.split(" ")[0]}
                        </span>
                      ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        </ScrollReveal>

        {/* Interactive Multi-Segment Donut Chart */}
        <ScrollReveal delay={0.1} className="lg:col-span-4">
          <div className="flex h-full flex-col rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <PieChart className="h-4 w-4 text-orange-600" />
                <h2 className="text-base font-bold text-stone-900">Track Breakdown</h2>
              </div>
              {selectedTrackId && (
                <button
                  type="button"
                  onClick={() => setSelectedTrackId(null)}
                  className="rounded-full bg-orange-50 px-2 py-0.5 text-[10px] font-bold text-orange-700 hover:bg-orange-100"
                >
                  Clear filter
                </button>
              )}
            </div>
            <p className="mt-0.5 text-xs text-stone-500">
              Hover or click a segment to inspect and filter modules.
            </p>

            <div className="my-3 flex items-center justify-center">
              <div className="relative flex h-[184px] items-center justify-center">
                <motion.svg
                  width={donutSize}
                  height={donutSize}
                  viewBox={`0 0 ${donutSize} ${donutSize}`}
                  className="overflow-visible"
                  role="img"
                  aria-label="Interactive career track distribution donut chart"
                  style={{ transformOrigin: "50% 50%" }}
                  animate={{ rotate: hoveredTrackId ? 360 : 0 }}
                  transition={{
                    rotate: hoveredTrackId
                      ? { duration: 4.5, ease: "linear", repeat: Infinity }
                      : { duration: 0.55, ease: studioEase },
                  }}
                >
                  <circle
                    cx={donutSize / 2}
                    cy={donutSize / 2}
                    r={donutRadius}
                    fill="none"
                    stroke="#f5f5f4"
                    strokeWidth={donutStroke}
                    transform={`rotate(-90 ${donutSize / 2} ${donutSize / 2})`}
                  />
                  <circle
                    cx={donutSize / 2}
                    cy={donutSize / 2}
                    r={56}
                    fill="none"
                    stroke="#f5f5f4"
                    strokeWidth="4"
                    transform={`rotate(-90 ${donutSize / 2} ${donutSize / 2})`}
                  />
                  <motion.circle
                    cx={donutSize / 2}
                    cy={donutSize / 2}
                    r={56}
                    fill="none"
                    stroke={focusedTrack?.color.hex ?? "#ea580c"}
                    strokeWidth="4"
                    strokeLinecap="round"
                    strokeDasharray={`${2 * Math.PI * 56} ${2 * Math.PI * 56}`}
                    initial={false}
                    animate={{
                      stroke: focusedTrack?.color.hex ?? "#ea580c",
                      strokeDashoffset:
                        2 *
                        Math.PI *
                        56 *
                        (1 -
                          (stats.enrolledCount > 0
                            ? (focusedTrack?.pct ?? stats.overallPct) / 100
                            : (focusedTrack?.available ?? 0) /
                              Math.max(1, trackData.reduce((sum, track) => sum + track.available, 0)))),
                    }}
                    transition={{
                      stroke: { duration: 0.42, ease: studioEase },
                      strokeDashoffset: { duration: 0.42, ease: studioEase },
                    }}
                    transform={`rotate(-90 ${donutSize / 2} ${donutSize / 2})`}
                  />
                  {donutSegments.map((seg) => {
                    if (seg.val <= 0) return null;
                    const isFocused = focusedTrackId === seg.id;
                    const dimmed = focusedTrackId !== null && !isFocused;
                    return (
                      <motion.circle
                        key={seg.id}
                        cx={donutSize / 2}
                        cy={donutSize / 2}
                        r={donutRadius}
                        fill="none"
                        stroke={seg.color.hex}
                        strokeLinecap="round"
                        strokeDasharray={`${seg.length} ${donutCirc}`}
                        strokeDashoffset={seg.offset}
                        transform={`rotate(-90 ${donutSize / 2} ${donutSize / 2})`}
                        onMouseEnter={() => setHoveredTrackId(seg.id)}
                        onMouseLeave={() => setHoveredTrackId(null)}
                        onClick={() => activeTrackFilter(seg.id)}
                        className="cursor-pointer"
                        initial={false}
                        animate={{
                          opacity: dimmed ? 0.35 : 1,
                          strokeWidth: isFocused ? donutStroke + 5 : donutStroke,
                        }}
                        transition={{
                          opacity: { duration: 0.22, ease: studioEase },
                          strokeWidth: { duration: 0.28, ease: studioEase },
                        }}
                      />
                    );
                  })}
                </motion.svg>

                <div className="pointer-events-none absolute inset-0 flex h-full flex-col items-center justify-center px-6 text-center">
                  {focusedTrack ? (
                    <motion.div
                      initial={false}
                      animate={{ opacity: 1 }}
                      transition={{ duration: 0.12, ease: studioEase }}
                      className="h-[52px] w-32"
                    >
                      <p className="h-8 text-2xl font-extrabold leading-8 tabular-nums text-stone-900">
                        {stats.enrolledCount > 0 ? `${focusedTrack.pct}%` : focusedTrack.available}
                      </p>
                      <p className="mt-0.5 h-4 overflow-hidden whitespace-nowrap text-[10px] font-semibold leading-4 text-stone-500">
                        {focusedTrack.name}
                      </p>
                    </motion.div>
                  ) : (
                    <div className="h-[52px] w-32">
                      <p className="h-9 text-3xl font-extrabold leading-9 tabular-nums text-stone-900">
                        {stats.overallPct}%
                      </p>
                      <p className="mt-0.5 h-4 text-[10px] font-bold uppercase leading-4 tracking-wider text-stone-400">
                        Complete
                      </p>
                    </div>
                  )}
                </div>
              </div>
            </div>

            <div className="mt-auto space-y-1">
              {trackData.map((track) => {
                const isSelected = selectedTrackId === track.id;
                const isHovered = hoveredTrackId === track.id;
                return (
                  <button
                    key={track.id}
                    type="button"
                    onMouseEnter={() => setHoveredTrackId(track.id)}
                    onMouseLeave={() => setHoveredTrackId(null)}
                    onClick={() => activeTrackFilter(track.id)}
                    className={cn(
                      "flex w-full items-center justify-between gap-2 rounded-lg px-2 py-1 text-left text-xs transition-colors",
                      isSelected
                        ? "bg-orange-50 font-bold text-orange-900 ring-1 ring-orange-200"
                        : isHovered
                          ? "bg-stone-50 text-stone-900"
                          : "text-stone-600"
                    )}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <span className={cn("h-2.5 w-2.5 shrink-0 rounded-full", track.color.dot)} />
                      <span className="truncate">{track.name}</span>
                    </span>
                    <span className="shrink-0 font-semibold text-stone-500">
                      {stats.enrolledCount > 0
                        ? `${track.enrolledCount}/${track.available}`
                        : track.available}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* Secondary Insights Row: 5-Axis Skill Radar + Labeled Activity Punchcard */}
      <section className="grid gap-4 lg:grid-cols-12">
        {/* Career Track Mastery — 5-Axis Skill Radar Chart */}
        <ScrollReveal delay={0.05} className="lg:col-span-6">
          <div className="flex h-full flex-col rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Award className="h-4 w-4 text-orange-600" />
                  <h2 className="text-base font-bold text-stone-900">Career Track Mastery</h2>
                </div>
                <p className="mt-0.5 text-xs text-stone-500">
                  5-axis skill radar comparing enrolled footprint vs. completed mastery.
                </p>
              </div>

            </div>

            {(() => {
              const radarW = 340;
              const radarH = 236;
              const cx = radarW / 2;
              const cy = 122;
              const maxR = 76;
              const axes = trackData.slice(0, 5);
              const n = Math.max(1, axes.length);
              const angleAt = (idx: number) => -Math.PI / 2 + (idx * 2 * Math.PI) / n;

              const pointAt = (idx: number, pctVal: number) => {
                const a = angleAt(idx);
                const r = (Math.max(0, Math.min(100, pctVal)) / 100) * maxR;
                return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
              };

              const ringLevels = [25, 50, 75, 100];
              const maxEnrolled = Math.max(1, ...axes.map((a) => a.enrolledCount));
              const scopeValues = axes.map((a) =>
                a.enrolledCount > 0
                  ? Math.max(32, Math.round((a.enrolledCount / maxEnrolled) * 90))
                  : 12
              );

              const masteryValues = axes.map((a) =>
                a.enrolledCount > 0 ? Math.max(16, a.pct) : 6
              );

              const scopePolygon = scopeValues
                .map((v, i) => {
                  const p = pointAt(i, v);
                  return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                })
                .join(" ");

              const masteryPolygon = masteryValues
                .map((v, i) => {
                  const p = pointAt(i, v);
                  return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                })
                .join(" ");

              const activeAxisId = hoveredRadarId ?? selectedTrackId;
              const activeAxis = axes.find((a) => a.id === activeAxisId) ?? null;

              const shortAxisLabel = (name: string) => {
                if (name.includes("Data")) return "Data & AI";
                if (name.includes("Software")) return "Software Eng";
                if (name.includes("Cloud")) return "Cloud & DevOps";
                if (name.includes("Product")) return "Product Mgmt";
                if (name.includes("Business") || name.includes("Finance")) return "Business & Fin";
                return name.split(" ").slice(0, 2).join(" ");
              };

              return (
                <div className="mt-3 grid flex-1 items-center gap-3 sm:grid-cols-12">
                  <div className="relative flex items-center justify-center sm:col-span-7">
                    <svg
                      viewBox={`0 0 ${radarW} ${radarH}`}
                      onMouseLeave={() => setHoveredRadarId(null)}
                      className="h-56 w-full max-w-[330px] overflow-visible"
                      role="img"
                      aria-label="5-axis career track mastery radar chart"
                    >
                      {/* Concentric pentagon grid rings */}
                      {ringLevels.map((lvl) => {
                        const pts = axes
                          .map((_, i) => {
                            const p = pointAt(i, lvl);
                            return `${p.x.toFixed(1)},${p.y.toFixed(1)}`;
                          })
                          .join(" ");
                        return (
                          <polygon
                            key={lvl}
                            points={pts}
                            fill={lvl === 100 ? "#fafaf9" : "none"}
                            stroke="#e7e5e4"
                            strokeWidth="1"
                          />
                        );
                      })}

                      {/* Radial spokes + Axis Labels */}
                      {axes.map((ax, i) => {
                        const outer = pointAt(i, 100);
                        const labelPt = pointAt(i, 126);
                        const isFocused = activeAxisId === ax.id;
                        const anchor =
                          Math.abs(labelPt.x - cx) < 12
                            ? "middle"
                            : labelPt.x > cx
                              ? "start"
                              : "end";

                        return (
                          <g key={ax.id}>
                            <line
                              x1={cx}
                              y1={cy}
                              x2={outer.x}
                              y2={outer.y}
                              stroke={isFocused ? "#fdba74" : "#e7e5e4"}
                              strokeWidth={isFocused ? "1.75" : "1"}
                            />
                            <text
                              x={labelPt.x}
                              y={labelPt.y + 3}
                              textAnchor={anchor}
                              className={cn(
                                "text-[10px] font-bold",
                                isFocused ? "fill-orange-700" : "fill-stone-500"
                              )}
                            >
                              {shortAxisLabel(ax.name)}
                            </text>
                          </g>
                        );
                      })}

                      {/* Outer Scope Polygon (Enrolled footprint / Catalog) */}
                      <motion.polygon
                        points={scopePolygon}
                        fill="rgba(120, 113, 108, 0.08)"
                        stroke="#a8a29e"
                        strokeWidth="1.5"
                        strokeDasharray="4 3"
                        initial={false}
                        animate={{ points: scopePolygon }}
                        transition={{ duration: 0.55, ease: studioEase }}
                      />

                      {/* Inner Verified Mastery Polygon */}
                      <motion.polygon
                        points={masteryPolygon}
                        fill="rgba(234, 88, 12, 0.22)"
                        stroke="#ea580c"
                        strokeWidth="2.25"
                        strokeLinejoin="round"
                        initial={false}
                        animate={{ points: masteryPolygon }}
                        transition={{ duration: 0.55, ease: studioEase }}
                      />

                      {/* Interactive Vertex Nodes */}
                      {axes.map((ax, i) => {
                        const pt = pointAt(i, masteryValues[i]);
                        const isFocused = activeAxisId === ax.id;
                        return (
                          <g
                            key={ax.id}
                            onMouseEnter={() => setHoveredRadarId(ax.id)}
                            onClick={() => activeTrackFilter(ax.id)}
                            className="cursor-pointer"
                          >
                            <circle cx={pt.x} cy={pt.y} r={14} fill="transparent" />
                            <motion.circle
                              cx={pt.x}
                              cy={pt.y}
                              fill={ax.color.hex}
                              stroke="#ffffff"
                              strokeWidth="2"
                              animate={{
                                cx: pt.x,
                                cy: pt.y,
                                r: isFocused ? 6.5 : 4.25,
                              }}
                              transition={{ duration: 0.32, ease: studioEase }}
                            />
                          </g>
                        );
                      })}
                    </svg>
                  </div>

                  {/* Interactive Track Readout List */}
                  <div className="space-y-1.5 sm:col-span-5">
                    {axes.map((track) => {
                      const isSelected = selectedTrackId === track.id;
                      const isHovered = hoveredRadarId === track.id;
                      return (
                        <button
                          key={track.id}
                          type="button"
                          onMouseEnter={() => setHoveredRadarId(track.id)}
                          onMouseLeave={() => setHoveredRadarId(null)}
                          onClick={() => activeTrackFilter(track.id)}
                          className={cn(
                            "flex w-full items-center justify-between gap-2 rounded-xl border px-2.5 py-2 text-left text-xs transition-colors",
                            isSelected
                              ? "border-orange-300 bg-orange-50/80 text-orange-950"
                              : isHovered
                                ? "border-stone-200 bg-stone-50 text-stone-900"
                                : "border-transparent hover:bg-stone-50/70"
                          )}
                        >
                          <span className="flex min-w-0 items-center gap-2 font-semibold">
                            <span
                              className={cn("h-2.5 w-2.5 shrink-0 rounded-full", track.color.dot)}
                            />
                            <span className="truncate">{shortAxisLabel(track.name)}</span>
                          </span>
                          <span className="shrink-0 font-bold text-stone-700">
                            {track.enrolledCount > 0 ? `${track.pct}%` : "—"}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>
        </ScrollReveal>

        {/* 12-Week Labeled Activity Punchcard + Weekday Rhythm */}
        <ScrollReveal delay={0.1} className="lg:col-span-6">
          <div className="relative flex h-full flex-col rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <div className="flex items-center gap-2">
                  <Calendar className="h-4 w-4 text-orange-600" />
                  <h2 className="text-base font-bold text-stone-900">Study Consistency</h2>
                </div>
                <p className="mt-0.5 text-xs text-stone-500">
                  12-week Mon–Sun activity punchcard &amp; weekday study rhythm.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-bold text-orange-700">
                  <Flame className="h-3 w-3" />
                  {heatmapDays.streak}d streak
                </span>
              </div>
            </div>

            <div className="relative mt-4 flex-1">
              {/* Month column headers */}
              <div className="mb-1.5 ml-8 grid grid-cols-12 text-[10px] font-semibold text-stone-400">
                {Array.from({ length: 12 }).map((_, col) => {
                  const match = heatmapDays.monthHeaders.find((m) => m.weekCol === col);
                  return <span key={col}>{match?.month ?? ""}</span>;
                })}
              </div>

              {/* 7-Row x 12-Col Punchcard Matrix */}
              <div
                onMouseLeave={() => setHoveredDay(null)}
                className="flex items-stretch gap-2"
              >
                <div className="grid w-6 shrink-0 grid-rows-7 items-center text-[10px] font-semibold text-stone-400">
                  {["Mon", "", "Wed", "", "Fri", "", "Sun"].map((lbl, idx) => (
                    <span key={idx} className="leading-none">
                      {lbl}
                    </span>
                  ))}
                </div>

                <div className="grid flex-1 grid-cols-12 grid-rows-7 gap-1">
                  {Array.from({ length: 7 }).flatMap((_, row) =>
                    Array.from({ length: 12 }).map((__, col) => {
                      const day = heatmapDays.days[col * 7 + row];
                      if (!day || day.isFuture) {
                        return (
                          <div
                            key={`empty-${col}-${row}`}
                            className="flex aspect-square items-center justify-center"
                          >
                            <span className="h-1 w-1 rounded-full bg-stone-100" />
                          </div>
                        );
                      }

                      const sizeClass =
                        day.level === 0
                          ? "h-2 w-2 bg-stone-200/80"
                          : day.level === 1
                            ? "h-3 w-3 bg-orange-200"
                            : day.level === 2
                              ? "h-3.5 w-3.5 bg-orange-400"
                              : day.level === 3
                                ? "h-4 w-4 bg-orange-500"
                                : "h-[18px] w-[18px] bg-orange-700";
                      const isActive = hoveredDay?.index === day.index;

                      return (
                        <button
                          key={day.index}
                          type="button"
                          onMouseEnter={() => setHoveredDay(day)}
                          aria-label={`${day.weekdayShort}, ${day.label}: ${day.minutes} minutes`}
                          className="group flex aspect-square items-center justify-center rounded-md transition-colors hover:bg-orange-50/70"
                        >
                          <motion.span
                            initial={{ scale: 0.4, opacity: 0 }}
                            animate={{
                              scale: isActive ? 1.28 : 1,
                              opacity: 1,
                            }}
                            transition={{
                              scale: { type: "spring", stiffness: 400, damping: 24 },
                              opacity: {
                                duration: 0.22,
                                delay: Math.min(0.35, day.weekCol * 0.02),
                              },
                            }}
                            className={cn(
                              "rounded-full transition-shadow",
                              sizeClass,
                              isActive && "ring-2 ring-orange-400 ring-offset-1"
                            )}
                          />
                        </button>
                      );
                    })
                  )}
                </div>
              </div>

              {/* Weekday Rhythm Mini-Bars */}
              <div className="mt-4 flex items-center justify-between gap-4 rounded-xl bg-stone-50/80 px-3 py-2.5">
                <span className="shrink-0 text-[11px] font-semibold text-stone-500">
                  Weekday rhythm
                </span>
                <div className="flex flex-1 items-end justify-end gap-2.5">
                  {heatmapDays.weekdayTotals.map((wd) => {
                    const heightPct =
                      wd.mins > 0
                        ? Math.max(22, Math.round((wd.mins / heatmapDays.maxWeekdayMins) * 100))
                        : 14;
                    return (
                      <div key={wd.weekday} className="flex flex-col items-center gap-1">
                        <div className="flex h-6 w-3 items-end rounded-full bg-stone-200/70 p-0.5">
                          <motion.div
                            initial={{ height: "0%" }}
                            animate={{ height: `${heightPct}%` }}
                            transition={{ duration: 0.45, ease: studioEase }}
                            className={cn(
                              "w-full rounded-full",
                              wd.mins > 0 ? "bg-orange-500" : "bg-stone-300"
                            )}
                          />
                        </div>
                        <span className="text-[9px] font-bold text-stone-400">{wd.short}</span>
                      </div>
                    );
                  })}
                </div>
              </div>

              <AnimatePresence>
                {hoveredDay && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    transition={{ duration: 0.12 }}
                    className="pointer-events-none absolute -top-8 right-0 rounded-lg bg-stone-900 px-2.5 py-1 text-[11px] font-semibold text-white shadow-lg"
                  >
                    {hoveredDay.weekdayShort}, {hoveredDay.label}:{" "}
                    <span className="text-orange-300">
                      {hoveredDay.minutes > 0 ? `${hoveredDay.minutes} min studied` : "Rest day"}
                    </span>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3 text-[11px] text-stone-500">
              <div className="flex items-center gap-3">
                <span>
                  Active: <strong className="text-stone-800">{heatmapDays.activeDays} days</strong>
                </span>
                <span>
                  Peak: <strong className="text-stone-800">{heatmapDays.peakMinutes} min</strong>
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span>Less</span>
                <span className="h-1.5 w-1.5 rounded-full bg-stone-200" />
                <span className="h-2 w-2 rounded-full bg-orange-200" />
                <span className="h-2.5 w-2.5 rounded-full bg-orange-400" />
                <span className="h-3 w-3 rounded-full bg-orange-600" />
                <span>More</span>
              </div>
            </div>
          </div>
        </ScrollReveal>
      </section>

      {/* Bottom Interactive Row: Module Checklist + Experience Level Mix */}
      <section className="grid gap-4 lg:grid-cols-12">
        {/* Interactive Module Progress Checklist */}
        <ScrollReveal delay={0.05} className={enrollments.length > 0 ? "lg:col-span-8" : "lg:col-span-7"}>
          <div className="flex h-full flex-col rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-stone-900">Track Module Progress</h2>
                <p className="mt-0.5 text-xs text-stone-500">
                  Check off syllabus modules to log timestamped progress &amp; study minutes to your account.
                </p>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center gap-1 rounded-lg bg-stone-100 px-2 py-1">
                  <Clock className="h-3 w-3 text-orange-600" />
                  <span className="text-[10px] font-semibold text-stone-500">Log time:</span>
                  {[30, 45, 60, 90].map((mins) => (
                    <button
                      key={mins}
                      type="button"
                      onClick={() => setSessionMinutes(mins)}
                      className={cn(
                        "rounded px-1.5 py-0.5 text-[10px] font-bold transition-colors",
                        sessionMinutes === mins
                          ? "bg-white text-orange-700 shadow-xs"
                          : "text-stone-500 hover:text-stone-800"
                      )}
                    >
                      {mins}m
                    </button>
                  ))}
                </div>
                {stats.completedModules > 0 && (
                  <div className="flex items-center gap-2">
                  {confirmReset ? (
                    <>
                      <button
                        type="button"
                        onClick={resetAllProgress}
                        className="rounded-lg bg-rose-600 px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-rose-700"
                      >
                        Confirm reset
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmReset(false)}
                        className="rounded-lg bg-stone-100 px-2 py-1 text-[11px] font-semibold text-stone-600 hover:bg-stone-200"
                      >
                        Cancel
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmReset(true)}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 px-2.5 py-1 text-[11px] font-semibold text-stone-500 transition-colors hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                    >
                      <RotateCcw className="h-3 w-3" />
                      Reset
                    </button>
                  )}
                  </div>
                )}
              </div>
            </div>

            {enrollments.length === 0 ? (
              <div className="my-auto rounded-xl border border-dashed border-stone-300 bg-stone-50/60 px-5 py-10 text-center">
                <p className="text-sm font-semibold text-stone-900">
                  No enrolled courses to track yet
                </p>
                <p className="mt-1 text-xs text-stone-500">
                  Enroll in any course to unlock interactive module checklists and live pace tracking.
                </p>
                <Link
                  href="/courses"
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-orange-600 px-4 py-2 text-xs font-semibold text-white hover:bg-orange-700"
                >
                  Explore Courses
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ) : (
              <>
                <div className="mt-4 flex flex-wrap items-center gap-2">
                  <div className="relative min-w-[200px] flex-1">
                    <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-stone-400" />
                    <input
                      type="search"
                      value={moduleSearch}
                      onChange={(e) => setModuleSearch(e.target.value)}
                      placeholder="Search courses or modules..."
                      aria-label="Search courses or modules"
                      className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2 pl-8 pr-8 text-xs text-stone-900 placeholder:text-stone-400 focus:border-orange-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                    />
                    {isModuleDebouncing ? (
                      <Loader2 className="absolute right-2.5 top-1/2 h-3 w-3 -translate-y-1/2 animate-spin text-orange-600" />
                    ) : moduleSearch ? (
                      <button
                        type="button"
                        onClick={() => setModuleSearch("")}
                        aria-label="Clear search"
                        className="absolute right-2 top-1/2 -translate-y-1/2 rounded p-0.5 text-stone-400 hover:bg-stone-200/70"
                      >
                        <X className="h-3 w-3" />
                      </button>
                    ) : null}
                  </div>

                  {selectedTrackName && (
                    <button
                      type="button"
                      onClick={() => setSelectedTrackId(null)}
                      className="inline-flex items-center gap-1.5 rounded-full bg-orange-600 px-3 py-1.5 text-[11px] font-semibold text-white shadow-xs hover:bg-orange-700"
                    >
                      <Filter className="h-3 w-3" />
                      {selectedTrackName}
                      <X className="h-3 w-3" />
                    </button>
                  )}

                  <span className="rounded-full bg-orange-50 px-2.5 py-1 text-[11px] font-bold text-orange-700">
                    {stats.completedModules}/{stats.totalModules} done
                  </span>
                </div>

                {debouncedModuleSearch &&
                  filteredChecklist.matchType === "related" &&
                  filteredChecklist.items.length > 0 && (
                    <div className="mt-3 rounded-lg border border-amber-200 bg-amber-50/80 px-3 py-1.5 text-[11px] font-medium text-amber-900">
                      No titles start with &ldquo;{debouncedModuleSearch}&rdquo;. Showing closely
                      related results.
                    </div>
                  )}

                {filteredChecklist.items.length === 0 ? (
                  <div className="mt-4 rounded-xl border border-dashed border-stone-300 bg-stone-50/60 px-4 py-8 text-center">
                    <p className="text-xs font-semibold text-stone-700">
                      No enrolled courses match your current filter.
                    </p>
                    <button
                      type="button"
                      onClick={() => {
                        setModuleSearch("");
                        setSelectedTrackId(null);
                      }}
                      className="mt-2 text-xs font-semibold text-orange-600 hover:underline"
                    >
                      Reset filters
                    </button>
                  </div>
                ) : (
                  <div className="mt-4 space-y-2.5">
                    {filteredChecklist.items.map(({ course }) => {
                      const doneIds = progress[course.id] ?? [];
                      const doneCount = course.syllabus.filter((m) => doneIds.includes(m.id)).length;
                      const totalCount = course.syllabus.length;
                      const coursePct =
                        totalCount > 0 ? Math.round((doneCount / totalCount) * 100) : 0;
                      const isOpen = debouncedModuleSearch
                        ? true
                        : expandedCourseId === course.id;

                      return (
                        <div
                          key={course.id}
                          className={cn(
                            "overflow-hidden rounded-xl border transition-colors",
                            isOpen
                              ? "border-orange-200 bg-orange-50/35"
                              : "border-stone-200 bg-stone-50/50 hover:border-orange-200/80"
                          )}
                        >
                          <button
                            type="button"
                            onClick={() => setExpandedCourseId(isOpen ? null : course.id)}
                            aria-expanded={isOpen}
                            className="flex w-full items-center justify-between gap-3 px-3.5 py-3 text-left"
                          >
                            <div className="min-w-0 flex-1">
                              <div className="flex flex-wrap items-center gap-2">
                                <span className="truncate text-sm font-bold text-stone-900">
                                  {course.title}
                                </span>
                                <span className="text-[10px] font-semibold text-stone-400">
                                  {formatLevel(course.level)}
                                </span>
                              </div>
                              <div className="mt-1.5 flex items-center gap-2.5">
                                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-stone-200/80">
                                  <motion.div
                                    className={cn(
                                      "h-full rounded-full",
                                      coursePct === 100 ? "bg-emerald-500" : "bg-orange-500"
                                    )}
                                    animate={{ width: `${coursePct}%` }}
                                    transition={{ duration: 0.45, ease: studioEase }}
                                  />
                                </div>
                                <span className="w-16 shrink-0 text-right text-[11px] font-semibold text-stone-600">
                                  {doneCount}/{totalCount} ({coursePct}%)
                                </span>
                              </div>
                            </div>
                            <motion.span
                              animate={{ rotate: isOpen ? 180 : 0 }}
                              transition={{ type: "spring", stiffness: 320, damping: 24 }}
                              className="inline-flex shrink-0"
                            >
                              <ChevronDown
                                className={cn(
                                  "h-4 w-4",
                                  isOpen ? "text-orange-600" : "text-stone-400"
                                )}
                              />
                            </motion.span>
                          </button>

                          <AnimatePresence initial={false}>
                            {isOpen && (
                              <motion.div
                                initial={{ height: 0, opacity: 0 }}
                                animate={{
                                  height: "auto",
                                  opacity: 1,
                                  transition: {
                                    height: { duration: 0.36, ease: studioEase },
                                    opacity: { duration: 0.24, delay: 0.05 },
                                  },
                                }}
                                exit={{
                                  height: 0,
                                  opacity: 0,
                                  transition: {
                                    height: { duration: 0.24, ease: studioEase },
                                    opacity: { duration: 0.14 },
                                  },
                                }}
                                className="overflow-hidden border-t border-stone-200/80 bg-white"
                              >
                                <motion.ul
                                  initial={{ y: -8 }}
                                  animate={{ y: 0 }}
                                  exit={{ y: -4 }}
                                  transition={{ duration: 0.26, ease: studioEase }}
                                  className="divide-y divide-stone-100 px-3.5 py-0.5"
                                >
                                  {course.syllabus.map((mod, idx) => {
                                    const checked = doneIds.includes(mod.id);
                                    return (
                                      <motion.li
                                        key={mod.id}
                                        initial={{ opacity: 0, y: -4 }}
                                        animate={{ opacity: 1, y: 0 }}
                                        transition={{
                                          duration: 0.2,
                                          delay: 0.03 + idx * 0.025,
                                          ease: studioEase,
                                        }}
                                      >
                                        <button
                                          type="button"
                                          onClick={() => toggleModule(course.id, mod.id)}
                                          className="flex w-full items-center justify-between gap-3 py-2.5 text-left transition-colors hover:text-orange-700"
                                        >
                                          <span className="flex min-w-0 items-center gap-2.5">
                                            <motion.span
                                              whileTap={{ scale: 0.85 }}
                                              animate={{ scale: checked ? [1, 1.15, 1] : 1 }}
                                              transition={{ duration: 0.22 }}
                                              className={cn(
                                                "flex h-4.5 w-4.5 shrink-0 items-center justify-center rounded-md border transition-colors",
                                                checked
                                                  ? "border-emerald-500 bg-emerald-500 text-white"
                                                  : "border-stone-300 bg-white text-transparent"
                                              )}
                                            >
                                              <Check className="h-3 w-3 stroke-[3]" />
                                            </motion.span>
                                            <span
                                              className={cn(
                                                "truncate text-xs font-medium sm:text-sm",
                                                checked
                                                  ? "text-stone-400 line-through"
                                                  : "text-stone-800"
                                              )}
                                            >
                                              Module {idx + 1}: {mod.title}
                                            </span>
                                          </span>
                                          <span className="flex shrink-0 items-center gap-1.5">
                                            {checked && (
                                              <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-semibold text-emerald-700">
                                                {progressItemMap.get(`${course.id}:${mod.id}`)
                                                  ?.minutesSpent ?? 45}
                                                m logged
                                              </span>
                                            )}
                                            <span className="rounded-full bg-stone-100 px-2 py-0.5 text-[10px] font-medium text-stone-600">
                                              {mod.durationLabel}
                                            </span>
                                          </span>
                                        </button>
                                      </motion.li>
                                    );
                                  })}
                                </motion.ul>
                              </motion.div>
                            )}
                          </AnimatePresence>
                        </div>
                      );
                    })}
                  </div>
                )}
              </>
            )}
          </div>
        </ScrollReveal>

        {/* Experience Level Mix Card */}
        <ScrollReveal delay={0.1} className={enrollments.length > 0 ? "lg:col-span-4" : "lg:col-span-5"}>
          <div className="flex h-full flex-col rounded-2xl border border-stone-200/90 bg-white p-4 shadow-sm sm:p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="text-base font-bold text-stone-900">Experience Mix</h2>
              <span className="text-[10px] font-semibold uppercase tracking-wider text-stone-400">
                {stats.enrolledCount > 0 ? "Enrolled" : "Catalog"}
              </span>
            </div>
            <p className="mt-0.5 text-xs text-stone-500">
              Click any level to browse matching programs.
            </p>

            {/* Stacked Bar */}
            <div className="mt-4 flex h-3.5 w-full overflow-hidden rounded-full bg-stone-100">
              {levelData.map((lvl, idx) => (
                <motion.div
                  key={lvl.key}
                  title={`${lvl.label}: ${lvl.count} (${lvl.pct}%)`}
                  className={cn("h-full first:rounded-l-full last:rounded-r-full", lvl.color)}
                  initial={{ width: "0%" }}
                  animate={{ width: `${lvl.pct}%` }}
                  transition={{ duration: 0.7, delay: idx * 0.08, ease: studioEase }}
                />
              ))}
            </div>

            <div className="mt-4 space-y-2.5">
              {levelData.map((lvl) => (
                <Link
                  key={lvl.key}
                  href={`/courses?level=${lvl.key}`}
                  className="group block rounded-xl border border-stone-200/80 bg-stone-50/60 p-3 transition-all hover:border-orange-200 hover:bg-orange-50/35"
                >
                  <div className="flex items-center justify-between text-xs">
                    <span className="flex items-center gap-2 font-semibold text-stone-800 group-hover:text-orange-700">
                      <span className={cn("h-2.5 w-2.5 rounded-full", lvl.color)} />
                      {lvl.label}
                    </span>
                    <span className="font-bold text-stone-900">
                      {lvl.count}{" "}
                      <span className="font-medium text-stone-400">({lvl.pct}%)</span>
                    </span>
                  </div>
                  <div className="mt-2 h-1.5 w-full overflow-hidden rounded-full bg-stone-200/70">
                    <motion.div
                      className={cn("h-full rounded-full", lvl.color)}
                      initial={{ width: "0%" }}
                      animate={{ width: `${lvl.pct}%` }}
                      transition={{ duration: 0.65, ease: studioEase }}
                    />
                  </div>
                </Link>
              ))}
            </div>

            <div className="mt-auto flex items-center justify-between border-t border-stone-100 pt-3.5 text-xs text-stone-500">
              <span>
                Study plan:{" "}
                <strong className="font-semibold text-stone-900">
                  {stats.enrolledCount > 0 ? `${stats.totalWeeks} weeks` : "Enroll to plan"}
                </strong>
              </span>
              <Link
                href="/courses"
                className="inline-flex items-center gap-1 font-semibold text-orange-600 hover:text-orange-700"
              >
                Explore
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>
        </ScrollReveal>
      </section>
    </div>
  );
}
