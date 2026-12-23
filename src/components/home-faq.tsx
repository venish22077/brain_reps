"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const studioEase = [0.16, 1, 0.3, 1] as const;

const FAQ_ITEMS = [
  {
    q: "Who are BrainReps courses designed for?",
    a: "BrainReps is built for graduates and early-career professionals looking to transition into or grow within Data & AI Engineering, Software Engineering, Cloud & DevOps, Product Management, and Business & Finance Analytics.",
  },
  {
    q: "Can I enroll in multiple courses at once?",
    a: "Yes. You can enroll in as many courses as fit your schedule and manage all of them from your Dashboard and My Courses workspace.",
  },
  {
    q: "How do I choose the right starting level?",
    a: "Every course lists its level (Beginner, Intermediate, or Advanced), weekly duration, learning outcomes, and full module syllabus so you can confirm fit before enrolling.",
  },
  {
    q: "How much time should I plan per week?",
    a: "Most programs are structured around 6–14 weekly milestones, letting working graduates progress steadily alongside a full-time job or job search.",
  },
  {
    q: "Can I unenroll if my career goal changes?",
    a: "Yes. You can unenroll from any course directly from its course detail page at any time.",
  },
];

export function HomeFaq() {
  const [openIndex, setOpenIndex] = useState<number | null>(0);

  return (
    <div className="divide-y divide-stone-200 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
      {FAQ_ITEMS.map((item, idx) => {
        const isOpen = openIndex === idx;
        return (
          <motion.div
            key={item.q}
            layout="size"
            initial={{ opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{
              opacity: { duration: 0.42, delay: idx * 0.05, ease: studioEase },
              y: { duration: 0.42, delay: idx * 0.05, ease: studioEase },
              layout: { duration: 0.36, ease: studioEase },
            }}
            className={cn(
              "relative transition-colors duration-250",
              isOpen ? "bg-orange-50/40" : "bg-white"
            )}
          >
            {/* Animated left accent indicator */}
            <motion.span
              aria-hidden="true"
              initial={false}
              animate={{ scaleY: isOpen ? 1 : 0, opacity: isOpen ? 1 : 0 }}
              transition={{ duration: 0.32, ease: studioEase }}
              className="absolute inset-y-0 left-0 w-[3px] origin-top bg-orange-500"
            />

            <button
              type="button"
              onClick={() => setOpenIndex(isOpen ? null : idx)}
              aria-expanded={isOpen}
              className={cn(
                "group flex w-full gap-4 px-6 text-left transition-colors duration-200",
                isOpen
                  ? "flex-col py-7 md:flex-row md:items-start md:justify-between md:gap-8"
                  : "flex-row items-center justify-between py-5 hover:bg-orange-50/50"
              )}
            >
              <motion.span
                layout="position"
                transition={{ duration: 0.36, ease: studioEase }}
                className={cn(
                  "block transition-[font-size,padding,color] duration-300 ease-[cubic-bezier(0.16,1,0.3,1)]",
                  isOpen
                    ? "pl-0 text-xl font-extrabold leading-snug tracking-tight text-orange-950 sm:text-2xl md:w-[44%] md:shrink-0"
                    : "flex-1 pl-3 text-base font-semibold text-stone-800 group-hover:text-stone-950"
                )}
              >
                {item.q}
              </motion.span>

              <span
                className={cn(
                  "flex items-start justify-between gap-4",
                  isOpen ? "w-full md:flex-1" : "shrink-0 self-end md:self-center"
                )}
              >
                <AnimatePresence initial={false} mode="popLayout">
                  {isOpen && (
                    <motion.span
                      key="answer"
                      initial={{ opacity: 0, x: 24 }}
                      animate={{ opacity: 1, x: 0 }}
                      exit={{ opacity: 0, x: 16 }}
                      transition={{ duration: 0.34, delay: 0.04, ease: studioEase }}
                      className="block border-l-2 border-orange-200/80 pl-4 text-sm leading-relaxed text-stone-600 sm:text-[15px] md:pl-6"
                    >
                      {item.a}
                    </motion.span>
                  )}
                </AnimatePresence>

                <motion.span
                  animate={{
                    rotate: isOpen ? 180 : 0,
                    scale: isOpen ? 1.08 : 1,
                  }}
                  transition={{ type: "spring", stiffness: 320, damping: 24 }}
                  className={cn(
                    "ml-auto flex h-7 w-7 shrink-0 items-center justify-center rounded-full transition-colors duration-200",
                    isOpen
                      ? "bg-orange-100 text-orange-600"
                      : "bg-stone-100 text-stone-500"
                  )}
                >
                  <ChevronDown className="h-4 w-4" />
                </motion.span>
              </span>
            </button>
          </motion.div>
        );
      })}
    </div>
  );
}
