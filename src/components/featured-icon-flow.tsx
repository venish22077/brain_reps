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

const ROW_1: LucideIcon[] = [Brain, Code2, Cloud, Database, TrendingUp, Layers, Terminal, Compass, Cpu, Braces, Rocket, Network];
const ROW_2: LucideIcon[] = [Workflow, BarChart3, GitBranch, Boxes, ShieldCheck, Binary, Server, LineChart, Target, FileCode2, Globe, KeyRound];
const ROW_3: LucideIcon[] = [BookOpen, Calculator, ChartPie, FolderKanban, Gauge, Sliders, Briefcase, Zap, Brain, Code2, Cloud, Database];
const ROW_4: LucideIcon[] = [Target, Terminal, ShieldCheck, TrendingUp, Layers, BarChart3, Binary, GitBranch, Boxes, Network, Cpu, Rocket];
const ROW_5: LucideIcon[] = [FileCode2, LineChart, Workflow, Braces, KeyRound, Globe, Server, BookOpen, Calculator, ChartPie, FolderKanban, Gauge];
const ROW_6: LucideIcon[] = [Sliders, Briefcase, Zap, Database, Cloud, Code2, Brain, Compass, TrendingUp, Layers, Terminal, Cpu];
const ROW_7: LucideIcon[] = [Network, Rocket, ShieldCheck, BarChart3, GitBranch, Boxes, Binary, Server, LineChart, Workflow, Target, Braces];

const ROWS: { icons: LucideIcon[]; animClass: string; offsetClass: string }[] = [
  { icons: ROW_1, animClass: "br-flow-left", offsetClass: "pl-0" },
  { icons: ROW_2, animClass: "br-flow-right", offsetClass: "pl-8" },
  { icons: ROW_3, animClass: "br-flow-left-slow", offsetClass: "pl-3" },
  { icons: ROW_4, animClass: "br-flow-right", offsetClass: "pl-12" },
  { icons: ROW_5, animClass: "br-flow-left", offsetClass: "pl-5" },
  { icons: ROW_6, animClass: "br-flow-left-slow", offsetClass: "pl-10" },
  { icons: ROW_7, animClass: "br-flow-right", offsetClass: "pl-2" },
];

export function FeaturedIconFlow({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative w-full overflow-x-clip py-6">
      {/* Full-Bleed Continuous Vector Icon Pattern Extending Edge-to-Edge */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-0 overflow-hidden"
        style={{
          maskImage:
            "linear-gradient(to bottom, transparent 0%, #000 12%, #000 88%, transparent 100%)",
          WebkitMaskImage:
            "linear-gradient(to bottom, transparent 0%, #000 12%, #000 88%, transparent 100%)",
        }}
      >
        <div className="flex h-full -rotate-2 scale-105 flex-col justify-between gap-4 py-4">
          {ROWS.map((row, rowIdx) => {
            // Duplicate sequence 4x (two identical 2x halves) so translateX(-50%) fills ultra-wide edges seamlessly
            const repeated = [...row.icons, ...row.icons, ...row.icons, ...row.icons];
            return (
              <div
                key={rowIdx}
                className={`flex w-max items-center gap-5 will-change-transform ${row.animClass} ${row.offsetClass}`}
              >
                {repeated.map((Icon, iconIdx) => {
                  const tone = (rowIdx + iconIdx) % 3;
                  const toneClass =
                    tone === 0
                      ? "border-amber-300/50 bg-amber-50/55 text-amber-600/40"
                      : tone === 1
                        ? "border-orange-200/60 bg-orange-50/50 text-orange-600/35"
                        : "border-stone-200/70 bg-white/60 text-orange-700/28";

                  return (
                    <span
                      key={`${rowIdx}-${iconIdx}`}
                      className={`inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl border backdrop-blur-[1px] ${toneClass}`}
                    >
                      <Icon className="h-6 w-6" strokeWidth={1.65} />
                    </span>
                  );
                })}
              </div>
            );
          })}
        </div>
      </div>

      {/* Foreground Content aligned to standard container */}
      <div className="relative z-10 mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">{children}</div>
    </div>
  );
}
