import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { courseListQuerySchema } from "@/lib/validators";
import { catalogRepo } from "@/server/repositories/catalog-repo";
import { getSessionUser } from "@/server/middleware/session";

export const coursesRoutes = new Hono()
  .get("/", zValidator("query", courseListQuerySchema), async (c) => {
    const query = c.req.valid("query");
    const user = await getSessionUser(c);
    const result = await catalogRepo.listCourses(query, user?.id);
    return c.json(result);
  })
  .get("/featured", async (c) => {
    const user = await getSessionUser(c);
    const items = await catalogRepo.listFeaturedCourses(user?.id);
    return c.json({ items });
  })
  .get("/:slug", async (c) => {
    const slug = c.req.param("slug");
    const user = await getSessionUser(c);
    const course = await catalogRepo.getCourseBySlug(slug, user?.id);

    if (!course) {
      return c.json({ error: "Course not found" }, 404);
    }

    return c.json({ course });
  });
