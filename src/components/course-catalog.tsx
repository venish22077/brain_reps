"use client";

import { useEffect, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ChevronLeft, ChevronRight, Loader2, Search, SlidersHorizontal, X } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import type { Category, CourseLevel, PaginatedCoursesResponse } from "@/lib/types";
import { CourseCard } from "./course-card";
import { AnimatedSelect } from "./animated-select";
import { HeroStaggerItem, MagneticWrap } from "./motion-primitives";
import { cn } from "@/lib/utils";

const studioEase = [0.16, 1, 0.3, 1] as const;

interface CourseCatalogProps {
  categories: Category[];
  initialData: PaginatedCoursesResponse;
  initialQuery: {
    q: string;
    category: string;
    level: CourseLevel | "";
    sort: "popular" | "newest" | "title";
    page: number;
  };
}

const levelOptions: { value: CourseLevel | ""; label: string }[] = [
  { value: "", label: "All levels" },
  { value: "beginner", label: "Beginner" },
  { value: "intermediate", label: "Intermediate" },
  { value: "advanced", label: "Advanced" },
];

export function CourseCatalog({ categories, initialData, initialQuery }: CourseCatalogProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const [data, setData] = useState<PaginatedCoursesResponse>(initialData);
  const [searchInput, setSearchInput] = useState(initialQuery.q);
  const [q, setQ] = useState(initialQuery.q);
  const [category, setCategory] = useState(initialQuery.category);
  const [level, setLevel] = useState<CourseLevel | "">(initialQuery.level);
  const [sort, setSort] = useState<"popular" | "newest" | "title">(initialQuery.sort);
  const [page, setPage] = useState(initialQuery.page);
  const [isLoading, setIsLoading] = useState(false);
  const [hasMounted, setHasMounted] = useState(false);

  // Sync URL query params into state when user navigates from navbar/category links
  useEffect(() => {
    const paramQ = searchParams.get("q") ?? "";
    const paramCategory = searchParams.get("category") ?? "";
    const paramLevel = (searchParams.get("level") ?? "") as CourseLevel | "";
    const paramSort = (searchParams.get("sort") ?? "popular") as "popular" | "newest" | "title";
    const paramPage = Math.max(1, Number(searchParams.get("page") ?? "1") || 1);

    setSearchInput(paramQ);
    setQ(paramQ);
    setCategory(paramCategory);
    setLevel(paramLevel);
    setSort(paramSort);
    setPage(paramPage);
  }, [searchParams]);

  // Debounce search typing
  useEffect(() => {
    const timer = setTimeout(() => {
      if (searchInput !== q) {
        setQ(searchInput);
        setPage(1);
      }
    }, 280);
    return () => clearTimeout(timer);
  }, [searchInput, q]);

  // Fetch filtered courses from Hono API via RPC
  useEffect(() => {
    if (!hasMounted) {
      setHasMounted(true);
      return;
    }

    const params = new URLSearchParams();
    if (q.trim()) params.set("q", q.trim());
    if (category) params.set("category", category);
    if (level) params.set("level", level);
    if (sort !== "popular") params.set("sort", sort);
    if (page > 1) params.set("page", String(page));

    const queryString = params.toString();
    router.replace(queryString ? `/courses?${queryString}` : "/courses", { scroll: false });

    let cancelled = false;
    const load = async () => {
      setIsLoading(true);
      try {
        const res = await apiClient.api.v1.courses.$get({
          query: {
            q: q.trim() || undefined,
            category: category || undefined,
            level: level || undefined,
            sort,
            page: String(page),
            limit: "8",
          },
        });
        if (!cancelled && res.ok) {
          const json = await res.json();
          setData(json);
        }
      } catch (err) {
        console.error("Failed to fetch courses", err);
      } finally {
        if (!cancelled) setIsLoading(false);
      }
    };

    void load();
    return () => {
      cancelled = true;
    };
  }, [q, category, level, sort, page]);

  const hasFilters = Boolean(q.trim() || category || level || sort !== "popular");

  const clearFilters = () => {
    setSearchInput("");
    setQ("");
    setCategory("");
    setLevel("");
    setSort("popular");
    setPage(1);
  };

  return (
    <div className="space-y-6">
      {/* Search + Sort Bar */}
      <HeroStaggerItem delay={0.24} className="relative z-20">
        <div className="rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" />
            <input
              type="search"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              placeholder="Search by title, career track, or instructor..."
              className="w-full rounded-xl border border-stone-200 bg-stone-50 py-2.5 pl-10 pr-9 text-sm text-stone-900 placeholder:text-stone-400 transition-colors focus:border-orange-500 focus:bg-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
            />
            {isLoading || searchInput !== q ? (
              <Loader2 className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 animate-spin text-orange-600" />
            ) : searchInput ? (
              <button
                type="button"
                onClick={() => {
                  setSearchInput("");
                  setQ("");
                  setPage(1);
                }}
                aria-label="Clear search"
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded-md p-1 text-stone-400 hover:bg-stone-200/70 hover:text-stone-700"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            ) : null}
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <AnimatedSelect<CourseLevel | "">
              value={level}
              options={levelOptions}
              onChange={(nextLevel) => {
                setLevel(nextLevel);
                setPage(1);
              }}
              ariaLabel="Filter by level"
            />

            <AnimatedSelect<"popular" | "newest" | "title">
              value={sort}
              options={[
                { value: "popular", label: "Most Popular" },
                { value: "newest", label: "Newest" },
                { value: "title", label: "Alphabetical (A–Z)" },
              ]}
              onChange={(nextSort) => {
                setSort(nextSort);
                setPage(1);
              }}
              ariaLabel="Sort courses"
            />
          </div>
        </div>

        {/* Category Chips */}
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <span className="mr-1 inline-flex items-center gap-1 text-xs font-medium text-stone-500">
            <SlidersHorizontal className="h-3.5 w-3.5" />
            Track:
          </span>
          <button
            type="button"
            onClick={() => {
              setCategory("");
              setPage(1);
            }}
            className={cn(
              "relative rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
              category === ""
                ? "text-white"
                : "bg-stone-100 text-stone-600 hover:bg-stone-200 hover:text-stone-900"
            )}
          >
            {category === "" && (
              <motion.span
                layoutId="catalog-active-track"
                transition={{ type: "spring", stiffness: 420, damping: 32 }}
                className="absolute inset-0 rounded-full bg-orange-600 shadow-sm"
              />
            )}
            <span className="relative z-10">All Courses</span>
          </button>
          {categories.map((cat) => (
            <button
              key={cat.id}
              type="button"
              onClick={() => {
                setCategory(cat.slug);
                setPage(1);
              }}
              className={cn(
                "relative rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors",
                category === cat.slug
                  ? "text-white"
                  : "bg-stone-100 text-stone-600 hover:bg-stone-200 hover:text-stone-900"
              )}
            >
              {category === cat.slug && (
                <motion.span
                  layoutId="catalog-active-track"
                  transition={{ type: "spring", stiffness: 420, damping: 32 }}
                  className="absolute inset-0 rounded-full bg-orange-600 shadow-sm"
                />
              )}
              <span className="relative z-10">{cat.name}</span>
            </button>
          ))}
        </div>
        </div>
      </HeroStaggerItem>

      {/* Results Header */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
        <p className="font-medium text-stone-600">
          Showing <span className="font-semibold text-stone-900">{data.items.length}</span> of{" "}
          <span className="font-semibold text-stone-900">{data.total}</span> courses
        </p>
        <div className="flex items-center gap-3">
          {isLoading && (
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-orange-600">
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
              Updating...
            </span>
          )}
          {hasFilters && (
            <button
              type="button"
              onClick={clearFilters}
              className="text-xs font-semibold text-orange-600 hover:text-orange-700 hover:underline"
            >
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Grid */}
      {data.items.length === 0 ? (
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.36, ease: studioEase }}
          className="rounded-2xl border border-dashed border-stone-300 bg-white px-6 py-16 text-center"
        >
          <p className="text-base font-semibold text-stone-900">No matching courses found</p>
          <p className="mt-1.5 text-sm text-stone-500">
            Try clearing your search term or switching to another category or level.
          </p>
          <div className="mt-5 inline-flex">
            <MagneticWrap>
              <button
                type="button"
                onClick={clearFilters}
                className="inline-flex items-center rounded-xl bg-orange-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-orange-700"
              >
                View all courses
              </button>
            </MagneticWrap>
          </div>
        </motion.div>
      ) : (
        <AnimatePresence mode="wait">
          <motion.div
            key={`${q}|${category}|${level}|${sort}|${data.page}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: isLoading ? 0.65 : 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.28, ease: studioEase }}
            className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4"
          >
            {data.items.map((course, idx) => (
              <motion.div
                key={course.id}
                initial={{ opacity: 0, y: 18 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ duration: 0.42, delay: idx * 0.045, ease: studioEase }}
              >
                <CourseCard course={course} />
              </motion.div>
            ))}
          </motion.div>
        </AnimatePresence>
      )}

      {/* Pagination */}
      {data.totalPages > 1 && (
        <div className="flex items-center justify-center gap-2 pt-2">
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            disabled={data.page <= 1 || isLoading}
            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            <ChevronLeft className="h-4 w-4" />
            Previous
          </motion.button>
          <span className="px-3 text-sm font-medium text-stone-600">
            Page {data.page} of {data.totalPages}
          </span>
          <motion.button
            type="button"
            whileTap={{ scale: 0.96 }}
            disabled={data.page >= data.totalPages || isLoading}
            onClick={() => setPage((prev) => Math.min(data.totalPages, prev + 1))}
            className="inline-flex items-center gap-1 rounded-xl border border-stone-200 bg-white px-3.5 py-2 text-sm font-medium text-stone-700 transition-colors hover:bg-stone-50 disabled:cursor-not-allowed disabled:opacity-50"
          >
            Next
            <ChevronRight className="h-4 w-4" />
          </motion.button>
        </div>
      )}
    </div>
  );
}
