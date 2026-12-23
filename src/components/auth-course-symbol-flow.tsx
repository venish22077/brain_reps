"use client";

import {
  BarChart3,
  Binary,
  BookOpen,
  Boxes,
  Braces,
  Brain,
  Briefcase,
  Calculator,
  ChartPie,
  Cloud,
  Code2,
  Compass,
  Cpu,
  Database,
  FileCode2,
  FolderKanban,
  Gauge,
  GitBranch,
  Globe,
  KeyRound,
  Layers,
  LineChart,
  Network,
  Rocket,
  Server,
  ShieldCheck,
  Sliders,
  Target,
  Terminal,
  TrendingUp,
  Workflow,
  Zap,
  type LucideIcon,
} from "lucide-react";

const ROW_1: LucideIcon[] = [Brain, Code2, Cloud, Database, TrendingUp, Layers, Terminal, Compass, Cpu, Braces];
const ROW_2: LucideIcon[] = [Workflow, BarChart3, GitBranch, Boxes, ShieldCheck, Binary, Server, LineChart, Target, FileCode2];
const ROW_3: LucideIcon[] = [BookOpen, Calculator, ChartPie, FolderKanban, Gauge, Sliders, Briefcase, Zap, Rocket, Network];
const ROW_4: LucideIcon[] = [Globe, KeyRound, Brain, Code2, Cloud, Database, TrendingUp, Layers, Terminal, Cpu];
const ROW_5: LucideIcon[] = [Target, BarChart3, GitBranch, ShieldCheck, Binary, Server, LineChart, Workflow, Braces, Rocket];
const ROW_6: LucideIcon[] = [FileCode2, Calculator, BookOpen, ChartPie, FolderKanban, Gauge, Sliders, Briefcase, Network, Compass];
const ROW_7: LucideIcon[] = [Boxes, Database, Cloud, Code2, Brain, Globe, KeyRound, Zap, TrendingUp, Layers];
const ROW_8: LucideIcon[] = [Cpu, Terminal, Workflow, BarChart3, ShieldCheck, Binary, Server, LineChart, Target, Rocket];

const ROWS: { icons: LucideIcon[]; animClass: string; duration: string; offsetClass: string }[] = [
  { icons: ROW_1, animClass: "br-flow-left", duration: "26s", offsetClass: "pl-0" },
  { icons: ROW_2, animClass: "br-flow-right", duration: "30s", offsetClass: "pl-6" },
  { icons: ROW_3, animClass: "br-flow-left-slow", duration: "34s", offsetClass: "pl-3" },
  { icons: ROW_4, animClass: "br-flow-right", duration: "28s", offsetClass: "pl-10" },
  { icons: ROW_5, animClass: "br-flow-left", duration: "24s", offsetClass: "pl-4" },
  { icons: ROW_6, animClass: "br-flow-right", duration: "32s", offsetClass: "pl-8" },
  { icons: ROW_7, animClass: "br-flow-left-slow", duration: "29s", offsetClass: "pl-2" },
  { icons: ROW_8, animClass: "br-flow-right", duration: "27s", offsetClass: "pl-6" },
];

export function AuthCourseSymbolFlow() {
  return (
    <div
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
      style={{
        maskImage:
          "radial-gradient(ellipse 95% 90% at 50% 50%, #000 58%, transparent 100%)",
        WebkitMaskImage:
          "radial-gradient(ellipse 95% 90% at 50% 50%, #000 58%, transparent 100%)",
      }}
    >
      <div className="flex h-full -rotate-6 scale-125 flex-col justify-between gap-4 py-4">
        {ROWS.map((row, rowIdx) => {
          // Duplicate sequence twice so translate3d(-50%, 0, 0) loops seamlessly
          const repeated = [...row.icons, ...row.icons];
          return (
            <div
              key={rowIdx}
              style={{ animationDuration: row.duration }}
              className={`flex w-max items-center gap-4 will-change-transform ${row.animClass} ${row.offsetClass}`}
            >
              {repeated.map((Icon, iconIdx) => {
                const tone = (rowIdx + iconIdx) % 3;
                const toneClass =
                  tone === 0
                    ? "border-amber-300/15 bg-amber-300/[0.06] text-amber-200/30"
                    : tone === 1
                      ? "border-orange-300/15 bg-orange-400/[0.06] text-orange-200/25"
                      : "border-white/10 bg-white/[0.04] text-white/20";

                return (
                  <span
                    key={`${rowIdx}-${iconIdx}`}
                    className={`inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border backdrop-blur-[1px] ${toneClass}`}
                  >
                    <Icon className="h-6 w-6" strokeWidth={1.6} />
                  </span>
                );
              })}
            </div>
          );
        })}
      </div>
    </div>
  );
}
