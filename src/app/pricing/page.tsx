import { catalogRepo } from "@/server/repositories/catalog-repo";
import { getServerSessionUser } from "@/server/session-rsc";
import { PricingView } from "@/components/pricing-view";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Pricing — BrainReps",
  description:
    "Flexible single-course access and Pro All-Access plans for BrainReps career upskilling.",
};

export default async function PricingPage() {
  const [user, featured, catalog] = await Promise.all([
    getServerSessionUser(),
    catalogRepo.listFeaturedCourses(),
    catalogRepo.listCourses({ sort: "popular", page: 1, limit: 8 }),
  ]);

  const featuredIds = new Set(featured.map((c) => c.id));
  const combined = [
    ...featured,
    ...catalog.items.filter((c) => !featuredIds.has(c.id)),
  ].slice(0, 4);

  return (
    <PricingView
      activePlan={user?.activePlan}
      featuredCourses={combined}
    />
  );
}
