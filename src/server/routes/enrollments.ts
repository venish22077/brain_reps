import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { createEnrollmentSchema } from "@/lib/validators";
import { catalogRepo } from "@/server/repositories/catalog-repo";
import { getSessionUser } from "@/server/middleware/session";

export const enrollmentsRoutes = new Hono()
  .get("/me", async (c) => {
    const user = await getSessionUser(c);
    if (!user) {
      return c.json({ error: "Please sign in to view your enrolled courses." }, 401);
    }
    const items = await catalogRepo.listEnrollmentsForUser(user.id);
    return c.json({ items });
  })
  .post("/", zValidator("json", createEnrollmentSchema), async (c) => {
    const user = await getSessionUser(c);
    if (!user) {
      return c.json({ error: "Please sign in to enroll in this course." }, 401);
    }

    const { courseId } = c.req.valid("json");
    const result = await catalogRepo.enrollUserInCourse(user.id, courseId);

    if (!result) {
      return c.json({ error: "Course not found." }, 404);
    }

    return c.json(
      {
        enrollment: result.enrollment,
        created: result.created,
        message: result.created ? "Enrolled successfully!" : "You are already enrolled in this course.",
      },
      result.created ? 201 : 200
    );
  })
  .delete("/:courseId", async (c) => {
    const user = await getSessionUser(c);
    if (!user) {
      return c.json({ error: "Please sign in first." }, 401);
    }

    const courseId = c.req.param("courseId");
    const removed = await catalogRepo.unenrollUserFromCourse(user.id, courseId);

    if (!removed) {
      return c.json({ error: "Enrollment not found." }, 404);
    }

    return c.json({ ok: true });
  });
