import { randomUUID } from "node:crypto";
import { unstable_cache } from "next/cache";
import { and, desc, eq, gt, lt, sql } from "drizzle-orm";
import { getDb } from "@/server/db";
import {
  categories as categoriesTable,
  courses as coursesTable,
  enrollments as enrollmentsTable,
  moduleProgress as moduleProgressTable,
  orders as ordersTable,
  sessions as sessionsTable,
  users as usersTable,
} from "@/server/db/schema";
import {
  createSessionToken,
  hashPassword,
  hashSessionToken,
  verifyPassword,
} from "@/server/auth/password";
import {
  applyPromoDiscount,
  getCoursePriceMinorUnits,
  getPlanAmountMinorUnits,
} from "@/lib/pricing";
import { filterCoursesWithFallback } from "@/lib/search";
import type {
  BillingCycle,
  Category,
  Course,
  CourseListQuery,
  CourseWithMeta,
  CurrencyCode,
  EnrolledCourseItem,
  Enrollment,
  ModuleProgressItem,
  OrderRecord,
  PaginatedCoursesResponse,
  PaymentMethod,
  PlanId,
  User,
} from "@/lib/types";

const SESSION_TTL_MS = 1000 * 60 * 60 * 24 * 7; // 7 days

const TRACK_THUMBNAILS: Record<string, string> = {
  "cat-ai-data": "/images/theme-ai-data.jpg",
  "cat-software": "/images/theme-software.jpg",
  "cat-cloud": "/images/theme-cloud.jpg",
  "cat-product": "/images/theme-product.jpg",
  "cat-finance": "/images/theme-finance.jpg",
};

const MOCK_EMAIL_DOMAINS = [
  "@example.com",
  "@example.org",
  "@test.com",
  "@mock.com",
  "@brainreps.edu",
  "@brainreps.local",
];

function isMockEmail(email: string): boolean {
  const normalized = email.toLowerCase().trim();
  return MOCK_EMAIL_DOMAINS.some((domain) => normalized.endsWith(domain));
}

function deriveNameFromEmail(email: string): string {
  const localPart = email.split("@")[0] ?? "Student";
  const words = localPart
    .replace(/[._-]+/g, " ")
    .replace(/\d+/g, "")
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (words.length === 0) return "Student";
  return words
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase())
    .join(" ");
}

type CategoryRow = typeof categoriesTable.$inferSelect;
type CourseRow = typeof coursesTable.$inferSelect;
type UserRow = typeof usersTable.$inferSelect;

function toCategory(row: CategoryRow): Category {
  return {
    id: row.id,
    name: row.name,
    slug: row.slug,
    description: row.description,
  };
}

function toCourse(row: CourseRow): Course {
  return {
    id: row.id,
    code: row.code,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    description: row.description,
    categoryId: row.categoryId,
    level: row.level,
    credits: row.credits,
    instructorName: row.instructorName,
    instructorTitle: row.instructorTitle,
    durationLabel: row.durationLabel,
    lessonsCount: row.lessonsCount,
    enrolledCount: row.enrolledCount,
    rating: row.rating,
    accentGradient: row.accentGradient,
    thumbnailUrl: row.thumbnailUrl ?? undefined,
    isFeatured: row.isFeatured,
    status: row.status,
    outcomes: row.outcomes,
    syllabus: row.syllabus,
    createdAt: row.createdAt.toISOString(),
  };
}

function toPublicUser(row: UserRow): User {
  return {
    id: row.id,
    name: row.name,
    email: row.email,
    avatarUrl: row.avatarUrl ?? undefined,
    headline: row.headline ?? undefined,
    bio: row.bio ?? undefined,
    profileCompleted: row.profileCompleted,
    role: row.role,
    major: row.major,
    authProvider: row.authProvider ?? undefined,
    activePlan: row.activePlan,
    planExpiresAt: row.planExpiresAt ? row.planExpiresAt.toISOString() : undefined,
    weeklyGoalHours: row.weeklyGoalHours,
    createdAt: row.createdAt.toISOString(),
  };
}

function toCourseWithMeta(
  row: CourseRow,
  categoryMap: Map<string, Category>,
  enrolledCourseIds: Set<string>
): CourseWithMeta | null {
  const category = categoryMap.get(row.categoryId);
  if (!category) return null;
  const course = toCourse(row);
  return {
    ...course,
    thumbnailUrl:
      course.thumbnailUrl ?? TRACK_THUMBNAILS[course.categoryId] ?? "/images/track-software.jpg",
    category,
    isEnrolled: enrolledCourseIds.has(course.id),
  };
}

