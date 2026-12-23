"use client";

import { useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  ArrowRight,
  Check,
  ChevronDown,
  CreditCard,
  ShieldCheck,
  Sparkles,
  Tag,
} from "lucide-react";
import {
  PRICING_PLANS,
  formatMoney,
  getCoursePriceMinorUnits,
} from "@/lib/pricing";
import type { CourseWithMeta, CurrencyCode, PlanId } from "@/lib/types";
import { HeroStaggerItem, MaskedHeadline, ScrollReveal } from "./motion-primitives";
import { cn, formatLevel } from "@/lib/utils";

const studioEase = [0.16, 1, 0.3, 1] as const;

const BILLING_FAQ = [
  {
    q: "Should I buy an individual course or BrainReps Pro?",
    a: "If you only need one focused skill track right now, single-course purchase gives you lifetime access to that syllabus. If you plan to take 2 or more courses or explore across multiple tracks, BrainReps Pro unlocks all 30 courses plus analytics and certificates.",
  },
  {
    q: "What promo codes work during checkout?",
    a: "You can test checkout discounts right away using BRAIN20 for 20% off or GRADUATE50 for 50% off on any plan or course.",
  },
  {
    q: "Which payment methods are supported?",
    a: "Our payment gateway supports Credit/Debit Cards (Visa, Mastercard, Amex, RuPay), instant UPI (with INR pricing), and NetBanking.",
  },
  {
    q: "Can I cancel or switch my Pro billing cycle later?",
    a: "Yes. You can switch between Monthly, Annual, and Starter plans anytime from your Pricing or Checkout workspace.",
  },
];

interface PricingViewProps {
  activePlan?: PlanId;
  featuredCourses: CourseWithMeta[];
}

