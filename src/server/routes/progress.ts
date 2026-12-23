import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { toggleModuleProgressSchema, weeklyGoalSchema } from "@/lib/validators";
import { catalogRepo } from "@/server/repositories/catalog-repo";
import { getSessionUser } from "@/server/middleware/session";

export const progressRoutes = new Hono()
  .get("/", async (c) => {
    const user = await getSessionUser(c);
    if (!user) {
      return c.json({ error: "Please sign in to view your learning progress." }, 401);
    }

    const items = await catalogRepo.listModuleProgress(user.id);
    return c.json({
      items,
      weeklyGoalHours: user.weeklyGoalHours ?? 6,
    });
  })
  .post("/toggle", zValidator("json", toggleModuleProgressSchema), async (c) => {
    const user = await getSessionUser(c);
    if (!user) {
      return c.json({ error: "Please sign in to save your progress." }, 401);
    }

    const body = c.req.valid("json");
    const result = await catalogRepo.toggleModuleProgress(user.id, body);
    return c.json(result);
  })
  .patch("/goal", zValidator("json", weeklyGoalSchema), async (c) => {
    const user = await getSessionUser(c);
    if (!user) {
      return c.json({ error: "Please sign in to update your weekly goal." }, 401);
    }

    const { weeklyGoalHours } = c.req.valid("json");
    await catalogRepo.updateWeeklyGoalHours(user.id, weeklyGoalHours);
    return c.json({ weeklyGoalHours });
  })
  .delete("/", async (c) => {
    const user = await getSessionUser(c);
    if (!user) {
      return c.json({ error: "Please sign in to reset your progress." }, 401);
    }

    await catalogRepo.clearModuleProgress(user.id);
    return c.json({ ok: true });
  });
