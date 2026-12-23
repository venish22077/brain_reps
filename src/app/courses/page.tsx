import { Suspense } from "react";
import { catalogRepo } from "@/server/repositories/catalog-repo";
import { getServerSessionUser } from "@/server/session-rsc";
import { CourseCatalog } from "@/components/course-catalog";
import { HeroStaggerItem, MaskedHeadline } from "@/components/motion-primitives";
import type { CourseLevel } from "@/lib/types";

export const dynamic = "force-dynamic";

interface CoursesPageProps {
  searchParams: Promise<{
    q?: string;
    category?: string;
    level?: string;
    sort?: string;
    page?: string;
  }>;
}

export default async function CoursesPage({ searchParams }: CoursesPageProps) {
  const params = await searchParams;
  const [user, categories] = await Promise.all([
    getServerSessionUser(),
    catalogRepo.listCategories(),
  ]);

  const q = params.q?.trim() ?? "";
  const category = params.category?.trim() ?? "";
  const level =
    params.level === "beginner" || params.level === "intermediate" || params.level === "advanced"
      ? (params.level as CourseLevel)
      : "";
  const sort =
    params.sort === "newest" || params.sort === "title" || params.sort === "popular"
      ? params.sort
      : "popular";
  const page = Math.max(1, Number(params.page ?? "1") || 1);

  const initialData = await catalogRepo.listCourses(
    {
      q: q || undefined,
      category: category || undefined,
      level: level || undefined,
      sort,
      page,
      limit: 8,
    },
    user?.id
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:px-6 lg:px-8">
      <div className="mb-5">
        <MaskedHeadline
          text="Explore Courses"
          className="text-3xl font-extrabold tracking-tight text-stone-900 sm:text-4xl"
          delay={0.04}
        />
        <HeroStaggerItem delay={0.18}>
          <p className="mt-2 max-w-2xl text-sm text-stone-600 sm:text-base">
            Search by title or instructor, and filter by career track or experience
            level.
          </p>
        </HeroStaggerItem>
      </div>

      <Suspense
        fallback={
          <div className="h-64 animate-pulse rounded-2xl border border-stone-200 bg-white" />
        }
      >
        <CourseCatalog
          categories={categories}
          initialData={initialData}
          initialQuery={{ q, category, level, sort, page }}
        />
      </Suspense>
    </div>
  );
}