export function PricingView({ activePlan, featuredCourses }: PricingViewProps) {
  const [cycle, setCycle] = useState<"monthly" | "annual">("annual");
  const [currency, setCurrency] = useState<CurrencyCode>("USD");
  const [openFaq, setOpenFaq] = useState<number | null>(0);

  return (
    <div className="mx-auto max-w-7xl space-y-12 px-4 py-8 sm:px-6 sm:py-10 lg:px-8">
      {/* Header + Toggles */}
      <div className="flex flex-col items-start justify-between gap-6 lg:flex-row lg:items-end">
        <div className="max-w-2xl">
          <HeroStaggerItem delay={0.02}>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-3 py-1 text-xs font-bold uppercase tracking-wider text-orange-700 ring-1 ring-orange-200/80">
              <Sparkles className="h-3.5 w-3.5" />
              Flexible Plans &amp; Single-Course Access
            </span>
          </HeroStaggerItem>
          <MaskedHeadline
            text="Transparent pricing for every career goal."
            className="mt-3 text-3xl font-extrabold leading-tight tracking-tight text-stone-900 sm:text-4xl lg:text-[46px]"
            delay={0.06}
          />
          <HeroStaggerItem delay={0.18}>
            <p className="mt-3 text-sm leading-relaxed text-stone-600 sm:text-base">
              Unlock all 30 structured programs with Pro All-Access, or purchase individual courses
              one at a time. Try <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs font-semibold text-orange-700">BRAIN20</code> or{" "}
              <code className="rounded bg-stone-100 px-1.5 py-0.5 text-xs font-semibold text-orange-700">GRADUATE50</code> at checkout.
            </p>
          </HeroStaggerItem>
        </div>

        {/* Billing Cycle + Currency Controls */}
        <HeroStaggerItem delay={0.22}>
          <div className="flex flex-wrap items-center gap-3">
            <div className="inline-flex rounded-xl border border-stone-200 bg-white p-1 shadow-xs">
              {(["monthly", "annual"] as const).map((option) => (
                <button
                  key={option}
                  type="button"
                  onClick={() => setCycle(option)}
                  className={cn(
                    "relative inline-flex items-center gap-1.5 rounded-lg px-3.5 py-1.5 text-xs font-semibold capitalize transition-colors",
                    cycle === option ? "text-white" : "text-stone-600 hover:text-stone-900"
                  )}
                >
                  {cycle === option && (
                    <motion.span
                      layoutId="pricing-cycle-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-orange-600 shadow-xs"
                    />
                  )}
                  <span className="relative z-10">{option}</span>
                  {option === "annual" && (
                    <span
                      className={cn(
                        "relative z-10 rounded-full px-1.5 py-0.5 text-[10px] font-bold",
                        cycle === "annual"
                          ? "bg-white/20 text-white"
                          : "bg-emerald-50 text-emerald-700"
                      )}
                    >
                      Save 34%
                    </span>
                  )}
                </button>
              ))}
            </div>

            <div className="inline-flex rounded-xl border border-stone-200 bg-white p-1 shadow-xs">
              {(["USD", "INR"] as const).map((curr) => (
                <button
                  key={curr}
                  type="button"
                  onClick={() => setCurrency(curr)}
                  className={cn(
                    "relative rounded-lg px-3 py-1.5 text-xs font-bold transition-colors",
                    currency === curr ? "text-stone-900" : "text-stone-500 hover:text-stone-900"
                  )}
                >
                  {currency === curr && (
                    <motion.span
                      layoutId="pricing-currency-pill"
                      transition={{ type: "spring", stiffness: 420, damping: 32 }}
                      className="absolute inset-0 rounded-lg bg-stone-100"
                    />
                  )}
                  <span className="relative z-10">
                    {curr === "USD" ? "$ USD" : "₹ INR"}
                  </span>
                </button>
              ))}
            </div>
          </div>
        </HeroStaggerItem>
      </div>

      {/* 3 Subscription Plan Cards */}
      <section className="grid gap-5 lg:grid-cols-3">
        {PRICING_PLANS.map((plan, idx) => {
          const isPro = plan.id === "pro_monthly";
          const effectivePlanId: PlanId =
            isPro && cycle === "annual" ? "pro_annual" : plan.id;
          const isCurrentPlan =
            activePlan === effectivePlanId ||
            (isPro && (activePlan === "pro_monthly" || activePlan === "pro_annual"));

          const monthlyMinor =
            currency === "INR"
              ? cycle === "annual"
                ? plan.annualMonthlyInrPaise
                : plan.monthlyInrPaise
              : cycle === "annual"
                ? plan.annualMonthlyUsdCents
                : plan.monthlyUsdCents;

          const annualTotalMinor = monthlyMinor * 12;

          return (
            <ScrollReveal key={plan.id} delay={idx * 0.06} className="h-full">
              <motion.div
                whileHover={{ y: -4 }}
                transition={{ type: "spring", stiffness: 360, damping: 26 }}
                className={cn(
                  "relative flex h-full flex-col rounded-2xl border p-6 shadow-sm transition-shadow sm:p-7",
                  plan.highlighted
                    ? "border-orange-300 bg-gradient-to-b from-white via-orange-50/30 to-white shadow-lg ring-1 ring-orange-200/80"
                    : "border-stone-200 bg-white hover:shadow-md"
                )}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-xl font-extrabold text-stone-900">{plan.name}</h2>
                    <p className="mt-1 text-xs leading-relaxed text-stone-600 sm:text-sm">
                      {plan.tagline}
                    </p>
                  </div>
                  {plan.badge && (
                    <span className="shrink-0 rounded-full bg-orange-600 px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-wider text-white">
                      {plan.badge}
                    </span>
                  )}
                </div>

                <div className="mt-6 border-b border-stone-100 pb-6">
                  <div className="flex items-baseline gap-1.5">
                    <AnimatePresence mode="wait">
                      <motion.span
                        key={`${plan.id}-${cycle}-${currency}`}
                        initial={{ opacity: 0, y: 6 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.18, ease: studioEase }}
                        className="text-4xl font-extrabold tracking-tight text-stone-900"
                      >
                        {formatMoney(monthlyMinor, currency)}
                      </motion.span>
                    </AnimatePresence>
                    {monthlyMinor > 0 && (
                      <span className="text-xs font-medium text-stone-500">
                        {plan.id === "team" ? "/ seat / month" : "/ month"}
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 text-xs font-medium text-stone-500">
                    {monthlyMinor === 0
                      ? "Free forever — no card required"
                      : cycle === "annual"
                        ? `Billed annually at ${formatMoney(annualTotalMinor, currency)}/yr`
                        : "Billed monthly · switch to annual to save 34%"}
                  </p>
                </div>

                <ul className="mt-5 flex-1 space-y-3">
                  {plan.features.map((feat) => (
                    <li key={feat} className="flex items-start gap-2.5 text-xs text-stone-700 sm:text-sm">
                      <span className="mt-0.5 flex h-4 w-4 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
                        <Check className="h-3 w-3 stroke-[2.75]" />
                      </span>
                      <span>{feat}</span>
                    </li>
                  ))}
                </ul>

                <div className="mt-7">
                  {isCurrentPlan ? (
                    <div className="flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-700 ring-1 ring-emerald-200 sm:text-sm">
                      <Check className="h-4 w-4" />
                      Active Plan
                    </div>
                  ) : (
                    <Link
                      href={`/checkout?plan=${effectivePlanId}&cycle=${
                        plan.id === "free" ? "one_time" : cycle
                      }&currency=${currency}`}
                      className={cn(
                        "flex w-full items-center justify-center gap-2 rounded-xl px-5 py-3 text-sm font-semibold transition-colors",
                        plan.highlighted
                          ? "bg-orange-600 text-white shadow-sm hover:bg-orange-700"
                          : "border border-stone-200 bg-stone-50 text-stone-800 hover:border-orange-300 hover:bg-orange-50/60 hover:text-orange-700"
                      )}
                    >
                      {plan.ctaLabel}
                      <ArrowRight className="h-4 w-4" />
                    </Link>
                  )}
                </div>
              </motion.div>
            </ScrollReveal>
          );
        })}
      </section>

      {/* Individual Course Pricing Section */}
      <section className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-orange-600">
              <Tag className="h-3.5 w-3.5" />
              Single-Course Access
            </span>
            <h2 className="mt-1 text-2xl font-bold tracking-tight text-stone-900 sm:text-3xl">
              Or buy any course individually
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Pay once for lifetime syllabus access &amp; instant enrollment — priced by course depth.
            </p>
          </div>

          <div className="flex flex-wrap gap-2">
            {(["beginner", "intermediate", "advanced"] as const).map((lvl) => (
              <span
                key={lvl}
                className="rounded-xl border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-700"
              >
                {formatLevel(lvl)}:{" "}
                <strong className="text-orange-700">
                  {formatMoney(getCoursePriceMinorUnits(lvl, currency), currency)}
                </strong>
              </span>
            ))}
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {featuredCourses.slice(0, 4).map((course) => {
            const priceMinor = getCoursePriceMinorUnits(course.level, currency);
            return (
              <div
                key={course.id}
                className="group flex flex-col overflow-hidden rounded-xl border border-stone-200 bg-[#faf8f5] p-4 transition-all hover:border-orange-300 hover:bg-white hover:shadow-md"
              >
                <span className="w-fit rounded-md bg-orange-50 px-2 py-0.5 text-[10px] font-semibold text-orange-700 ring-1 ring-orange-200/70">
                  {course.category.name}
                </span>
                <h3 className="mt-2.5 line-clamp-2 text-sm font-bold text-stone-900">
                  {course.title}
                </h3>
                <p className="mt-1 text-xs text-stone-500">
                  {formatLevel(course.level)} · {course.durationLabel}
                </p>

                <div className="mt-auto flex items-center justify-between border-t border-stone-200/70 pt-3 mt-4">
                  <span className="text-base font-extrabold text-stone-900">
                    {formatMoney(priceMinor, currency)}
                  </span>
                  {course.isEnrolled ? (
                    <Link
                      href={`/courses/${course.slug}`}
                      className="text-xs font-semibold text-emerald-700 hover:underline"
                    >
                      Enrolled · Open
                    </Link>
                  ) : (
                    <Link
                      href={`/checkout?course=${course.slug}&currency=${currency}`}
                      className="inline-flex items-center gap-1 rounded-lg bg-orange-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-orange-700"
                    >
                      Buy now
                      <ArrowRight className="h-3 w-3" />
                    </Link>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-stone-100 pt-4 text-xs text-stone-500">
          <span className="inline-flex items-center gap-1.5">
            <ShieldCheck className="h-4 w-4 text-emerald-600" />
            All payments sync directly to your BrainReps enrollments and receipts in Postgres.
          </span>
          <Link
            href="/courses"
            className="inline-flex items-center gap-1 font-semibold text-orange-600 hover:text-orange-700"
          >
            Browse all 30 courses
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>
      </section>

      {/* Billing FAQ */}
      <section className="space-y-4">
        <div className="flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-orange-600" />
          <h2 className="text-xl font-bold text-stone-900">Billing &amp; Payment Questions</h2>
        </div>

        <div className="divide-y divide-stone-200 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-sm">
          {BILLING_FAQ.map((item, idx) => {
            const isOpen = openFaq === idx;
            return (
              <div key={item.q} className={isOpen ? "bg-orange-50/30" : "bg-white"}>
                <button
                  type="button"
                  onClick={() => setOpenFaq(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="flex w-full items-center justify-between gap-4 px-5 py-4 text-left transition-colors hover:bg-orange-50/40"
                >
                  <span className="text-sm font-semibold text-stone-900 sm:text-base">
                    {item.q}
                  </span>
                  <motion.span
                    animate={{ rotate: isOpen ? 180 : 0 }}
                    transition={{ type: "spring", stiffness: 320, damping: 24 }}
                    className="inline-flex shrink-0"
                  >
                    <ChevronDown
                      className={cn("h-4 w-4", isOpen ? "text-orange-600" : "text-stone-400")}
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
                      className="overflow-hidden"
                    >
                      <p className="px-5 pb-4 text-xs leading-relaxed text-stone-600 sm:text-sm">
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
