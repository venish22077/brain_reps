"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  CreditCard,
  Loader2,
  Lock,
  QrCode,
  Receipt,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Tag,
} from "lucide-react";
import { apiClient } from "@/lib/api-client";
import {
  PRICING_PLANS,
  applyPromoDiscount,
  formatMoney,
  getCoursePriceMinorUnits,
  getPlanAmountMinorUnits,
} from "@/lib/pricing";
import type {
  BillingCycle,
  CourseWithMeta,
  CurrencyCode,
  OrderRecord,
  PaymentMethod,
  PlanId,
  User,
} from "@/lib/types";
import { useAuth } from "./auth-provider";
import { cn, formatLevel } from "@/lib/utils";

const studioEase = [0.16, 1, 0.3, 1] as const;

const POPULAR_BANKS = [
  "HDFC Bank",
  "ICICI Bank",
  "State Bank of India",
  "Axis Bank",
  "Kotak Mahindra Bank",
  "Chase / Global Wire",
];

const UPI_HANDLES = [
  { label: "Google Pay", sample: "learner@okicici" },
  { label: "PhonePe", sample: "learner@ybl" },
  { label: "Paytm", sample: "learner@paytm" },
  { label: "BHIM", sample: "learner@upi" },
];

interface CheckoutGatewayProps {
  initialUser: User | null;
  initialPlanId: PlanId;
  initialCycle: BillingCycle;
  initialCurrency: CurrencyCode;
  selectedCourse: CourseWithMeta | null;
  initialOrders: OrderRecord[];
}

function formatCardDigits(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 16);
  return digits.replace(/(\d{4})(?=\d)/g, "$1 ");
}

function formatExpiryInput(raw: string): string {
  const digits = raw.replace(/\D/g, "").slice(0, 4);
  if (digits.length <= 2) return digits;
  return `${digits.slice(0, 2)}/${digits.slice(2)}`;
}

function detectCardBrand(cardNumber: string): string {
  const digits = cardNumber.replace(/\D/g, "");
  if (digits.startsWith("4")) return "VISA";
  if (digits.startsWith("5")) return "MASTERCARD";
  if (digits.startsWith("6")) return "RUPAY";
  if (digits.startsWith("3")) return "AMEX";
  return "CARD";
}

function getPlanLabel(planId?: string): string {
  switch (planId) {
    case "pro_monthly":
      return "BrainReps Pro (Monthly)";
    case "pro_annual":
      return "BrainReps Pro (Annual)";
    case "team":
      return "Teams & Cohorts";
    case "free":
      return "Starter Plan";
    default:
      return "BrainReps Membership";
  }
}

