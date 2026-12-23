import type { BillingCycle, CourseLevel, CurrencyCode, PlanId } from "./types";

export interface PricingPlan {
  id: PlanId;
  name: string;
  tagline: string;
  badge?: string;
  highlighted?: boolean;
  monthlyUsdCents: number;
  annualMonthlyUsdCents: number;
  monthlyInrPaise: number;
  annualMonthlyInrPaise: number;
  ctaLabel: string;
  features: string[];
}

export const PRICING_PLANS: PricingPlan[] = [
  {
    id: "free",
    name: "Starter",
    tagline: "Explore career tracks and preview full weekly syllabi before committing.",
    monthlyUsdCents: 0,
    annualMonthlyUsdCents: 0,
    monthlyInrPaise: 0,
    annualMonthlyInrPaise: 0,
    ctaLabel: "Start Free",
    features: [
      "Full syllabus & outcomes access for all 30 courses",
      "1 free starter course enrollment",
      "Search & career track explorer",
      "Personal dashboard pace preview",
    ],
  },
  {
    id: "pro_monthly",
    name: "BrainReps Pro",
    tagline: "Unlimited access to every career track, capstone, and live analytics.",
    badge: "Most Popular",
    highlighted: true,
    monthlyUsdCents: 2900, // $29/mo
    annualMonthlyUsdCents: 1900, // $19/mo billed $228/yr
    monthlyInrPaise: 249900, // ₹2,499/mo
    annualMonthlyInrPaise: 159900, // ₹1,599/mo billed ₹19,188/yr
    ctaLabel: "Upgrade to Pro",
    features: [
      "Unlimited enrollments across all 30 courses & 5 tracks",
      "Full interactive analytics, heatmap & streak tracking",
      "Verified track completion certificates",
      "Priority portfolio & architecture reviews",
      "Cancel or switch plans anytime",
    ],
  },
  {
    id: "team",
    name: "Teams & Cohorts",
    tagline: "Built for university cohorts, bootcamps, and engineering teams upskilling together.",
    monthlyUsdCents: 4900, // $49/seat/mo
    annualMonthlyUsdCents: 3900, // $39/seat/mo
    monthlyInrPaise: 399900, // ₹3,999/mo
    annualMonthlyInrPaise: 319900, // ₹3,199/mo
    ctaLabel: "Choose Teams",
    features: [
      "Everything in BrainReps Pro included",
      "Shared cohort roadmap & skill benchmarks",
      "Centralized billing & consolidated invoices",
      "Dedicated track onboarding session",
    ],
  },
];

export const PROMO_CODES: Record<string, { percentOff: number; label: string }> = {
  BRAIN20: { percentOff: 20, label: "20% Launch Offer" },
  GRADUATE50: { percentOff: 50, label: "50% Graduate Scholarship" },
};

export function getCoursePriceMinorUnits(
  level: CourseLevel,
  currency: CurrencyCode
): number {
  if (currency === "INR") {
    switch (level) {
      case "beginner":
        return 399900; // ₹3,999
      case "intermediate":
        return 549900; // ₹5,499
      case "advanced":
        return 699900; // ₹6,999
    }
  }
  switch (level) {
    case "beginner":
      return 4900; // $49
    case "intermediate":
      return 6900; // $69
    case "advanced":
      return 8900; // $89
  }
}

export function getPlanAmountMinorUnits(
  planId: PlanId,
  cycle: BillingCycle,
  currency: CurrencyCode
): number {
  if (planId === "free") return 0;

  const lookupId: PlanId = planId === "pro_annual" ? "pro_monthly" : planId;
  const plan = PRICING_PLANS.find((p) => p.id === lookupId);
  if (!plan) return 0;

  const isAnnual = planId === "pro_annual" || cycle === "annual";
  if (currency === "INR") {
    return isAnnual ? plan.annualMonthlyInrPaise * 12 : plan.monthlyInrPaise;
  }
  return isAnnual ? plan.annualMonthlyUsdCents * 12 : plan.monthlyUsdCents;
}

export function formatMoney(minorUnits: number, currency: CurrencyCode): string {
  const major = minorUnits / 100;
  return new Intl.NumberFormat(currency === "INR" ? "en-IN" : "en-US", {
    style: "currency",
    currency,
    maximumFractionDigits: major % 1 === 0 ? 0 : 2,
  }).format(major);
}

export function applyPromoDiscount(
  subtotal: number,
  promoCode?: string
): { discount: number; validCode?: string; promoLabel?: string } {
  if (!promoCode) return { discount: 0 };
  const normalized = promoCode.trim().toUpperCase();
  const match = PROMO_CODES[normalized];
  if (!match || subtotal <= 0) return { discount: 0 };
  const discount = Math.round((subtotal * match.percentOff) / 100);
  return { discount, validCode: normalized, promoLabel: match.label };
}
