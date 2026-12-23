"use client";

import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Check, ChevronDown } from "lucide-react";
import { cn } from "@/lib/utils";

const studioEase = [0.16, 1, 0.3, 1] as const;

export interface AnimatedSelectOption<T extends string> {
  value: T;
  label: string;
}

interface AnimatedSelectProps<T extends string> {
  value: T;
  options: AnimatedSelectOption<T>[];
  onChange: (value: T) => void;
  ariaLabel: string;
  className?: string;
}

export function AnimatedSelect<T extends string>({
  value,
  options,
  onChange,
  ariaLabel,
  className,
}: AnimatedSelectProps<T>) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [activeIndex, setActiveIndex] = useState(() =>
    Math.max(0, options.findIndex((o) => o.value === value))
  );

  const selected = options.find((opt) => opt.value === value) ?? options[0];

  useEffect(() => {
    if (!isOpen) return;
    setActiveIndex(Math.max(0, options.findIndex((o) => o.value === value)));

    const handleClickOutside = (event: MouseEvent) => {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setIsOpen(false);
    };

    document.addEventListener("mousedown", handleClickOutside);
    document.addEventListener("keydown", handleEscape);
    return () => {
      document.removeEventListener("mousedown", handleClickOutside);
      document.removeEventListener("keydown", handleEscape);
    };
  }, [isOpen, options, value]);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLButtonElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      } else {
        setActiveIndex((prev) => (prev + 1) % options.length);
      }
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      if (!isOpen) {
        setIsOpen(true);
      } else {
        setActiveIndex((prev) => (prev - 1 + options.length) % options.length);
      }
    } else if ((e.key === "Enter" || e.key === " ") && isOpen) {
      e.preventDefault();
      const chosen = options[activeIndex];
      if (chosen) onChange(chosen.value);
      setIsOpen(false);
    }
  };

  return (
    <div ref={containerRef} className={cn("relative", className)}>
      <button
        type="button"
        aria-label={ariaLabel}
        aria-haspopup="listbox"
        aria-expanded={isOpen}
        onClick={() => setIsOpen((prev) => !prev)}
        onKeyDown={handleKeyDown}
        className={cn(
          "inline-flex min-w-[140px] items-center justify-between gap-2.5 rounded-xl border px-3.5 py-2.5 text-sm font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-orange-500/20",
          isOpen
            ? "border-orange-500 bg-white text-stone-900 shadow-sm ring-2 ring-orange-500/15"
            : "border-stone-200 bg-stone-50 text-stone-700 hover:border-stone-300 hover:bg-white"
        )}
      >
        <span className="truncate">{selected?.label}</span>
        <motion.span
          animate={{ rotate: isOpen ? 180 : 0 }}
          transition={{ type: "spring", stiffness: 360, damping: 26 }}
          className="inline-flex shrink-0"
        >
          <ChevronDown
            className={cn(
              "h-4 w-4 transition-colors",
              isOpen ? "text-orange-600" : "text-stone-400"
            )}
          />
        </motion.span>
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.ul
            role="listbox"
            aria-label={ariaLabel}
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.2, ease: studioEase }}
            className="absolute left-0 top-full z-40 mt-2 min-w-full origin-top overflow-hidden rounded-xl border border-stone-200 bg-white p-1 shadow-xl sm:left-auto sm:right-0"
          >
            {options.map((opt, idx) => {
              const isSelected = opt.value === value;
              const isActive = idx === activeIndex;
              return (
                <li
                  key={opt.value || "__all__"}
                  role="option"
                  aria-selected={isSelected}
                >
                  <button
                    type="button"
                    onMouseEnter={() => setActiveIndex(idx)}
                    onClick={() => {
                      onChange(opt.value);
                      setIsOpen(false);
                    }}
                    className={cn(
                      "flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-sm transition-colors",
                      isSelected
                        ? "bg-orange-50 font-semibold text-orange-700"
                        : isActive
                          ? "bg-stone-100 text-stone-900"
                          : "text-stone-700 hover:bg-stone-100"
                    )}
                  >
                    <span className="whitespace-nowrap">{opt.label}</span>
                    {isSelected && <Check className="h-3.5 w-3.5 shrink-0 text-orange-600" />}
                  </button>
                </li>
              );
            })}
          </motion.ul>
        )}
      </AnimatePresence>
    </div>
  );
}
