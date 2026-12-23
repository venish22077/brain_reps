import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";
import type { CourseLevel } from "./types";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatLevel(level: CourseLevel): string {
  const labels: Record<CourseLevel, string> = {
    beginner: "Beginner",
    intermediate: "Intermediate",
    advanced: "Advanced",
  };
  return labels[level];
}

export function formatDate(isoDate: string): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(new Date(isoDate));
}

export const EMAIL_REGEX = /^[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;
export const FULL_NAME_REGEX = /^[A-Za-z][A-Za-z\s'.-]*$/;

export function sanitizeAndCapitalizeName(raw: string): {
  value: string;
  error?: string;
} {
  const hasInvalid = /[^A-Za-z\s'.-]/.test(raw);
  const cleaned = raw
    .replace(/[^A-Za-z\s'.-]/g, "")
    .replace(/^\s+/, "")
    .replace(/\s{2,}/g, " ");

  const capitalized = cleaned.replace(
    /(^|[\s'-])([a-z])/g,
    (_, prefix: string, ch: string) => `${prefix}${ch.toUpperCase()}`
  );

  return {
    value: capitalized,
    error: hasInvalid ? "Full name can only contain letters and spaces." : undefined,
  };
}

export function sanitizeEmailInput(raw: string): {
  value: string;
  error?: string;
} {
  const hasSpace = /\s/.test(raw);
  const hasInvalid = /[^A-Za-z0-9._%+\-@\s]/.test(raw);
  const cleaned = raw.replace(/[^A-Za-z0-9._%+\-@]/g, "");

  return {
    value: cleaned,
    error: hasSpace
      ? "Email address cannot contain spaces."
      : hasInvalid
        ? "Only valid email characters (letters, numbers, @, ., _, +, -) are allowed."
        : undefined,
  };
}

/**
 * Matches only text that starts directly with the typed characters in order.
 */
export function matchesSearchTokens(query: string, fields: string[]): boolean {
  const q = query.toLowerCase().trim();
  if (!q) return true;
  return fields.some((field) => field.toLowerCase().startsWith(q));
}
