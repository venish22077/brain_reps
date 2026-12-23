export type SearchMatchType = "prefix" | "related";

export interface SearchableCourse {
  title: string;
  summary?: string;
  instructorName?: string;
  categoryName?: string;
  syllabusTexts?: string[];
}

const WORD_SPLIT_REGEX = /[\s\-/&,:().]+/;

function splitWords(value: string): string[] {
  return value
    .toLowerCase()
    .split(WORD_SPLIT_REGEX)
    .filter(Boolean);
}

function normalizeText(value: string): string {
  return splitWords(value).join(" ");
}

/**
 * Computes Levenshtein edit distance with early exit when exceeding maxDistance.
 */
function levenshteinWithin(a: string, b: string, maxDistance: number): number {
  if (Math.abs(a.length - b.length) > maxDistance) return maxDistance + 1;
  if (a === b) return 0;

  const prev = new Array<number>(b.length + 1);
  const curr = new Array<number>(b.length + 1);

  for (let j = 0; j <= b.length; j++) prev[j] = j;

  for (let i = 1; i <= a.length; i++) {
    curr[0] = i;
    let rowMin = curr[0];
    for (let j = 1; j <= b.length; j++) {
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      const val = Math.min(prev[j] + 1, curr[j - 1] + 1, prev[j - 1] + cost);
      curr[j] = val;
      if (val < rowMin) rowMin = val;
    }
    if (rowMin > maxDistance) return maxDistance + 1;
    for (let j = 0; j <= b.length; j++) prev[j] = curr[j];
  }

  return prev[b.length];
}

function allowedTypoDistance(tokenLength: number): number {
  if (tokenLength < 3) return 0;
  if (tokenLength <= 4) return 1;
  return 2;
}

/**
 * Scores how closely a course relates to a query when no course title starts with it.
 * Returns 0 if the course is not meaningfully related.
 */