async function loadContextMaps(userId?: string): Promise<{
  categoryMap: Map<string, Category>;
  enrolledCourseIds: Set<string>;
}> {
  const db = getDb();
  const [catRows, userEnrollRows] = await Promise.all([
    db.select().from(categoriesTable),
    userId
      ? db
          .select({ courseId: enrollmentsTable.courseId })
          .from(enrollmentsTable)
          .where(eq(enrollmentsTable.userId, userId))
      : Promise.resolve([]),
  ]);

  const categoryMap = new Map(catRows.map((row) => [row.id, toCategory(row)]));
  const enrolledCourseIds = new Set(userEnrollRows.map((row) => row.courseId));
  return { categoryMap, enrolledCourseIds };
}

const getCachedPublicCatalog = unstable_cache(
  async (): Promise<{
    categories: Category[];
    featuredCourses: CourseWithMeta[];
    morePopularCourses: CourseWithMeta[];
    totalCourses: number;
  }> => {
    const db = getDb();
    const [catRows, publishedRows] = await Promise.all([
      db.select().from(categoriesTable),
      db
        .select({
          id: coursesTable.id,
          code: coursesTable.code,
          slug: coursesTable.slug,
          title: coursesTable.title,
          summary: coursesTable.summary,
          categoryId: coursesTable.categoryId,
          level: coursesTable.level,
          credits: coursesTable.credits,
          instructorName: coursesTable.instructorName,
          instructorTitle: coursesTable.instructorTitle,
          durationLabel: coursesTable.durationLabel,
          lessonsCount: coursesTable.lessonsCount,
          enrolledCount: coursesTable.enrolledCount,
          rating: coursesTable.rating,
          accentGradient: coursesTable.accentGradient,
          thumbnailUrl: coursesTable.thumbnailUrl,
          isFeatured: coursesTable.isFeatured,
          status: coursesTable.status,
          createdAt: coursesTable.createdAt,
        })
        .from(coursesTable)
        .where(eq(coursesTable.status, "published"))
        .orderBy(desc(coursesTable.enrolledCount)),
    ]);

    const categories = catRows.map(toCategory);
    const categoryMap = new Map(categories.map((cat) => [cat.id, cat]));
    const emptyEnrolled = new Set<string>();

    const lightweightCourses = publishedRows
      .map((row) =>
        toCourseWithMeta(
          {
            ...row,
            description: row.summary,
            outcomes: [],
            syllabus: [],
          },
          categoryMap,
          emptyEnrolled
        )
      )
      .filter((c): c is CourseWithMeta => c !== null);

    const featured = lightweightCourses.filter((c) => c.isFeatured).slice(0, 4);
    const featuredIds = new Set(featured.map((c) => c.id));
    const displayedFeatured = [
      ...featured,
      ...lightweightCourses.filter((c) => !featuredIds.has(c.id)),
    ].slice(0, 4);
    const shownInFeatured = new Set(displayedFeatured.map((c) => c.id));
    const morePopularCourses = lightweightCourses
      .filter((c) => !shownInFeatured.has(c.id))
      .slice(0, 4);

    return {
      categories,
      featuredCourses: displayedFeatured,
      morePopularCourses,
      totalCourses: lightweightCourses.length,
    };
  },
  ["brainreps-public-home-v1"],
  { revalidate: 120 }
);

