import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { seedCategories, seedCourses, type DatabaseState } from "@/server/data/store";
import { getDb, getPool } from "./index";
import { categories, courses, enrollments, users } from "./schema";

if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

async function seed() {
  const db = getDb();

  console.log(`Seeding ${seedCategories.length} categories...`);
  for (const cat of seedCategories) {
    await db
      .insert(categories)
      .values({
        id: cat.id,
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
      })
      .onConflictDoNothing();
  }

  console.log(`Seeding ${seedCourses.length} courses...`);
  for (const course of seedCourses) {
    await db
      .insert(courses)
      .values({
        id: course.id,
        code: course.code,
        slug: course.slug,
        title: course.title,
        summary: course.summary,
        description: course.description,
        categoryId: course.categoryId,
        level: course.level,
        credits: course.credits,
        instructorName: course.instructorName,
        instructorTitle: course.instructorTitle,
        durationLabel: course.durationLabel,
        lessonsCount: course.lessonsCount,
        enrolledCount: course.enrolledCount,
        rating: course.rating,
        accentGradient: course.accentGradient,
        thumbnailUrl: course.thumbnailUrl ?? null,
        isFeatured: course.isFeatured,
        status: course.status,
        outcomes: course.outcomes,
        syllabus: course.syllabus,
        createdAt: new Date(course.createdAt),
      })
      .onConflictDoNothing();
  }

  // Optionally migrate existing local users & enrollments from .data/store.json (idempotent)
  const storePath = path.join(process.cwd(), ".data", "store.json");
  if (existsSync(storePath)) {
    try {
      const raw = JSON.parse(readFileSync(storePath, "utf8")) as Partial<DatabaseState>;
      const validCourseIds = new Set(seedCourses.map((c) => c.id));
      const localUsers = Array.isArray(raw.users) ? raw.users : [];
      const localEnrollments = Array.isArray(raw.enrollments)
        ? raw.enrollments.filter((e) => validCourseIds.has(e.courseId))
        : [];

      if (localUsers.length > 0) {
        console.log(`Migrating ${localUsers.length} existing user(s) from .data/store.json...`);
        for (const u of localUsers) {
          await db
            .insert(users)
            .values({
              id: u.id,
              name: u.name,
              email: u.email.toLowerCase().trim(),
              avatarUrl: u.avatarUrl ?? null,
              headline: u.headline ?? null,
              bio: u.bio ?? null,
              profileCompleted: Boolean(u.profileCompleted),
              role: u.role,
              major: u.major,
              authProvider: u.authProvider ?? null,
              passwordHash: u.passwordHash,
              createdAt: new Date(u.createdAt),
            })
            .onConflictDoNothing();
        }
      }

      if (localEnrollments.length > 0) {
        console.log(
          `Migrating ${localEnrollments.length} existing enrollment(s) from .data/store.json...`
        );
        for (const e of localEnrollments) {
          await db
            .insert(enrollments)
            .values({
              id: e.id,
              userId: e.userId,
              courseId: e.courseId,
              enrolledAt: new Date(e.enrolledAt),
            })
            .onConflictDoNothing();
        }
      }
    } catch (err) {
      console.warn("Skipped migrating .data/store.json:", err);
    }
  }

  console.log("Database seed complete.");
}

seed()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    try {
      await getPool().end();
    } catch {
      // Ignore if pool was never initialized
    }
  });
