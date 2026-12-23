"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import type { SyllabusModule } from "@/lib/types";
import { cn } from "@/lib/utils";

const studioEase = [0.16, 1, 0.3, 1] as const;

interface SyllabusAccordionProps {
  syllabus: SyllabusModule[];
  durationLabel: string;
}

export function SyllabusAccordion({ syllabus, durationLabel }: SyllabusAccordionProps) {
  const [openIds, setOpenIds] = useState<string[]>(() => syllabus.map((m) => m.id));
  const allOpen = openIds.length === syllabus.length;

  const toggleModule = (id: string) => {
    setOpenIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleAll = () => {
    setOpenIds(allOpen ? [] : syllabus.map((m) => m.id));
  };

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-bold text-stone-900">Syllabus Preview</h2>
        <div className="flex items-center gap-3">
          <span className="text-xs font-medium text-stone-500">
            {syllabus.length} modules · {durationLabel}
          </span>
          {syllabus.length > 1 && (
            <button
              type="button"
              onClick={toggleAll}
              className="rounded-lg bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-700 transition-colors hover:bg-orange-100"
            >
              {allOpen ? "Collapse all" : "Expand all"}
            </button>
          )}
        </div>
      </div>

      <div className="mt-5 space-y-3">
        {syllabus.map((mod, idx) => {
          const isOpen = openIds.includes(mod.id);
          return (
            <div
              key={mod.id}
              className={cn(
                "overflow-hidden rounded-xl border transition-colors duration-200",
                isOpen
                  ? "border-orange-200 bg-orange-50/25 shadow-xs"
                  : "border-stone-200 bg-stone-50/70 hover:border-orange-200/80 hover:bg-orange-50/20"
              )}
            >
              <button
                type="button"
                onClick={() => toggleModule(mod.id)}
                aria-expanded={isOpen}
                className="flex w-full items-center justify-between gap-3 p-4 text-left"
              >
                <h3 className="text-sm font-bold text-stone-900">
                  Module {idx + 1}: {mod.title}
                </h3>
                <div className="flex shrink-0 items-center gap-2.5">
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-xs font-medium text-stone-600 ring-1 ring-stone-200">
                    {mod.durationLabel}
                  </span>
                  <motion.span
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={{ type: "spring", stiffness: 340, damping: 24 }}
                    className="inline-flex"
                  >
                    <ChevronDown
                      className={cn(
                        "h-4 w-4 transition-colors",
                        isOpen ? "text-orange-600" : "text-stone-400"
                      )}
                    />
                  </motion.span>
                </div>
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
                        opacity: { duration: 0.24, delay: 0.06 },
                      },
                    }}
                    exit={{
                      height: 0,
                      opacity: 0,
                      transition: {
                        height: { duration: 0.26, ease: studioEase },
                        opacity: { duration: 0.16 },
                      },
                    }}
                    className="overflow-hidden"
                  >
                    <motion.ul
                      initial={{ y: -8 }}
                      animate={{ y: 0 }}
                      exit={{ y: -6 }}
                      transition={{ duration: 0.28, ease: studioEase }}
                      className="flex flex-wrap gap-2 px-4 pb-4"
                    >
                      {mod.topics.map((topic, topicIdx) => (
                        <motion.li
                          key={topic}
                          initial={{ opacity: 0, y: -4 }}
                          animate={{ opacity: 1, y: 0 }}
                          transition={{
                            duration: 0.24,
                            delay: 0.04 + topicIdx * 0.025,
                            ease: studioEase,
                          }}
                          className="rounded-lg bg-white px-2.5 py-1 text-xs text-stone-600 ring-1 ring-stone-200/80"
                        >
                          {topic}
                        </motion.li>
                      ))}
                    </motion.ul>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          );
        })}
      </div>
    </section>
  );
}
