"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion } from "motion/react";
import { ArrowRight, Clock, Loader2, Search, X } from "lucide-react";
import { apiClient } from "@/lib/api-client";
import type { CourseWithMeta } from "@/lib/types";
import { useDebouncedValue } from "@/lib/use-debounced-value";
import { cn } from "@/lib/utils";

interface DebouncedSearchBarProps {
  className?: string;
  onNavigate?: () => void;
  /** Keep the expanded search bar within its parent width (e.g. inside mobile drawer) */
  expandInline?: boolean;
  /** Notify parent container when the search bar expands or collapses */
  onExpandedChange?: (expanded: boolean) => void;
}

const DEBOUNCE_MS = 300;
const HISTORY_STORAGE_KEY = "brainreps:search-history";
const MAX_HISTORY_ITEMS = 8;

function readSearchHistory(): string[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) return [];
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
      .slice(0, MAX_HISTORY_ITEMS);
  } catch {
    return [];
  }
}

function writeSearchHistory(items: string[]) {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(
      HISTORY_STORAGE_KEY,
      JSON.stringify(items.slice(0, MAX_HISTORY_ITEMS))
    );
  } catch {
    // Ignore storage quota or privacy-mode errors
  }
}

function highlightPrefix(text: string, query: string): React.ReactNode {
  const q = query.trim();
  if (!q || !text.toLowerCase().startsWith(q.toLowerCase())) return text;
  return (
    <>
      <mark className="rounded bg-orange-100 px-0.5 text-orange-800">
        {text.slice(0, q.length)}
      </mark>
      {text.slice(q.length)}
    </>
  );
}