export function CheckoutGateway({
  initialUser,
  initialPlanId,
  initialCycle,
  initialCurrency,
  selectedCourse,
  initialOrders,
}: CheckoutGatewayProps) {
  const { user: authUser, adjustEnrolledCount, refreshSession } = useAuth();
  const user = authUser ?? initialUser;

  const isCourseMode = Boolean(selectedCourse);

  const [planId, setPlanId] = useState<PlanId>(initialPlanId);
  const [cycle, setCycle] = useState<BillingCycle>(
    isCourseMode ? "one_time" : initialPlanId === "free" ? "one_time" : initialCycle
  );
  const [currency, setCurrency] = useState<CurrencyCode>(initialCurrency);
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>("card");

  const [promoInput, setPromoInput] = useState("");
  const [appliedPromo, setAppliedPromo] = useState<string>("");
  const [promoFeedback, setPromoFeedback] = useState<string | null>(null);

  const [cardholderName, setCardholderName] = useState(user?.name ?? "");
  const [cardNumber, setCardNumber] = useState("");
  const [cardExpiry, setCardExpiry] = useState("");
  const [cardCvc, setCardCvc] = useState("");
  const [upiId, setUpiId] = useState("");
  const [bankName, setBankName] = useState(POPULAR_BANKS[0]);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [completedOrder, setCompletedOrder] = useState<OrderRecord | null>(null);
  const [orders, setOrders] = useState<OrderRecord[]>(initialOrders);

  const effectivePlanId: PlanId =
    !isCourseMode && planId === "pro_monthly" && cycle === "annual"
      ? "pro_annual"
      : !isCourseMode && planId === "pro_annual" && cycle === "monthly"
        ? "pro_monthly"
        : planId;

  const isFreeCheckout = !isCourseMode && effectivePlanId === "free";

  const selectedPlanMeta = useMemo(() => {
    const lookup = effectivePlanId === "pro_annual" ? "pro_monthly" : effectivePlanId;
    return PRICING_PLANS.find((p) => p.id === lookup) ?? PRICING_PLANS[1];
  }, [effectivePlanId]);

  const subtotal = useMemo(() => {
    if (selectedCourse) {
      return getCoursePriceMinorUnits(selectedCourse.level, currency);
    }
    return getPlanAmountMinorUnits(effectivePlanId, cycle, currency);
  }, [selectedCourse, effectivePlanId, cycle, currency]);

  const { discount, validCode, promoLabel } = useMemo(
    () => applyPromoDiscount(subtotal, appliedPromo),
    [subtotal, appliedPromo]
  );

  const totalDue = Math.max(0, subtotal - discount);

  const nextRedirectUrl = useMemo(() => {
    if (selectedCourse) {
      return `/checkout?course=${encodeURIComponent(selectedCourse.slug)}&currency=${currency}`;
    }
    return `/checkout?plan=${effectivePlanId}&cycle=${cycle}&currency=${currency}`;
  }, [selectedCourse, effectivePlanId, cycle, currency]);

  function handleApplyPromo(codeRaw?: string) {
    const code = (codeRaw ?? promoInput).trim().toUpperCase();
    setPromoInput(code);
    if (!code) {
      setAppliedPromo("");
      setPromoFeedback(null);
      return;
    }
    const check = applyPromoDiscount(Math.max(subtotal, 1000), code);
    if (!check.validCode) {
      setAppliedPromo("");
      setPromoFeedback("Invalid code. Try BRAIN20 or GRADUATE50.");
      return;
    }
    setAppliedPromo(check.validCode);
    setPromoFeedback(`${check.promoLabel} applied.`);
  }

  function handleFillTestCard() {
    setCardNumber("4242 4242 4242 4242");
    setCardExpiry("12/28");
    setCardCvc("424");
    if (!cardholderName.trim()) {
      setCardholderName(user?.name || "Alex Rivera");
    }
    setErrorMessage(null);
  }

  async function handleCheckoutSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);

    if (!user) {
      setErrorMessage("Please sign in to complete your payment and activate access.");
      return;
    }

    if (!isFreeCheckout) {
      if (paymentMethod === "card") {
        const digits = cardNumber.replace(/\D/g, "");
        if (digits.length < 13 || digits.length > 19) {
          setErrorMessage("Enter a valid 13–19 digit card number (or click Fill Test Card).");
          return;
        }
        if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(cardExpiry.trim())) {
          setErrorMessage("Enter card expiry in MM/YY format.");
          return;
        }
        if (!/^\d{3,4}$/.test(cardCvc.trim())) {
          setErrorMessage("Enter a valid 3 or 4 digit CVC.");
          return;
        }
        if (cardholderName.trim().length < 2) {
          setErrorMessage("Enter the cardholder's name.");
          return;
        }
      } else if (paymentMethod === "upi") {
        if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}$/.test(upiId.trim())) {
          setErrorMessage("Enter a valid UPI ID (for example: learner@okicici).");
          return;
        }
      } else if (paymentMethod === "netbanking") {
        if (!bankName.trim()) {
          setErrorMessage("Select a bank to authorize NetBanking.");
          return;
        }
      }
    }

    setIsSubmitting(true);
    try {
      // Brief gateway authorization pause so status transitions feel natural
      await new Promise((resolve) => setTimeout(resolve, 550));

      const res = await apiClient.api.v1.payments.checkout.$post({
        json: {
          kind: isCourseMode ? "course" : "subscription",
          planId: isCourseMode ? undefined : effectivePlanId,
          courseId: selectedCourse?.id,
          billingCycle: isCourseMode ? "one_time" : effectivePlanId === "free" ? "one_time" : cycle,
          currency,
          promoCode: validCode,
          paymentMethod,
          cardholderName: cardholderName.trim() || undefined,
          cardNumber: cardNumber.trim() || undefined,
          cardExpiry: cardExpiry.trim() || undefined,
          cardCvc: cardCvc.trim() || undefined,
          upiId: upiId.trim() || undefined,
          bankName: bankName.trim() || undefined,
        },
      });

      const payload = await res.json();
      if (!res.ok) {
        const err =
          "error" in payload
            ? typeof payload.error === "string"
              ? payload.error
              : "Please check your payment details and try again."
            : "Payment could not be authorized.";
        setErrorMessage(err);
        return;
      }

      if ("order" in payload) {
        setCompletedOrder(payload.order);
        setOrders((prev) => [payload.order, ...prev]);
        if (payload.enrollmentCreated) {
          adjustEnrolledCount(1);
        }
        await refreshSession();
      }
    } catch {
      setErrorMessage("Network error while contacting payment gateway. Please retry.");
    } finally {
      setIsSubmitting(false);
    }
  }

  if (completedOrder) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 18, scale: 0.98 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.45, ease: studioEase }}
          className="overflow-hidden rounded-3xl border border-emerald-200 bg-white shadow-xl"
        >
          <div className="border-b border-emerald-100 bg-gradient-to-r from-emerald-50 via-white to-orange-50/50 px-6 py-8 text-center sm:px-10">
            <motion.div
              initial={{ scale: 0.6, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 20, delay: 0.08 }}
              className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-600 text-white shadow-md shadow-emerald-600/20"
            >
              <CheckCircle2 className="h-7 w-7" />
            </motion.div>
            <p className="mt-4 text-xs font-bold uppercase tracking-wider text-emerald-700">
              Payment Confirmed
            </p>
            <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-stone-900 sm:text-3xl">
              {completedOrder.kind === "course"
                ? `${completedOrder.courseTitle ?? "Course"} unlocked!`
                : `${getPlanLabel(completedOrder.planId)} is now active`}
            </h1>
            <p className="mt-2 text-sm text-stone-600">
              Your receipt has been saved to your account and access has been provisioned immediately.
            </p>
          </div>

          <div className="space-y-6 p-6 sm:p-8">
            <div className="rounded-2xl border border-stone-200 bg-stone-50/70 p-5">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-200 pb-3">
                <div className="flex items-center gap-2">
                  <Receipt className="h-4 w-4 text-orange-600" />
                  <span className="text-xs font-bold uppercase tracking-wider text-stone-500">
                    Official Receipt
                  </span>
                </div>
                <span className="rounded-md bg-white px-2.5 py-1 font-mono text-xs font-bold text-stone-800 ring-1 ring-stone-200">
                  {completedOrder.receiptNumber}
                </span>
              </div>

              <dl className="mt-4 grid gap-3 text-sm sm:grid-cols-2">
                <div>
                  <dt className="text-xs font-medium text-stone-500">Item</dt>
                  <dd className="font-semibold text-stone-900">
                    {completedOrder.kind === "course"
                      ? completedOrder.courseTitle ?? "Course Purchase"
                      : getPlanLabel(completedOrder.planId)}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-stone-500">Payment Method</dt>
                  <dd className="font-semibold capitalize text-stone-900">
                    {completedOrder.paymentMethod}
                    {completedOrder.paymentLast4 ? ` · ${completedOrder.paymentLast4}` : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-stone-500">Billing Cycle</dt>
                  <dd className="font-semibold capitalize text-stone-900">
                    {completedOrder.billingCycle.replace("_", " ")}
                  </dd>
                </div>
                <div>
                  <dt className="text-xs font-medium text-stone-500">Total Paid</dt>
                  <dd className="text-base font-extrabold text-emerald-700">
                    {formatMoney(completedOrder.totalCents, completedOrder.currency)}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
              {completedOrder.kind === "course" && completedOrder.courseSlug ? (
                <Link
                  href={`/courses/${completedOrder.courseSlug}`}
                  className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-orange-700"
                >
                  Open Course
                  <ArrowRight className="h-4 w-4" />
                </Link>
              ) : (
                <Link
                  href="/courses"
                  className="inline-flex items-center gap-2 rounded-xl bg-orange-600 px-6 py-3 text-sm font-semibold text-white shadow-sm hover:bg-orange-700"
                >
                  Explore All 30 Courses
                  <ArrowRight className="h-4 w-4" />
                </Link>
              )}
              <Link
                href={completedOrder.kind === "course" ? "/my-courses" : "/dashboard"}
                className="inline-flex items-center gap-2 rounded-xl border border-stone-200 bg-white px-5 py-3 text-sm font-semibold text-stone-700 hover:bg-stone-50"
              >
                {completedOrder.kind === "course" ? "Go to My Courses" : "Open Dashboard"}
              </Link>
              <button
                type="button"
                onClick={() => setCompletedOrder(null)}
                className="inline-flex items-center gap-1.5 rounded-xl px-4 py-3 text-xs font-semibold text-stone-500 hover:text-stone-800"
              >
                Back to Checkout
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      {/* Top breadcrumb + trust bar */}
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link
          href={selectedCourse ? `/courses/${selectedCourse.slug}` : "/pricing"}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-stone-500 transition-colors hover:text-orange-600 sm:text-sm"
        >
          <ArrowLeft className="h-4 w-4" />
          {selectedCourse ? `Back to ${selectedCourse.title}` : "Back to Pricing"}
        </Link>

        <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50/80 px-3 py-1 text-xs font-semibold text-emerald-700">
          <Lock className="h-3.5 w-3.5" />
          256-bit Encrypted · BrainReps Sandbox Gateway
        </div>
      </div>

      <div className="grid gap-8 lg:grid-cols-12 lg:items-start">
        {/* Left: Payment Gateway Form */}
        <div className="space-y-6 lg:col-span-7">
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
            <div className="flex flex-wrap items-start justify-between gap-3 border-b border-stone-100 pb-5">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-orange-600">
                  Secure Checkout
                </p>
                <h1 className="mt-1 text-2xl font-extrabold tracking-tight text-stone-900">
                  {selectedCourse ? selectedCourse.title : selectedPlanMeta.name}
                </h1>
                <p className="mt-1 text-xs text-stone-500 sm:text-sm">
                  {selectedCourse
                    ? `${selectedCourse.category.name} · ${formatLevel(selectedCourse.level)} · One-time lifetime unlock`
                    : selectedPlanMeta.tagline}
                </p>
              </div>

              {!isCourseMode && (
                <div className="inline-flex rounded-xl border border-stone-200 bg-stone-50 p-1">
                  {(["monthly", "annual"] as const).map((opt) => (
                    <button
                      key={opt}
                      type="button"
                      disabled={planId === "free"}
                      onClick={() => setCycle(opt)}
                      className={cn(
                        "rounded-lg px-3 py-1 text-xs font-semibold capitalize transition-colors disabled:opacity-50",
                        cycle === opt
                          ? "bg-white text-stone-900 shadow-xs"
                          : "text-stone-500 hover:text-stone-800"
                      )}
                    >
                      {opt}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {!isCourseMode && (
              <div className="mt-4 flex flex-wrap items-center gap-2">
                <span className="text-xs font-semibold text-stone-500">Switch plan:</span>
                {PRICING_PLANS.map((p) => {
                  const isActive =
                    (p.id === "pro_monthly" &&
                      (effectivePlanId === "pro_monthly" || effectivePlanId === "pro_annual")) ||
                    p.id === effectivePlanId;
                  return (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => {
                        setPlanId(p.id);
                        if (p.id === "free") {
                          setCycle("one_time");
                        } else if (cycle === "one_time") {
                          setCycle("annual");
                        }
                      }}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-semibold transition-colors",
                        isActive
                          ? "border-orange-300 bg-orange-50 text-orange-700"
                          : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                      )}
                    >
                      {p.name}
                    </button>
                  );
                })}
              </div>
            )}

            {!user && (
              <div className="mt-5 flex flex-col items-start justify-between gap-3 rounded-xl border border-amber-200 bg-amber-50/70 p-4 sm:flex-row sm:items-center">
                <div className="text-xs text-amber-900 sm:text-sm">
                  <p className="font-bold">Sign in to attach this order to your account</p>
                  <p className="mt-0.5 text-amber-800">
                    Your receipt and instant enrollment will sync to your BrainReps profile.
                  </p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  <Link
                    href={`/login?next=${encodeURIComponent(nextRedirectUrl)}`}
                    className="rounded-lg bg-orange-600 px-3.5 py-2 text-xs font-semibold text-white hover:bg-orange-700"
                  >
                    Sign In
                  </Link>
                  <Link
                    href={`/register?next=${encodeURIComponent(nextRedirectUrl)}`}
                    className="rounded-lg border border-amber-300 bg-white px-3.5 py-2 text-xs font-semibold text-amber-900 hover:bg-amber-50"
                  >
                    Create Account
                  </Link>
                </div>
              </div>
            )}

            <form onSubmit={handleCheckoutSubmit} className="mt-6 space-y-6">
              {isFreeCheckout ? (
                <div className="rounded-2xl border border-emerald-200 bg-emerald-50/60 p-5">
                  <div className="flex items-start gap-3">
                    <Sparkles className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
                    <div>
                      <h2 className="text-sm font-bold text-stone-900">
                        Starter Plan requires no payment details
                      </h2>
                      <p className="mt-1 text-xs leading-relaxed text-stone-600 sm:text-sm">
                        Activate Starter for free to browse full syllabi and enroll in your first
                        course immediately. You can upgrade to Pro anytime.
                      </p>
                    </div>
                  </div>
                </div>
              ) : (
                <>
                  {/* Method Selector */}
                  <div>
                    <label className="text-xs font-bold uppercase tracking-wider text-stone-500">
                      Select Payment Method
                    </label>
                    <div className="mt-2.5 grid grid-cols-3 gap-2.5">
                      {[
                        { id: "card" as const, label: "Card", icon: CreditCard },
                        { id: "upi" as const, label: "UPI", icon: Smartphone },
                        { id: "netbanking" as const, label: "NetBanking", icon: Building2 },
                      ].map((tab) => {
                        const Icon = tab.icon;
                        const active = paymentMethod === tab.id;
                        return (
                          <button
                            key={tab.id}
                            type="button"
                            onClick={() => {
                              setPaymentMethod(tab.id);
                              if (tab.id === "upi" && currency === "USD") {
                                setCurrency("INR");
                              }
                              setErrorMessage(null);
                            }}
                            className={cn(
                              "relative flex items-center justify-center gap-2 rounded-xl border px-3 py-2.5 text-xs font-semibold transition-colors sm:text-sm",
                              active
                                ? "border-orange-500 bg-orange-50/60 text-orange-700"
                                : "border-stone-200 bg-white text-stone-600 hover:bg-stone-50"
                            )}
                          >
                            <Icon className="h-4 w-4" />
                            <span>{tab.label}</span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Method Panels */}
                  <AnimatePresence mode="wait">
                    {paymentMethod === "card" && (
                      <motion.div
                        key="card"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2, ease: studioEase }}
                        className="space-y-4"
                      >
                        {/* Live Interactive Card Preview */}
                        <div className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-stone-900 via-stone-800 to-orange-950 p-5 text-white shadow-md">
                          <div className="flex items-center justify-between">
                            <span className="text-[11px] font-bold uppercase tracking-widest text-orange-300">
                              BrainReps Pay
                            </span>
                            <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-[11px] font-bold tracking-wider">
                              {detectCardBrand(cardNumber)}
                            </span>
                          </div>
                          <p className="mt-5 font-mono text-lg tracking-widest text-white/95 sm:text-xl">
                            {cardNumber || "•••• •••• •••• ••••"}
                          </p>
                          <div className="mt-5 flex items-end justify-between text-xs">
                            <div>
                              <p className="text-[10px] uppercase tracking-wider text-stone-400">
                                Cardholder
                              </p>
                              <p className="mt-0.5 font-semibold uppercase tracking-wide">
                                {cardholderName || "YOUR NAME"}
                              </p>
                            </div>
                            <div className="text-right">
                              <p className="text-[10px] uppercase tracking-wider text-stone-400">
                                Expires
                              </p>
                              <p className="mt-0.5 font-mono font-semibold">
                                {cardExpiry || "MM/YY"}
                              </p>
                            </div>
                          </div>
                        </div>

                        <div className="flex items-center justify-between">
                          <span className="text-xs font-medium text-stone-500">
                            Visa, Mastercard, Amex &amp; RuPay supported
                          </span>
                          <button
                            type="button"
                            onClick={handleFillTestCard}
                            className="inline-flex items-center gap-1 rounded-full bg-orange-50 px-3 py-1 text-xs font-semibold text-orange-700 ring-1 ring-orange-200 hover:bg-orange-100"
                          >
                            <Sparkles className="h-3 w-3" />
                            Fill Test Card
                          </button>
                        </div>

                        <div className="grid gap-4 sm:grid-cols-2">
                          <div className="sm:col-span-2">
                            <label className="block text-xs font-semibold text-stone-700">
                              Cardholder Name
                            </label>
                            <input
                              type="text"
                              value={cardholderName}
                              onChange={(e) => setCardholderName(e.target.value)}
                              placeholder="Alex Rivera"
                              className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 text-sm text-stone-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                            />
                          </div>

                          <div className="sm:col-span-2">
                            <label className="block text-xs font-semibold text-stone-700">
                              Card Number
                            </label>
                            <input
                              type="text"
                              inputMode="numeric"
                              value={cardNumber}
                              onChange={(e) => setCardNumber(formatCardDigits(e.target.value))}
                              placeholder="4242 4242 4242 4242"
                              className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 font-mono text-sm text-stone-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-stone-700">
                              Expiry (MM/YY)
                            </label>
                            <input
                              type="text"
                              inputMode="numeric"
                              value={cardExpiry}
                              onChange={(e) => setCardExpiry(formatExpiryInput(e.target.value))}
                              placeholder="12/28"
                              className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 font-mono text-sm text-stone-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                            />
                          </div>

                          <div>
                            <label className="block text-xs font-semibold text-stone-700">
                              CVC
                            </label>
                            <input
                              type="password"
                              inputMode="numeric"
                              maxLength={4}
                              value={cardCvc}
                              onChange={(e) => setCardCvc(e.target.value.replace(/\D/g, "").slice(0, 4))}
                              placeholder="424"
                              className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 font-mono text-sm text-stone-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                            />
                          </div>
                        </div>
                      </motion.div>
                    )}

                    {paymentMethod === "upi" && (
                      <motion.div
                        key="upi"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2, ease: studioEase }}
                        className="space-y-4"
                      >
                        <div className="flex flex-col gap-4 rounded-2xl border border-stone-200 bg-stone-50/70 p-4 sm:flex-row sm:items-center">
                          <div className="flex h-24 w-24 shrink-0 flex-col items-center justify-center rounded-xl border border-stone-200 bg-white text-stone-700">
                            <QrCode className="h-12 w-12 text-stone-800" />
                            <span className="mt-1 text-[10px] font-bold uppercase tracking-wider text-orange-600">
                              Scan UPI
                            </span>
                          </div>
                          <div className="space-y-2">
                            <p className="text-xs font-bold text-stone-900 sm:text-sm">
                              Instant UPI Collect or QR
                            </p>
                            <p className="text-xs text-stone-600">
                              Pick a sample UPI handle below or enter your own VPA (e.g.{" "}
                              <code className="rounded bg-white px-1 py-0.5 font-mono text-orange-700">
                                learner@okicici
                              </code>
                              ).
                            </p>
                            <div className="flex flex-wrap gap-1.5">
                              {UPI_HANDLES.map((app) => (
                                <button
                                  key={app.label}
                                  type="button"
                                  onClick={() => setUpiId(app.sample)}
                                  className="rounded-full border border-stone-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-stone-700 hover:border-orange-300 hover:text-orange-700"
                                >
                                  {app.label}
                                </button>
                              ))}
                            </div>
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-stone-700">
                            UPI ID / VPA
                          </label>
                          <input
                            type="text"
                            value={upiId}
                            onChange={(e) => setUpiId(e.target.value)}
                            placeholder="learner@okicici"
                            className="mt-1.5 w-full rounded-xl border border-stone-200 bg-white px-3.5 py-2.5 font-mono text-sm text-stone-900 outline-none focus:border-orange-500 focus:ring-2 focus:ring-orange-100"
                          />
                        </div>
                      </motion.div>
                    )}

                    {paymentMethod === "netbanking" && (
                      <motion.div
                        key="netbanking"
                        initial={{ opacity: 0, y: 8 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -6 }}
                        transition={{ duration: 0.2, ease: studioEase }}
                        className="space-y-3"
                      >
                        <label className="block text-xs font-semibold text-stone-700">
                          Choose Your Bank
                        </label>
                        <div className="grid gap-2.5 sm:grid-cols-2">
                          {POPULAR_BANKS.map((bank) => (
                            <button
                              key={bank}
                              type="button"
                              onClick={() => setBankName(bank)}
                              className={cn(
                                "flex items-center justify-between rounded-xl border px-3.5 py-3 text-left text-xs font-semibold transition-colors sm:text-sm",
                                bankName === bank
                                  ? "border-orange-500 bg-orange-50/70 text-orange-800"
                                  : "border-stone-200 bg-white text-stone-700 hover:bg-stone-50"
                              )}
                            >
                              <span>{bank}</span>
                              {bankName === bank && <Check className="h-4 w-4 text-orange-600" />}
                            </button>
                          ))}
                        </div>
                      </motion.div>
                    )}
                  </AnimatePresence>
                </>
              )}

              {errorMessage && (
                <div className="flex items-start gap-2.5 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-xs font-medium text-red-700 sm:text-sm">
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
                  <span>{errorMessage}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex w-full items-center justify-center gap-2 rounded-xl bg-orange-600 px-6 py-3.5 text-sm font-bold text-white shadow-sm transition-colors hover:bg-orange-700 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmitting ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    Authorizing Payment...
                  </>
                ) : isFreeCheckout ? (
                  <>
                    Activate Starter Plan Free
                    <ArrowRight className="h-4 w-4" />
                  </>
                ) : (
                  <>
                    <Lock className="h-4 w-4" />
                    Pay {formatMoney(totalDue, currency)} &amp; Unlock Now
                  </>
                )}
              </button>
            </form>
          </div>
        </div>

        {/* Right: Order Summary + Promo Code + Billing History */}
        <div className="space-y-6 lg:col-span-5 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
            <div className="flex items-center justify-between gap-2 border-b border-stone-100 pb-4">
              <h2 className="text-base font-bold text-stone-900">Order Summary</h2>
              <div className="inline-flex rounded-lg border border-stone-200 bg-stone-50 p-0.5">
                {(["USD", "INR"] as const).map((code) => (
                  <button
                    key={code}
                    type="button"
                    onClick={() => setCurrency(code)}
                    className={cn(
                      "rounded-md px-2.5 py-1 text-[11px] font-bold transition-colors",
                      currency === code
                        ? "bg-white text-stone-900 shadow-xs"
                        : "text-stone-500 hover:text-stone-800"
                    )}
                  >
                    {code === "USD" ? "$ USD" : "₹ INR"}
                  </button>
                ))}
              </div>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <p className="font-semibold text-stone-900">
                    {selectedCourse ? selectedCourse.title : selectedPlanMeta.name}
                  </p>
                  <p className="text-xs text-stone-500">
                    {selectedCourse
                      ? "Single-course lifetime access"
                      : cycle === "annual" && effectivePlanId !== "free"
                        ? "Billed annually (save 34%)"
                        : effectivePlanId === "free"
                          ? "Starter tier"
                          : "Monthly subscription"}
                  </p>
                </div>
                <span className="font-semibold text-stone-900">
                  {formatMoney(subtotal, currency)}
                </span>
              </div>

              {/* Promo Code Box */}
              {!isFreeCheckout && (
                <div className="rounded-xl border border-stone-200 bg-stone-50/70 p-3">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-stone-700">
                    <Tag className="h-3.5 w-3.5 text-orange-600" />
                    Promo Code
                  </label>
                  <div className="mt-2 flex gap-2">
                    <input
                      type="text"
                      value={promoInput}
                      onChange={(e) => setPromoInput(e.target.value.toUpperCase())}
                      placeholder="BRAIN20"
                      className="min-w-0 flex-1 rounded-lg border border-stone-200 bg-white px-3 py-1.5 font-mono text-xs font-semibold uppercase text-stone-900 outline-none focus:border-orange-500"
                    />
                    <button
                      type="button"
                      onClick={() => handleApplyPromo()}
                      className="rounded-lg bg-stone-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-stone-800"
                    >
                      Apply
                    </button>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {["BRAIN20", "GRADUATE50"].map((code) => (
                      <button
                        key={code}
                        type="button"
                        onClick={() => handleApplyPromo(code)}
                        className={cn(
                          "rounded-full border px-2.5 py-0.5 font-mono text-[11px] font-semibold transition-colors",
                          validCode === code
                            ? "border-emerald-300 bg-emerald-50 text-emerald-700"
                            : "border-stone-200 bg-white text-stone-600 hover:border-orange-300 hover:text-orange-700"
                        )}
                      >
                        {code}
                      </button>
                    ))}
                  </div>
                  {promoFeedback && (
                    <p
                      className={cn(
                        "mt-1.5 text-[11px] font-medium",
                        validCode ? "text-emerald-700" : "text-red-600"
                      )}
                    >
                      {promoFeedback}
                    </p>
                  )}
                </div>
              )}

              {discount > 0 && (
                <div className="flex items-center justify-between text-emerald-700">
                  <span className="text-xs font-semibold">
                    Promo ({validCode} · {promoLabel})
                  </span>
                  <span className="font-semibold">-{formatMoney(discount, currency)}</span>
                </div>
              )}

              <div className="border-t border-stone-200 pt-3">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-bold text-stone-900">Total Due Today</span>
                  <span className="text-xl font-extrabold text-stone-900">
                    {formatMoney(totalDue, currency)}
                  </span>
                </div>
              </div>
            </div>

            <div className="mt-5 space-y-2 border-t border-stone-100 pt-4 text-xs text-stone-600">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-4 w-4 shrink-0 text-emerald-600" />
                <span>Instant course &amp; analytics unlock upon payment</span>
              </div>
              <div className="flex items-center gap-2">
                <Receipt className="h-4 w-4 shrink-0 text-orange-600" />
                <span>Order &amp; official receipt saved to PostgreSQL</span>
              </div>
            </div>
          </div>

          {user && orders.length > 0 && (
            <div className="rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
              <h3 className="text-sm font-bold text-stone-900">Recent Billing History</h3>
              <div className="mt-3 space-y-2.5">
                {orders.slice(0, 4).map((ord) => (
                  <div
                    key={ord.id}
                    className="flex items-center justify-between gap-3 rounded-xl border border-stone-100 bg-stone-50/70 px-3.5 py-2.5 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-stone-900">
                        {ord.kind === "course"
                          ? ord.courseTitle ?? "Course Access"
                          : getPlanLabel(ord.planId)}
                      </p>
                      <p className="mt-0.5 font-mono text-[11px] text-stone-500">
                        {ord.receiptNumber} · {ord.paymentMethod.toUpperCase()}
                      </p>
                    </div>
                    <span className="shrink-0 font-bold text-stone-900">
                      {formatMoney(ord.totalCents, ord.currency)}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
