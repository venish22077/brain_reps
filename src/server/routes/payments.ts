import { Hono } from "hono";
import { zValidator } from "@hono/zod-validator";
import { checkoutSchema } from "@/lib/validators";
import { catalogRepo } from "@/server/repositories/catalog-repo";
import { getSessionUser } from "@/server/middleware/session";

export const paymentsRoutes = new Hono()
  .get("/orders", async (c) => {
    const user = await getSessionUser(c);
    if (!user) {
      return c.json({ error: "Please sign in to view your billing history." }, 401);
    }

    const orders = await catalogRepo.listOrdersForUser(user.id);
    return c.json({
      orders,
      activePlan: user.activePlan ?? "free",
      planExpiresAt: user.planExpiresAt,
    });
  })
  .post("/checkout", zValidator("json", checkoutSchema), async (c) => {
    const user = await getSessionUser(c);
    if (!user) {
      return c.json({ error: "Please sign in before completing payment." }, 401);
    }

    const body = c.req.valid("json");
    const result = await catalogRepo.processCheckout(user.id, body);

    if ("error" in result) {
      return c.json({ error: result.error }, 400);
    }

    return c.json(
      {
        order: result.order,
        user: result.user,
        enrollmentCreated: result.enrollmentCreated,
        message:
          result.order.kind === "course"
            ? "Payment confirmed! Course unlocked and added to My Courses."
            : "Payment confirmed! Your BrainReps membership is now active.",
      },
      201
    );
  });