export function DebouncedSearchBar({
  className,
  onNavigate,
  expandInline = false,
  onExpandedChange,
}: DebouncedSearchBarProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const requestIdRef = useRef(0);

  const [query, setQuery] = useState("");
  const { debouncedValue: debouncedQuery, isDebouncing } = useDebouncedValue(
    query.trim(),
    DEBOUNCE_MS
  );
  const [results, setResults] = useState<CourseWithMeta[]>([]);
  const [total, setTotal] = useState(0);
  const [isFetching, setIsFetching] = useState(false);
  const [isExpanded, setIsExpanded] = useState(false);
  const [history, setHistory] = useState<string[]>([]);
  const [activeIndex, setActiveIndex] = useState(-1);

  const isSearching = Boolean(query.trim()) && (isDebouncing || isFetching);

  // Load persisted search history on mount
  useEffect(() => {
    setHistory(readSearchHistory());
  }, []);

  // Notify parent layout whenever expanded state changes
  useEffect(() => {
    onExpandedChange?.(isExpanded);
  }, [isExpanded, onExpandedChange]);

  const saveHistoryTerm = useCallback((rawTerm: string) => {
    const term = rawTerm.trim();
    if (!term) return;
    setHistory((prev) => {
      const deduped = prev.filter((item) => item.toLowerCase() !== term.toLowerCase());
      const next = [term, ...deduped].slice(0, MAX_HISTORY_ITEMS);
      writeSearchHistory(next);
      return next;
    });
  }, []);

  const removeHistoryTerm = useCallback((termToRemove: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.toLowerCase() !== termToRemove.toLowerCase());
      writeSearchHistory(next);
      return next;
    });
  }, []);

  const clearHistory = useCallback(() => {
    setHistory([]);
    writeSearchHistory([]);
  }, []);

  // Clear stale results whenever query changes so irrelevant previous matches never flash
  useEffect(() => {
    if (!query.trim()) {
      setResults([]);
      setTotal(0);
      setIsFetching(false);
      setActiveIndex(-1);
    } else if (query.trim() !== debouncedQuery) {
      setResults([]);
      setTotal(0);
      setActiveIndex(-1);
    }
  }, [query, debouncedQuery]);

  // Execute live debounced search against Hono API (canceling stale requests)
  useEffect(() => {
    if (!debouncedQuery) return;

    const currentRequestId = ++requestIdRef.current;
    const controller = new AbortController();
    setIsFetching(true);

    const runSearch = async () => {
      try {
        const res = await apiClient.api.v1.courses.$get(
          {
            query: {
              q: debouncedQuery,
              limit: "5",
              page: "1",
              sort: "popular",
            },
          },
          { init: { signal: controller.signal } }
        );
        if (currentRequestId !== requestIdRef.current) return;
        if (res.ok) {
          const data = await res.json();
          setResults(data.items);
          setTotal(data.total);
          setActiveIndex(-1);
        }
      } catch (err) {
        if (err instanceof DOMException && err.name === "AbortError") return;
        console.error("Search failed", err);
      } finally {
        if (currentRequestId === requestIdRef.current) {
          setIsFetching(false);
        }
      }
    };

    void runSearch();
    return () => controller.abort();
  }, [debouncedQuery]);

  // Collapse search bar and dropdown on click outside
  useEffect(() => {
    if (!isExpanded) return;
    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsExpanded(false);
        setActiveIndex(-1);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isExpanded]);

  const navigateToQuery = (rawTerm: string) => {
    const trimmed = rawTerm.trim();
    if (trimmed) {
      saveHistoryTerm(trimmed);
      setQuery(trimmed);
    }
    setIsExpanded(false);
    setActiveIndex(-1);
    inputRef.current?.blur();
    onNavigate?.();
    router.push(trimmed ? `/courses?q=${encodeURIComponent(trimmed)}` : "/courses");
  };

  const handleResultClick = () => {
    if (query.trim()) {
      saveHistoryTerm(query);
    }
    setIsExpanded(false);
    setActiveIndex(-1);
    inputRef.current?.blur();
    onNavigate?.();
  };

  const showResults = isExpanded && Boolean(query.trim());
  const showHistory = isExpanded && !query.trim() && history.length > 0;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (showResults && activeIndex >= 0 && results[activeIndex]) {
      const chosen = results[activeIndex];
      handleResultClick();
      router.push(`/courses/${chosen.slug}`);
      return;
    }
    if (showHistory && activeIndex >= 0 && history[activeIndex]) {
      navigateToQuery(history[activeIndex]);
      return;
    }
    navigateToQuery(query);
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Escape") {
      setIsExpanded(false);
      setActiveIndex(-1);
      inputRef.current?.blur();
      return;
    }

    const listLength = showResults ? results.length : showHistory ? history.length : 0;
    if (listLength === 0) return;

    if (e.key === "ArrowDown") {
      e.preventDefault();
      setActiveIndex((prev) => (prev + 1) % listLength);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setActiveIndex((prev) => (prev <= 0 ? listLength - 1 : prev - 1));
    }
  };

  return (
    <div
      ref={containerRef}
      className={cn(
        "relative flex min-h-9 w-full items-center",
        className
      )}
    >
      <div
        className={cn(
          "w-full transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
          isExpanded
            ? expandInline
              ? "relative z-50"
              : "absolute inset-x-3 top-2 z-50 sm:relative sm:inset-x-auto sm:top-auto"
            : "relative z-10"
        )}
      >
        <form onSubmit={handleSubmit} role="search" className="relative">
          <Search
            className={cn(
              "pointer-events-none absolute top-1/2 -translate-y-1/2 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none",
              isExpanded
                ? "left-3.5 h-[18px] w-[18px] text-orange-600"
                : "left-3 h-4 w-4 text-stone-400"
            )}
          />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onFocus={() => {
              setHistory(readSearchHistory());
              setIsExpanded(true);
            }}
            onChange={(e) => {
              setQuery(e.target.value);
              setIsExpanded(true);
              setActiveIndex(-1);
            }}
            onKeyDown={handleKeyDown}
            placeholder="Search courses..."
            aria-label="Search courses"
            aria-expanded={showResults || showHistory}
            aria-autocomplete="list"
            className={cn(
              "w-full border text-stone-900 placeholder:text-stone-400 transition-all duration-300 ease-[cubic-bezier(0.22,1,0.36,1)] focus:outline-none motion-reduce:transition-none",
              isExpanded
                ? "rounded-2xl border-orange-500 bg-white py-2.5 pl-11 pr-10 text-[15px] shadow-xl ring-4 ring-orange-500/15"
                : "rounded-xl border-stone-200 bg-stone-50 py-2 pl-9 pr-8 text-sm focus:border-orange-500 focus:bg-white"
            )}
          />
          {isSearching ? (
            <Loader2
              className={cn(
                "absolute top-1/2 -translate-y-1/2 animate-spin text-orange-600",
                isExpanded ? "right-3.5 h-4 w-4" : "right-2.5 h-3.5 w-3.5"
              )}
            />
          ) : query ? (
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setResults([]);
                setTotal(0);
                setActiveIndex(-1);
                inputRef.current?.focus();
              }}
              aria-label="Clear search"
              className={cn(
                "absolute top-1/2 -translate-y-1/2 rounded-md p-1 text-stone-400 transition-colors hover:bg-stone-200/70 hover:text-stone-700",
                isExpanded ? "right-2.5" : "right-1.5"
              )}
            >
              <X className={isExpanded ? "h-4 w-4" : "h-3.5 w-3.5"} />
            </button>
          ) : null}
        </form>

        <AnimatePresence>
          {showHistory && (
            <motion.div
              key="search-history"
              initial={{ opacity: 0, y: -6, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.985 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl"
            >
              <div className="flex items-center justify-between border-b border-stone-100 px-4 py-2.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-stone-500">
                  <Clock className="h-3.5 w-3.5 text-stone-400" />
                  Recent searches
                </span>
                <button
                  type="button"
                  onClick={clearHistory}
                  className="text-xs font-semibold text-stone-500 transition-colors hover:text-orange-600"
                >
                  Clear all
                </button>
              </div>
              <ul className="divide-y divide-stone-100" role="listbox">
                {history.map((term, idx) => (
                  <li
                    key={term}
                    role="option"
                    aria-selected={activeIndex === idx}
                    className={cn(
                      "group flex items-center transition-colors",
                      activeIndex === idx && "bg-orange-50/80"
                    )}
                  >
                    <button
                      type="button"
                      onMouseEnter={() => setActiveIndex(idx)}
                      onClick={() => navigateToQuery(term)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 px-4 py-2.5 text-left text-sm font-medium text-stone-700 transition-colors hover:bg-orange-50/60 hover:text-stone-900"
                    >
                      <Clock className="h-3.5 w-3.5 shrink-0 text-stone-400 group-hover:text-orange-500" />
                      <span className="truncate">{term}</span>
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        removeHistoryTerm(term);
                      }}
                      aria-label={`Remove "${term}" from search history`}
                      className="mr-2 rounded-md p-1.5 text-stone-400 transition-colors hover:bg-stone-100 hover:text-stone-700"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  </li>
                ))}
              </ul>
            </motion.div>
          )}

          {showResults && (
            <motion.div
              key="search-results"
              initial={{ opacity: 0, y: -6, scale: 0.985 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: -4, scale: 0.985 }}
              transition={{ duration: 0.16, ease: [0.22, 1, 0.36, 1] }}
              className="absolute left-0 right-0 top-full z-50 mt-2 overflow-hidden rounded-2xl border border-stone-200 bg-white shadow-2xl"
            >
              {isSearching && results.length === 0 ? (
                <div className="flex items-center gap-2 px-4 py-4 text-sm text-stone-500">
                  <Loader2 className="h-4 w-4 animate-spin text-orange-600" />
                  Searching courses...
                </div>
              ) : results.length === 0 ? (
                <div className="px-4 py-4 text-sm text-stone-500">
                  No courses found for{" "}
                  <span className="font-semibold text-stone-900">&ldquo;{query.trim()}&rdquo;</span>.
                </div>
              ) : (
                <div>
                  <ul className="divide-y divide-stone-100" role="listbox">
                    {results.map((course, idx) => (
                      <li
                        key={course.id}
                        role="option"
                        aria-selected={activeIndex === idx}
                      >
                        <Link
                          href={`/courses/${course.slug}`}
                          onMouseEnter={() => setActiveIndex(idx)}
                          onClick={handleResultClick}
                          className={cn(
                            "flex items-center justify-between gap-3 px-4 py-3 transition-colors",
                            activeIndex === idx ? "bg-orange-50/80" : "hover:bg-orange-50/60"
                          )}
                        >
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-stone-900">
                              {highlightPrefix(course.title, query)}
                            </p>
                            <p className="mt-0.5 truncate text-xs text-stone-500">
                              {course.category.name} · {course.instructorName}
                            </p>
                          </div>
                          <ArrowRight className="h-3.5 w-3.5 shrink-0 text-stone-400" />
                        </Link>
                      </li>
                    ))}
                  </ul>

                  <Link
                    href={`/courses?q=${encodeURIComponent(query.trim())}`}
                    onClick={handleResultClick}
                    className="flex items-center justify-between border-t border-stone-100 bg-stone-50 px-4 py-2.5 text-xs font-semibold text-orange-600 hover:bg-stone-100"
                  >
                    <span>View all {total} matching courses</span>
                    <ArrowRight className="h-3.5 w-3.5" />
                  </Link>
                </div>
              )}
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
