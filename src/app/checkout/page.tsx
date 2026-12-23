import { catalogRepo } from "@/server/repositories/catalog-repo";
import { getServerSessionUser } from "@/server/session-rsc";
import { CheckoutGateway } from "@/components/checkout-gateway";
import type { BillingCycle, CurrencyCode, PlanId } from "@/lib/types";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Checkout — BrainReps",
  description:
    "Complete your BrainReps course purchase or Pro All-Access upgrade securely.",
};

interface CheckoutPageProps {
  searchParams: Promise<{
    plan?: string;
    cycle?: string;
    course?: string;
    currency?: string;
  }>;
}

const VALID_PLANS = new Set<PlanId>(["free", "pro_monthly", "pro_annual", "team"]);
const VALID_CYCLES = new Set<BillingCycle>(["monthly", "annual", "one_time"]);

export default async function CheckoutPage({ searchParams }: CheckoutPageProps) {
  const params = await searchParams;
  const user = await getServerSessionUser();

  const initialPlanId: PlanId = VALID_PLANS.has(params.plan as PlanId)
    ? (params.plan as PlanId)
    : "pro_annual";
  const initialCycle: BillingCycle = VALID_CYCLES.has(params.cycle as BillingCycle)
    ? (params.cycle as BillingCycle)
    : initialPlanId === "free"
      ? "one_time"
      : initialPlanId === "pro_monthly"
        ? "monthly"
        : "annual";
  const initialCurrency: CurrencyCode = params.currency === "INR" ? "INR" : "USD";

  const [selectedCourse, initialOrders] = await Promise.all([
    params.course
      ? catalogRepo.getCourseBySlug(params.course, user?.id)
      : Promise.resolve(null),
    user ? catalogRepo.listOrdersForUser(user.id) : Promise.resolve([]),
  ]);

  return (
    <CheckoutGateway
      initialUser={user}
      initialPlanId={initialPlanId}
      initialCycle={initialCycle}
      initialCurrency={initialCurrency}
      selectedCourse={selectedCourse}
      initialOrders={initialOrders}
    />
  );
}
