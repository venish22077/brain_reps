import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  real,
  text,
  timestamp,
  uniqueIndex,
} from "drizzle-orm/pg-core";
import type {
  BillingCycle,
  CourseLevel,
  CurrencyCode,
  PaymentMethod,
  PlanId,
  SyllabusModule,
  UserRole,
} from "@/lib/types";

export const categories = pgTable("categories", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  slug: text("slug").notNull().unique(),
  description: text("description").notNull(),
});

export const courses = pgTable(
  "courses",
  {
    id: text("id").primaryKey(),
    code: text("code").notNull(),
    slug: text("slug").notNull().unique(),
    title: text("title").notNull(),
    summary: text("summary").notNull(),
    description: text("description").notNull(),
    categoryId: text("category_id")
      .notNull()
      .references(() => categories.id, { onDelete: "restrict" }),
    level: text("level").$type<CourseLevel>().notNull(),
    credits: integer("credits").notNull(),
    instructorName: text("instructor_name").notNull(),
    instructorTitle: text("instructor_title").notNull(),
    durationLabel: text("duration_label").notNull(),
    lessonsCount: integer("lessons_count").notNull(),
    enrolledCount: integer("enrolled_count").notNull().default(0),
    rating: real("rating").notNull().default(4.8),
    accentGradient: text("accent_gradient").notNull(),
    thumbnailUrl: text("thumbnail_url"),
    isFeatured: boolean("is_featured").notNull().default(false),
    status: text("status").$type<"published" | "draft">().notNull().default("published"),
    outcomes: jsonb("outcomes").$type<string[]>().notNull(),
    syllabus: jsonb("syllabus").$type<SyllabusModule[]>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    index("courses_category_idx").on(table.categoryId),
    index("courses_status_idx").on(table.status),
  ]
);

export const users = pgTable("users", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  avatarUrl: text("avatar_url"),
  headline: text("headline"),
  bio: text("bio"),
  profileCompleted: boolean("profile_completed").notNull().default(false),
  role: text("role").$type<UserRole>().notNull().default("student"),
  major: text("major").notNull(),
  authProvider: text("auth_provider").$type<"email" | "google" | "guest">(),
  passwordHash: text("password_hash").notNull(),
  activePlan: text("active_plan").$type<PlanId>().notNull().default("free"),
  planExpiresAt: timestamp("plan_expires_at", { withTimezone: true }),
  weeklyGoalHours: integer("weekly_goal_hours").notNull().default(6),
  createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
});

export const sessions = pgTable(
  "sessions",
  {
    tokenHash: text("token_hash").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
    expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  },
  (table) => [index("sessions_user_idx").on(table.userId)]
);

export const enrollments = pgTable(
  "enrollments",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    courseId: text("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    enrolledAt: timestamp("enrolled_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("enrollments_user_course_unique").on(table.userId, table.courseId),
    index("enrollments_user_idx").on(table.userId),
  ]
);

export const orders = pgTable(
  "orders",
  {
    id: text("id").primaryKey(),
    receiptNumber: text("receipt_number").notNull().unique(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    kind: text("kind").$type<"course" | "subscription">().notNull(),
    planId: text("plan_id").$type<PlanId>(),
    courseId: text("course_id").references(() => courses.id, { onDelete: "set null" }),
    billingCycle: text("billing_cycle").$type<BillingCycle>().notNull(),
    currency: text("currency").$type<CurrencyCode>().notNull().default("USD"),
    subtotalCents: integer("subtotal_cents").notNull(),
    discountCents: integer("discount_cents").notNull().default(0),
    totalCents: integer("total_cents").notNull(),
    promoCode: text("promo_code"),
    paymentMethod: text("payment_method").$type<PaymentMethod>().notNull(),
    paymentLast4: text("payment_last4"),
    provider: text("provider").notNull().default("brainreps_gateway"),
    status: text("status").$type<"paid" | "failed">().notNull().default("paid"),
    createdAt: timestamp("created_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [index("orders_user_idx").on(table.userId)]
);

export const moduleProgress = pgTable(
  "module_progress",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    courseId: text("course_id")
      .notNull()
      .references(() => courses.id, { onDelete: "cascade" }),
    moduleId: text("module_id").notNull(),
    minutesSpent: integer("minutes_spent").notNull().default(45),
    completedAt: timestamp("completed_at", { withTimezone: true }).notNull().defaultNow(),
  },
  (table) => [
    uniqueIndex("module_progress_user_course_mod_unique").on(
      table.userId,
      table.courseId,
      table.moduleId
    ),
    index("module_progress_user_idx").on(table.userId),
  ]
);
