export type CourseLevel = "beginner" | "intermediate" | "advanced";

export type UserRole = "student" | "instructor" | "admin";

export interface Category {
  id: string;
  name: string;
  slug: string;
  description: string;
}

export interface SyllabusModule {
  id: string;
  title: string;
  durationLabel: string;
  topics: string[];
}

export interface Course {
  id: string;
  code: string;
  slug: string;
  title: string;
  summary: string;
  description: string;
  categoryId: string;
  level: CourseLevel;
  credits: number;
  instructorName: string;
  instructorTitle: string;
  durationLabel: string;
  lessonsCount: number;
  enrolledCount: number;
  rating: number;
  accentGradient: string;
  thumbnailUrl?: string;
  isFeatured: boolean;
  status: "published" | "draft";
  outcomes: string[];
  syllabus: SyllabusModule[];
  createdAt: string;
}

export interface CourseWithMeta extends Course {
  category: Category;
  isEnrolled: boolean;
}

export type PlanId = "free" | "pro_monthly" | "pro_annual" | "team";
export type BillingCycle = "monthly" | "annual" | "one_time";
export type CurrencyCode = "USD" | "INR";
export type PaymentMethod = "card" | "upi" | "netbanking";

export interface User {
  id: string;
  name: string;
  email: string;
  avatarUrl?: string;
  headline?: string;
  bio?: string;
  profileCompleted?: boolean;
  role: UserRole;
  major: string;
  authProvider?: "email" | "google" | "guest";
  activePlan?: PlanId;
  planExpiresAt?: string;
  weeklyGoalHours?: number;
  createdAt: string;
}

export interface ModuleProgressItem {
  courseId: string;
  moduleId: string;
  minutesSpent: number;
  completedAt: string;
}

export interface OrderRecord {
  id: string;
  receiptNumber: string;
  userId: string;
  kind: "course" | "subscription";
  planId?: string;
  courseId?: string;
  courseTitle?: string;
  courseSlug?: string;
  billingCycle: BillingCycle;
  currency: CurrencyCode;
  subtotalCents: number;
  discountCents: number;
  totalCents: number;
  promoCode?: string;
  paymentMethod: PaymentMethod;
  paymentLast4?: string;
  provider: string;
  status: "paid" | "failed";
  createdAt: string;
}

export type SocialAuthProvider = "google";

export interface UserRecord extends User {
  passwordHash: string;
}

export interface SessionRecord {
  tokenHash: string;
  userId: string;
  createdAt: string;
  expiresAt: string;
}

export interface Enrollment {
  id: string;
  userId: string;
  courseId: string;
  enrolledAt: string;
}

export interface EnrolledCourseItem {
  enrollmentId: string;
  enrolledAt: string;
  course: CourseWithMeta;
}

export interface CourseListQuery {
  q?: string;
  category?: string;
  level?: CourseLevel;
  sort?: "newest" | "popular" | "title";
  page?: number;
  limit?: number;
}

export interface PaginatedCoursesResponse {
  items: CourseWithMeta[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  matchType?: "prefix" | "related";
}