export function scoreRelatedCourse(course: SearchableCourse, rawQuery: string): number {
  const q = rawQuery.toLowerCase().trim();
  if (!q) return 0;

  const qTokens = splitWords(q);
  if (qTokens.length === 0) return 0;

  const qNormalized = qTokens.join(" ");
  const titleLower = course.title.toLowerCase();
  const titleNormalized = normalizeText(course.title);
  const titleWords = splitWords(course.title);

  const categoryLower = course.categoryName?.toLowerCase() ?? "";
  const categoryWords = categoryLower ? splitWords(categoryLower) : [];
  const instructorWords = course.instructorName ? splitWords(course.instructorName) : [];
  const summaryLower = course.summary?.toLowerCase() ?? "";
  const summaryWords = summaryLower ? splitWords(summaryLower) : [];
  const syllabusWords = (course.syllabusTexts ?? []).flatMap((text) => splitWords(text));

  let score = 0;

  // 1. Phrase / normalized prefix match in title (e.g. "full stack" -> "Full-Stack ...")
  if (titleNormalized.startsWith(qNormalized)) {
    score = Math.max(score, 120);
  } else if (q.length >= 2 && (titleLower.includes(q) || titleNormalized.includes(qNormalized))) {
    score = Math.max(score, qTokens.length > 1 ? 105 : 85);
  }

  // 2. Word-prefix match in title (e.g. "neural" -> "Deep Learning & Neural Networks")
  const allTokensPrefixTitle = qTokens.every((tok) =>
    titleWords.some((word) => word.startsWith(tok))
  );
  if (allTokensPrefixTitle) {
    score = Math.max(score, 95);
  } else {
    const matchedTitlePrefixes = qTokens.filter((tok) =>
      titleWords.some((word) => word.startsWith(tok))
    ).length;
    if (matchedTitlePrefixes > 0 && qTokens.length > 1) {
      score = Math.max(score, 45 + matchedTitlePrefixes * 15);
    } else if (q.length === 1 && titleWords.some((word) => word.startsWith(q))) {
      score = Math.max(score, 50);
    }
  }

  // 3. Compact alphanumeric match (e.g. "nextjs" -> "Next.js", "fpanda" -> "FP&A")
  if (q.length >= 3) {
    const compactQ = q.replace(/[^a-z0-9]/g, "");
    const compactTitle = titleLower.replace(/[^a-z0-9]/g, "");
    if (compactQ.length >= 3 && compactTitle.includes(compactQ)) {
      score = Math.max(score, 80);
    }
  }

  // 4. Category match
  if (categoryLower) {
    if (categoryLower.startsWith(q) || categoryWords.some((w) => w.startsWith(q))) {
      score = Math.max(score, 55);
    } else if (
      q.length >= 2 &&
      qTokens.every((tok) => categoryWords.some((w) => w.startsWith(tok) || w.includes(tok)))
    ) {
      score = Math.max(score, 42);
    }
  }

  // 5. Instructor, summary, and syllabus matches (for queries of length >= 2)
  if (q.length >= 2) {
    if (qTokens.every((tok) => instructorWords.some((w) => w.startsWith(tok)))) {
      score = Math.max(score, 32);
    }
    if (
      qTokens.every(
        (tok) =>
          titleWords.some((w) => w.startsWith(tok)) ||
          categoryWords.some((w) => w.startsWith(tok)) ||
          summaryWords.some((w) => w.startsWith(tok))
      )
    ) {
      score = Math.max(score, 30);
    }
    if (
      qTokens.every(
        (tok) =>
          titleWords.some((w) => w.startsWith(tok)) ||
          categoryWords.some((w) => w.startsWith(tok)) ||
          summaryWords.some((w) => w.startsWith(tok)) ||
          syllabusWords.some((w) => w.startsWith(tok))
      )
    ) {
      score = Math.max(score, 26);
    }
  }

  // 6. Typo-tolerant fuzzy match against title and category words (only for tokens >= 3 chars)
  if (score === 0) {
    const targetWords = [...titleWords, ...categoryWords];
    let fuzzyHits = 0;
    let totalPenalty = 0;

    for (const tok of qTokens) {
      const maxDist = allowedTypoDistance(tok.length);
      if (maxDist === 0) continue;

      let bestDist = maxDist + 1;
      for (const word of targetWords) {
        if (word.startsWith(tok)) {
          bestDist = 0;
          break;
        }
        const fullDist = levenshteinWithin(tok, word, maxDist);
        if (fullDist < bestDist) bestDist = fullDist;

        // Also allow 1-char typo against the leading prefix of longer words (e.g. "kubernt" -> "kubernetes")
        if (tok.length >= 4 && word.length > tok.length) {
          const prefixDist = levenshteinWithin(tok, word.slice(0, tok.length + 1), 1);
          const exactLenPrefixDist = levenshteinWithin(tok, word.slice(0, tok.length), 1);
          const bestPrefix = Math.min(prefixDist, exactLenPrefixDist);
          if (bestPrefix <= 1 && bestPrefix < bestDist) bestDist = bestPrefix;
        }
      }

      if (bestDist <= maxDist) {
        fuzzyHits += 1;
        totalPenalty += bestDist * 10;
      }
    }

    const requiredHits = qTokens.length === 1 ? 1 : Math.ceil(qTokens.length * 0.6);
    if (fuzzyHits >= requiredHits) {
      score = Math.max(score, 40 - Math.min(totalPenalty, 25) + fuzzyHits * 4);
    }
  }

  return score;
}

/**
 * Two-tier search filter:
 * 1. Returns ONLY items whose title starts directly with the typed query if any exist.
 * 2. Only when zero titles start with the query, falls back to closely related items ranked by relevance.
 */
export function filterCoursesWithFallback<T>(
  items: T[],
  rawQuery: string,
  toSearchable: (item: T) => SearchableCourse,
  sortPrefix?: (a: T, b: T) => number
): { items: T[]; matchType: SearchMatchType } {
  const q = rawQuery.toLowerCase().trim();
  if (!q) {
    return { items, matchType: "prefix" };
  }

  const prefixMatches = items.filter((item) =>
    toSearchable(item).title.toLowerCase().startsWith(q)
  );

  if (prefixMatches.length > 0) {
    const ordered = sortPrefix ? [...prefixMatches].sort(sortPrefix) : prefixMatches;
    return { items: ordered, matchType: "prefix" };
  }

  const scored = items
    .map((item) => ({
      item,
      score: scoreRelatedCourse(toSearchable(item), q),
      title: toSearchable(item).title,
    }))
    .filter((entry) => entry.score > 0)
    .sort((a, b) => b.score - a.score || a.title.localeCompare(b.title));

  return {
    items: scored.map((entry) => entry.item),
    matchType: scored.length > 0 ? "related" : "prefix",
  };
}
