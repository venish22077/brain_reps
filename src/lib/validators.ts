import { z } from "zod";

export const courseLevelSchema = z.enum(["beginner", "intermediate", "advanced"]);

export const courseSortSchema = z.enum(["newest", "popular", "title"]);

export const courseListQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  category: z.string().trim().max(80).optional(),
  level: courseLevelSchema.optional(),
  sort: courseSortSchema.default("popular"),
  page: z.coerce.number().int().min(1).default(1),
  limit: z.coerce.number().int().min(1).max(24).default(6),
});

export const createEnrollmentSchema = z.object({
  courseId: z.string().trim().min(1, "Course ID is required"),
});

export const registerSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(80, "Full name is too long."),
  email: z.string().trim().email("Enter a valid email address.").max(120),
  password: z
    .string()
    .min(8, "Password must be at least 8 characters.")
    .max(128, "Password is too long."),
  major: z.string().trim().max(80).optional(),
});

export const loginSchema = z.object({
  email: z.string().trim().email("Enter a valid email address.").max(120),
  password: z.string().min(1, "Password is required.").max(128),
});

export const firebaseSessionSchema = z.object({
  idToken: z.string().trim().min(10, "Missing Firebase ID token."),
  name: z.string().trim().min(1).max(80).optional(),
  major: z.string().trim().max(80).optional(),
  intent: z.enum(["login", "register"]).optional(),
});

const safeAvatarSchema = z
  .string()
  .trim()
  .max(450_000, "Profile picture data is too large.")
  .refine(
    (val) =>
      val === "" ||
      /^https?:\/\/\S+$/i.test(val) ||
      /^data:image\/(png|jpe?g|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(val),
    "Enter a valid image URL (http/https) or upload an image file."
  );

export const updateProfileSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Full name must be at least 2 characters.")
    .max(80, "Full name is too long."),
  major: z
    .string()
    .trim()
    .min(1, "Please select your target career track.")
    .max(80, "Career track is too long."),
  avatarUrl: safeAvatarSchema.optional(),
  headline: z.string().trim().max(100, "Headline must be 100 characters or fewer.").optional(),
  bio: z.string().trim().max(280, "Bio must be 280 characters or fewer.").optional(),
});

export const checkoutSchema = z
  .object({
    kind: z.enum(["course", "subscription"]),
    planId: z.enum(["free", "pro_monthly", "pro_annual", "team"]).optional(),
    courseId: z.string().trim().min(1).optional(),
    billingCycle: z.enum(["monthly", "annual", "one_time"]),
    currency: z.enum(["USD", "INR"]).default("USD"),
    promoCode: z.string().trim().max(32).optional(),
    paymentMethod: z.enum(["card", "upi", "netbanking"]),
    cardholderName: z.string().trim().max(80).optional(),
    cardNumber: z.string().trim().max(25).optional(),
    cardExpiry: z.string().trim().max(7).optional(),
    cardCvc: z.string().trim().max(4).optional(),
    upiId: z.string().trim().max(80).optional(),
    bankName: z.string().trim().max(80).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.kind === "course" && !data.courseId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Course ID is required for course checkout.",
        path: ["courseId"],
      });
    }
    if (data.kind === "subscription" && !data.planId) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        message: "Plan ID is required for subscription checkout.",
        path: ["planId"],
      });
    }

    const isFree = data.kind === "subscription" && data.planId === "free";
    if (isFree) return;

    if (data.paymentMethod === "card") {
      const digits = (data.cardNumber ?? "").replace(/\D/g, "");
      if (digits.length < 13 || digits.length > 19) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Enter a valid 13–19 digit card number.",
          path: ["cardNumber"],
        });
      }
      if (!/^(0[1-9]|1[0-2])\/\d{2}$/.test(data.cardExpiry ?? "")) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Enter expiry as MM/YY.",
          path: ["cardExpiry"],
        });
      }
      if (!/^\d{3,4}$/.test(data.cardCvc ?? "")) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Enter a valid 3 or 4 digit CVC.",
          path: ["cardCvc"],
        });
      }
      if (!data.cardholderName || data.cardholderName.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Enter the cardholder's name.",
          path: ["cardholderName"],
        });
      }
    } else if (data.paymentMethod === "upi") {
      if (!/^[a-zA-Z0-9._-]{2,}@[a-zA-Z0-9]{2,}$/.test(data.upiId ?? "")) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Enter a valid UPI ID (e.g. name@okaxis).",
          path: ["upiId"],
        });
      }
    } else if (data.paymentMethod === "netbanking") {
      if (!data.bankName || data.bankName.trim().length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          message: "Select a bank to continue.",
          path: ["bankName"],
        });
      }
    }
  });

export const toggleModuleProgressSchema = z.object({
  courseId: z.string().trim().min(1),
  moduleId: z.string().trim().min(1),
  completed: z.boolean(),
  minutesSpent: z.number().int().min(5).max(360).optional(),
});

export const weeklyGoalSchema = z.object({
  weeklyGoalHours: z.number().int().min(1).max(40),
});