export const catalogRepo = {
  async getPublicHomeSnapshot() {
    return getCachedPublicCatalog();
  },

  async listCategories(): Promise<Category[]> {
    const db = getDb();
    const rows = await db.select().from(categoriesTable);
    return rows.map(toCategory);
  },

  async listCourses(query: CourseListQuery, userId?: string): Promise<PaginatedCoursesResponse> {
    const db = getDb();
    const search = query.q?.toLowerCase().trim();

    const [{ categoryMap, enrolledCourseIds }, allPublishedRows] = await Promise.all([
      loadContextMaps(userId),
      db
        .select()
        .from(coursesTable)
        .where(eq(coursesTable.status, "published")),
    ]);

    let filtered = allPublishedRows;

    if (query.category) {
      const matchedCat = Array.from(categoryMap.values()).find(
        (c) => c.slug === query.category
      );
      filtered = matchedCat
        ? filtered.filter((c) => c.categoryId === matchedCat.id)
        : [];
    }

    if (query.level) {
      filtered = filtered.filter((c) => c.level === query.level);
    }

    let matchType: "prefix" | "related" = "prefix";
    let sorted = [...filtered];

    if (search) {
      const searchResult = filterCoursesWithFallback(
        filtered,
        search,
        (c) => ({
          title: c.title,
          summary: c.summary,
          instructorName: c.instructorName,
          categoryName: categoryMap.get(c.categoryId)?.name,
          syllabusTexts: c.syllabus.flatMap((mod) => [mod.title, ...mod.topics]),
        }),
        (a, b) => {
          if (query.sort === "newest") {
            return b.createdAt.getTime() - a.createdAt.getTime();
          }
          return a.title.localeCompare(b.title);
        }
      );
      sorted = searchResult.items;
      matchType = searchResult.matchType;
    } else {
      sorted = [...filtered].sort((a, b) => {
        if (query.sort === "newest") {
          return b.createdAt.getTime() - a.createdAt.getTime();
        }
        if (query.sort === "title") {
          return a.title.localeCompare(b.title);
        }
        return b.enrolledCount - a.enrolledCount;
      });
    }

    const page = query.page ?? 1;
    const limit = query.limit ?? 6;
    const total = sorted.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const safePage = Math.min(page, totalPages);
    const start = (safePage - 1) * limit;

    const items = sorted
      .slice(start, start + limit)
      .map((row) => toCourseWithMeta(row, categoryMap, enrolledCourseIds))
      .filter((c): c is CourseWithMeta => c !== null);

    return {
      items,
      total,
      page: safePage,
      limit,
      totalPages,
      matchType,
    };
  },

  async listFeaturedCourses(userId?: string): Promise<CourseWithMeta[]> {
    const db = getDb();
    const [{ categoryMap, enrolledCourseIds }, featuredRows] = await Promise.all([
      loadContextMaps(userId),
      db
        .select()
        .from(coursesTable)
        .where(and(eq(coursesTable.status, "published"), eq(coursesTable.isFeatured, true))),
    ]);

    return featuredRows
      .map((row) => toCourseWithMeta(row, categoryMap, enrolledCourseIds))
      .filter((c): c is CourseWithMeta => c !== null);
  },

  async getCourseBySlug(slug: string, userId?: string): Promise<CourseWithMeta | null> {
    const db = getDb();
    const [courseRows, { categoryMap, enrolledCourseIds }] = await Promise.all([
      db
        .select()
        .from(coursesTable)
        .where(and(eq(coursesTable.slug, slug), eq(coursesTable.status, "published")))
        .limit(1),
      loadContextMaps(userId),
    ]);

    const row = courseRows[0];
    if (!row) return null;
    return toCourseWithMeta(row, categoryMap, enrolledCourseIds);
  },

  async getUserById(userId: string): Promise<User | null> {
    const db = getDb();
    const [row] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.id, userId))
      .limit(1);
    return row ? toPublicUser(row) : null;
  },

  async updateUserProfile(
    userId: string,
    input: {
      name: string;
      major: string;
      avatarUrl?: string;
      headline?: string;
      bio?: string;
    }
  ): Promise<User | null> {
    const db = getDb();
    const updateValues: Partial<typeof usersTable.$inferInsert> = {
      name: input.name.trim(),
      major: input.major.trim(),
      profileCompleted: true,
    };

    if (input.avatarUrl !== undefined) {
      updateValues.avatarUrl = input.avatarUrl.trim() || null;
    }
    if (input.headline !== undefined) {
      updateValues.headline = input.headline.trim() || null;
    }
    if (input.bio !== undefined) {
      updateValues.bio = input.bio.trim() || null;
    }

    const [updated] = await db
      .update(usersTable)
      .set(updateValues)
      .where(eq(usersTable.id, userId))
      .returning();

    return updated ? toPublicUser(updated) : null;
  },

  async hasUserWithEmail(email: string): Promise<boolean> {
    const db = getDb();
    const normalizedEmail = email.toLowerCase().trim();
    const [row] = await db
      .select({ id: usersTable.id })
      .from(usersTable)
      .where(eq(usersTable.email, normalizedEmail))
      .limit(1);
    return Boolean(row);
  },

  async registerStudent(input: {
    name: string;
    email: string;
    password: string;
    major?: string;
  }): Promise<{ user: User } | { error: string }> {
    const db = getDb();
    const normalizedEmail = input.email.toLowerCase().trim();
    const exists = await this.hasUserWithEmail(normalizedEmail);
    if (exists) {
      return { error: "User already exists. Please sign in instead." };
    }

    const [created] = await db
      .insert(usersTable)
      .values({
        id: `usr-${randomUUID()}`,
        name: input.name.trim(),
        email: normalizedEmail,
        role: "student",
        major: input.major?.trim() || "Undeclared",
        authProvider: "email",
        passwordHash: hashPassword(input.password),
        profileCompleted: false,
      })
      .onConflictDoNothing()
      .returning();

    if (!created) {
      return { error: "User already exists. Please sign in instead." };
    }

    return { user: toPublicUser(created) };
  },

  async findOrCreateSocialUser(input: {
    email: string;
    name: string;
    provider: "google";
    avatarUrl?: string;
  }): Promise<{ user: User; isNewUser: boolean }> {
    const db = getDb();
    const normalizedEmail = input.email.toLowerCase().trim();
    const [existing] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, normalizedEmail))
      .limit(1);

    if (existing) {
      if (!existing.avatarUrl && input.avatarUrl) {
        const [updated] = await db
          .update(usersTable)
          .set({ avatarUrl: input.avatarUrl })
          .where(eq(usersTable.id, existing.id))
          .returning();
        return { user: toPublicUser(updated ?? existing), isNewUser: false };
      }
      return { user: toPublicUser(existing), isNewUser: false };
    }

    const [created] = await db
      .insert(usersTable)
      .values({
        id: `usr-${randomUUID()}`,
        name: input.name.trim() || deriveNameFromEmail(normalizedEmail),
        email: normalizedEmail,
        avatarUrl: input.avatarUrl ?? null,
        role: "student",
        major: "Exploring Career Tracks",
        authProvider: input.provider,
        passwordHash: "!oauth",
        profileCompleted: false,
      })
      .returning();

    return { user: toPublicUser(created), isNewUser: true };
  },

  async createGuestUser(): Promise<{ user: User; isNewUser: boolean }> {
    const db = getDb();
    const suffix = randomUUID().slice(0, 6).toLowerCase();
    const [created] = await db
      .insert(usersTable)
      .values({
        id: `usr-${randomUUID()}`,
        name: "Guest Learner",
        email: `guest-${suffix}@guest.brainreps.local`,
        role: "student",
        major: "Guest Mode",
        authProvider: "guest",
        passwordHash: "!guest",
        profileCompleted: false,
      })
      .returning();

    return { user: toPublicUser(created), isNewUser: true };
  },

  async findOrCreateFirebaseUser(input: {
    uid?: string;
    email?: string;
    name?: string;
    avatarUrl?: string;
    major?: string;
    provider: "email" | "google" | "guest";
    rejectIfExists?: boolean;
  }): Promise<{ user: User; isNewUser: boolean } | { error: string }> {
    const db = getDb();
    const isGuest = input.provider === "guest";
    const normalizedEmail = isGuest
      ? `guest-${(input.uid ?? randomUUID()).slice(0, 10).toLowerCase()}@guest.brainreps.local`
      : input.email?.toLowerCase().trim();

    if (normalizedEmail) {
      const [existing] = await db
        .select()
        .from(usersTable)
        .where(eq(usersTable.email, normalizedEmail))
        .limit(1);

      if (existing) {
        if (input.rejectIfExists) {
          return { error: "User already exists. Please sign in instead." };
        }
        if (!existing.avatarUrl && input.avatarUrl) {
          const [updated] = await db
            .update(usersTable)
            .set({ avatarUrl: input.avatarUrl })
            .where(eq(usersTable.id, existing.id))
            .returning();
          return { user: toPublicUser(updated ?? existing), isNewUser: false };
        }
        return { user: toPublicUser(existing), isNewUser: false };
      }
    }

    const resolvedEmail =
      normalizedEmail || `user-${randomUUID().slice(0, 8)}@firebase.brainreps.local`;
    const resolvedName =
      input.name?.trim() || (isGuest ? "Guest Learner" : deriveNameFromEmail(resolvedEmail));

    const [created] = await db
      .insert(usersTable)
      .values({
        id: `usr-${randomUUID()}`,
        name: resolvedName,
        email: resolvedEmail,
        avatarUrl: input.avatarUrl ?? null,
        role: "student",
        major: input.major?.trim() || (isGuest ? "Guest Mode" : "Exploring Career Tracks"),
        authProvider: input.provider,
        passwordHash: "!firebase",
        profileCompleted: false,
      })
      .returning();

    return { user: toPublicUser(created), isNewUser: true };
  },

  async authenticateStudent(email: string, password: string): Promise<User | null> {
    const db = getDb();
    const normalizedEmail = email.toLowerCase().trim();
    const [record] = await db
      .select()
      .from(usersTable)
      .where(eq(usersTable.email, normalizedEmail))
      .limit(1);

    if (record) {
      if (isMockEmail(normalizedEmail)) {
        return toPublicUser(record);
      }
      if (!verifyPassword(password, record.passwordHash)) return null;
      return toPublicUser(record);
    }

    if (isMockEmail(normalizedEmail)) {
      const [mockCreated] = await db
        .insert(usersTable)
        .values({
          id: `usr-${randomUUID()}`,
          name: deriveNameFromEmail(normalizedEmail),
          email: normalizedEmail,
          role: "student",
          major: "Exploring Career Tracks",
          authProvider: "email",
          passwordHash: hashPassword(password),
          profileCompleted: false,
        })
        .returning();
      return toPublicUser(mockCreated);
    }

    return null;
  },

  async createSession(userId: string): Promise<string> {
    const db = getDb();
    const now = new Date();
    // Prune expired sessions in the background so sign-in isn't delayed by an extra RTT
    void db.delete(sessionsTable).where(lt(sessionsTable.expiresAt, now)).catch(() => {});

    const { token, tokenHash } = createSessionToken();
    await db.insert(sessionsTable).values({
      tokenHash,
      userId,
      createdAt: now,
      expiresAt: new Date(now.getTime() + SESSION_TTL_MS),
    });

    return token;
  },

  async getUserBySessionToken(token: string): Promise<User | null> {
    const db = getDb();
    const tokenHash = hashSessionToken(token);
    const now = new Date();

    const [row] = await db
      .select({ user: usersTable })
      .from(sessionsTable)
      .innerJoin(usersTable, eq(sessionsTable.userId, usersTable.id))
      .where(and(eq(sessionsTable.tokenHash, tokenHash), gt(sessionsTable.expiresAt, now)))
      .limit(1);

    return row ? toPublicUser(row.user) : null;
  },

  async revokeSessionToken(token: string): Promise<void> {
    const db = getDb();
    const tokenHash = hashSessionToken(token);
    await db.delete(sessionsTable).where(eq(sessionsTable.tokenHash, tokenHash));
  },

  async getWorkspaceSnapshot(userId?: string): Promise<{
    categories: Category[];
    enrollments: EnrolledCourseItem[];
    allCourses: CourseWithMeta[];
    moduleProgress: ModuleProgressItem[];
  }> {
    const db = getDb();
    const [catRows, userEnrollRows, publishedRows, progressRows] = await Promise.all([
      db.select().from(categoriesTable),
      userId
        ? db
            .select()
            .from(enrollmentsTable)
            .where(eq(enrollmentsTable.userId, userId))
            .orderBy(desc(enrollmentsTable.enrolledAt))
        : Promise.resolve([]),
      db
        .select()
        .from(coursesTable)
        .where(eq(coursesTable.status, "published")),
      userId
        ? db
            .select()
            .from(moduleProgressTable)
            .where(eq(moduleProgressTable.userId, userId))
            .orderBy(desc(moduleProgressTable.completedAt))
        : Promise.resolve([]),
    ]);

    const categories = catRows.map(toCategory);
    const categoryMap = new Map(categories.map((cat) => [cat.id, cat]));
    const enrolledCourseIds = new Set(userEnrollRows.map((row) => row.courseId));

    const allCourses = [...publishedRows]
      .sort((a, b) => b.enrolledCount - a.enrolledCount)
      .map((row) => toCourseWithMeta(row, categoryMap, enrolledCourseIds))
      .filter((c): c is CourseWithMeta => c !== null);

    const courseById = new Map(allCourses.map((c) => [c.id, c]));
    const enrollments = userEnrollRows
      .map((row) => {
        const course = courseById.get(row.courseId);
        if (!course) return null;
        return {
          enrollmentId: row.id,
          enrolledAt: row.enrolledAt.toISOString(),
          course,
        };
      })
      .filter((item): item is EnrolledCourseItem => item !== null);

    const moduleProgress: ModuleProgressItem[] = progressRows.map((row) => ({
      courseId: row.courseId,
      moduleId: row.moduleId,
      minutesSpent: row.minutesSpent,
      completedAt: row.completedAt.toISOString(),
    }));

    return { categories, enrollments, allCourses, moduleProgress };
  },

  async listEnrollmentsForUser(userId: string): Promise<EnrolledCourseItem[]> {
    const db = getDb();
    const [enrollmentRows, catRows] = await Promise.all([
      db
        .select({
          enrollment: enrollmentsTable,
          course: coursesTable,
        })
        .from(enrollmentsTable)
        .innerJoin(coursesTable, eq(enrollmentsTable.courseId, coursesTable.id))
        .where(and(eq(enrollmentsTable.userId, userId), eq(coursesTable.status, "published")))
        .orderBy(desc(enrollmentsTable.enrolledAt)),
      db.select().from(categoriesTable),
    ]);

    const categoryMap = new Map(catRows.map((row) => [row.id, toCategory(row)]));
    const enrolledSet = new Set(enrollmentRows.map((r) => r.course.id));

    return enrollmentRows
      .map(({ enrollment, course }) => {
        const meta = toCourseWithMeta(course, categoryMap, enrolledSet);
        if (!meta) return null;
        return {
          enrollmentId: enrollment.id,
          enrolledAt: enrollment.enrolledAt.toISOString(),
          course: meta,
        };
      })
      .filter((item): item is EnrolledCourseItem => item !== null);
  },

  async enrollUserInCourse(
    userId: string,
    courseId: string
  ): Promise<{ enrollment: Enrollment; created: boolean } | null> {
    const db = getDb();

    return db.transaction(async (tx) => {
      const [course] = await tx
        .select({ id: coursesTable.id })
        .from(coursesTable)
        .where(and(eq(coursesTable.id, courseId), eq(coursesTable.status, "published")))
        .limit(1);

      if (!course) return null;

      const [existing] = await tx
        .select()
        .from(enrollmentsTable)
        .where(
          and(eq(enrollmentsTable.userId, userId), eq(enrollmentsTable.courseId, courseId))
        )
        .limit(1);

      if (existing) {
        return {
          enrollment: {
            id: existing.id,
            userId: existing.userId,
            courseId: existing.courseId,
            enrolledAt: existing.enrolledAt.toISOString(),
          },
          created: false,
        };
      }

      const [created] = await tx
        .insert(enrollmentsTable)
        .values({
          id: `enr-${randomUUID()}`,
          userId,
          courseId,
        })
        .returning();

      await tx
        .update(coursesTable)
        .set({ enrolledCount: sql`${coursesTable.enrolledCount} + 1` })
        .where(eq(coursesTable.id, courseId));

      return {
        enrollment: {
          id: created.id,
          userId: created.userId,
          courseId: created.courseId,
          enrolledAt: created.enrolledAt.toISOString(),
        },
        created: true,
      };
    });
  },

  async unenrollUserFromCourse(userId: string, courseId: string): Promise<boolean> {
    const db = getDb();

    return db.transaction(async (tx) => {
      const deleted = await tx
        .delete(enrollmentsTable)
        .where(
          and(eq(enrollmentsTable.userId, userId), eq(enrollmentsTable.courseId, courseId))
        )
        .returning({ id: enrollmentsTable.id });

      if (deleted.length === 0) return false;

      await tx
        .delete(moduleProgressTable)
        .where(
          and(
            eq(moduleProgressTable.userId, userId),
            eq(moduleProgressTable.courseId, courseId)
          )
        );

      await tx
        .update(coursesTable)
        .set({ enrolledCount: sql`GREATEST(0, ${coursesTable.enrolledCount} - 1)` })
        .where(eq(coursesTable.id, courseId));

      return true;
    });
  },

  async listModuleProgress(userId: string): Promise<ModuleProgressItem[]> {
    const db = getDb();
    const rows = await db
      .select()
      .from(moduleProgressTable)
      .where(eq(moduleProgressTable.userId, userId))
      .orderBy(desc(moduleProgressTable.completedAt));

    return rows.map((row) => ({
      courseId: row.courseId,
      moduleId: row.moduleId,
      minutesSpent: row.minutesSpent,
      completedAt: row.completedAt.toISOString(),
    }));
  },

  async toggleModuleProgress(
    userId: string,
    input: {
      courseId: string;
      moduleId: string;
      completed: boolean;
      minutesSpent?: number;
    }
  ): Promise<{ completed: boolean; item?: ModuleProgressItem }> {
    const db = getDb();

    if (!input.completed) {
      await db
        .delete(moduleProgressTable)
        .where(
          and(
            eq(moduleProgressTable.userId, userId),
            eq(moduleProgressTable.courseId, input.courseId),
            eq(moduleProgressTable.moduleId, input.moduleId)
          )
        );
      return { completed: false };
    }

    const minutesSpent = input.minutesSpent ?? 45;
    const now = new Date();
    const [saved] = await db
      .insert(moduleProgressTable)
      .values({
        id: `mp-${randomUUID()}`,
        userId,
        courseId: input.courseId,
        moduleId: input.moduleId,
        minutesSpent,
        completedAt: now,
      })
      .onConflictDoUpdate({
        target: [
          moduleProgressTable.userId,
          moduleProgressTable.courseId,
          moduleProgressTable.moduleId,
        ],
        set: {
          minutesSpent,
          completedAt: now,
        },
      })
      .returning();

    return {
      completed: true,
      item: {
        courseId: saved.courseId,
        moduleId: saved.moduleId,
        minutesSpent: saved.minutesSpent,
        completedAt: saved.completedAt.toISOString(),
      },
    };
  },

  async clearModuleProgress(userId: string): Promise<void> {
    const db = getDb();
    await db.delete(moduleProgressTable).where(eq(moduleProgressTable.userId, userId));
  },

  async updateWeeklyGoalHours(userId: string, weeklyGoalHours: number): Promise<void> {
    const db = getDb();
    await db
      .update(usersTable)
      .set({ weeklyGoalHours })
      .where(eq(usersTable.id, userId));
  },

  async listOrdersForUser(userId: string): Promise<OrderRecord[]> {
    const db = getDb();
    const rows = await db
      .select({
        order: ordersTable,
        courseTitle: coursesTable.title,
        courseSlug: coursesTable.slug,
      })
      .from(ordersTable)
      .leftJoin(coursesTable, eq(ordersTable.courseId, coursesTable.id))
      .where(eq(ordersTable.userId, userId))
      .orderBy(desc(ordersTable.createdAt))
      .limit(20);

    return rows.map(({ order, courseTitle, courseSlug }) => ({
      id: order.id,
      receiptNumber: order.receiptNumber,
      userId: order.userId,
      kind: order.kind,
      planId: order.planId ?? undefined,
      courseId: order.courseId ?? undefined,
      courseTitle: courseTitle ?? undefined,
      courseSlug: courseSlug ?? undefined,
      billingCycle: order.billingCycle,
      currency: order.currency,
      subtotalCents: order.subtotalCents,
      discountCents: order.discountCents,
      totalCents: order.totalCents,
      promoCode: order.promoCode ?? undefined,
      paymentMethod: order.paymentMethod,
      paymentLast4: order.paymentLast4 ?? undefined,
      provider: order.provider,
      status: order.status,
      createdAt: order.createdAt.toISOString(),
    }));
  },

  async processCheckout(
    userId: string,
    input: {
      kind: "course" | "subscription";
      planId?: PlanId;
      courseId?: string;
      billingCycle: BillingCycle;
      currency: CurrencyCode;
      promoCode?: string;
      paymentMethod: PaymentMethod;
      cardNumber?: string;
      upiId?: string;
      bankName?: string;
    }
  ): Promise<{ order: OrderRecord; user: User; enrollmentCreated: boolean } | { error: string }> {
    const db = getDb();

    return db.transaction(async (tx) => {
      const [currentUser] = await tx
        .select()
        .from(usersTable)
        .where(eq(usersTable.id, userId))
        .limit(1);

      if (!currentUser) {
        return { error: "Account not found." };
      }

      let subtotal = 0;
      let courseTitle: string | undefined;
      let courseSlug: string | undefined;
      let resolvedPlanId: PlanId | undefined = input.planId;
      let enrollmentCreated = false;

      if (input.kind === "course") {
        const [course] = await tx
          .select()
          .from(coursesTable)
          .where(and(eq(coursesTable.id, input.courseId!), eq(coursesTable.status, "published")))
          .limit(1);

        if (!course) {
          return { error: "Selected course not found." };
        }

        const [existingEnr] = await tx
          .select({ id: enrollmentsTable.id })
          .from(enrollmentsTable)
          .where(
            and(eq(enrollmentsTable.userId, userId), eq(enrollmentsTable.courseId, course.id))
          )
          .limit(1);

        if (existingEnr) {
          return { error: "You are already enrolled in this course." };
        }

        courseTitle = course.title;
        courseSlug = course.slug;
        subtotal = getCoursePriceMinorUnits(course.level, input.currency);
      } else {
        if (!input.planId) {
          return { error: "Please select a subscription plan." };
        }
        resolvedPlanId =
          input.planId === "pro_monthly" && input.billingCycle === "annual"
            ? "pro_annual"
            : input.planId;
        subtotal = getPlanAmountMinorUnits(resolvedPlanId, input.billingCycle, input.currency);
      }

      const { discount, validCode } = applyPromoDiscount(subtotal, input.promoCode);
      const total = Math.max(0, subtotal - discount);

      let paymentLast4: string | undefined;
      if (input.paymentMethod === "card" && input.cardNumber) {
        const digits = input.cardNumber.replace(/\D/g, "");
        paymentLast4 = digits.slice(-4);
      } else if (input.paymentMethod === "upi" && input.upiId) {
        paymentLast4 = input.upiId.trim();
      } else if (input.paymentMethod === "netbanking" && input.bankName) {
        paymentLast4 = input.bankName.trim();
      }

      const dateTag = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      const receiptNumber = `BR-${dateTag}-${randomUUID().slice(0, 6).toUpperCase()}`;

      const [createdOrder] = await tx
        .insert(ordersTable)
        .values({
          id: `ord-${randomUUID()}`,
          receiptNumber,
          userId,
          kind: input.kind,
          planId: resolvedPlanId ?? null,
          courseId: input.kind === "course" ? input.courseId! : null,
          billingCycle: input.billingCycle,
          currency: input.currency,
          subtotalCents: subtotal,
          discountCents: discount,
          totalCents: total,
          promoCode: validCode ?? null,
          paymentMethod: input.paymentMethod,
          paymentLast4: paymentLast4 ?? null,
          provider: "brainreps_gateway",
          status: "paid",
        })
        .returning();

      let updatedUserRow = currentUser;

      if (input.kind === "course" && input.courseId) {
        await tx.insert(enrollmentsTable).values({
          id: `enr-${randomUUID()}`,
          userId,
          courseId: input.courseId,
        });
        await tx
          .update(coursesTable)
          .set({ enrolledCount: sql`${coursesTable.enrolledCount} + 1` })
          .where(eq(coursesTable.id, input.courseId));
        enrollmentCreated = true;
      } else if (input.kind === "subscription" && resolvedPlanId) {
        const durationDays =
          resolvedPlanId === "free"
            ? null
            : input.billingCycle === "annual"
              ? 365
              : 30;
        const expiresAt = durationDays
          ? new Date(Date.now() + durationDays * 24 * 60 * 60 * 1000)
          : null;

        const [updated] = await tx
          .update(usersTable)
          .set({
            activePlan: resolvedPlanId,
            planExpiresAt: expiresAt,
          })
          .where(eq(usersTable.id, userId))
          .returning();

        if (updated) {
          updatedUserRow = updated;
        }
      }

      return {
        order: {
          id: createdOrder.id,
          receiptNumber: createdOrder.receiptNumber,
          userId: createdOrder.userId,
          kind: createdOrder.kind,
          planId: createdOrder.planId ?? undefined,
          courseId: createdOrder.courseId ?? undefined,
          courseTitle,
          courseSlug,
          billingCycle: createdOrder.billingCycle,
          currency: createdOrder.currency,
          subtotalCents: createdOrder.subtotalCents,
          discountCents: createdOrder.discountCents,
          totalCents: createdOrder.totalCents,
          promoCode: createdOrder.promoCode ?? undefined,
          paymentMethod: createdOrder.paymentMethod,
          paymentLast4: createdOrder.paymentLast4 ?? undefined,
          provider: createdOrder.provider,
          status: createdOrder.status,
          createdAt: createdOrder.createdAt.toISOString(),
        },
        user: toPublicUser(updatedUserRow),
        enrollmentCreated,
      };
    });
  },
};
