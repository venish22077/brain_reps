import { Hono } from "hono";
import { HTTPException } from "hono/http-exception";
import { categoriesRoutes } from "./routes/categories";
import { coursesRoutes } from "./routes/courses";
import { authRoutes } from "./routes/auth";
import { enrollmentsRoutes } from "./routes/enrollments";
import { paymentsRoutes } from "./routes/payments";
import { progressRoutes } from "./routes/progress";

const app = new Hono()
  .basePath("/api/v1")
  .get("/health", (c) =>
    c.json({
      status: "ok",
      service: "brainreps-api",
      timestamp: new Date().toISOString(),
    })
  )
  .route("/categories", categoriesRoutes)
  .route("/courses", coursesRoutes)
  .route("/auth", authRoutes)
  .route("/enrollments", enrollmentsRoutes)
  .route("/payments", paymentsRoutes)
  .route("/progress", progressRoutes);

app.onError((err, c) => {
  if (err instanceof HTTPException) {
    return c.json({ error: err.message }, err.status);
  }
  console.error("[API Error]", err);
  return c.json({ error: "Internal server error" }, 500);
});

app.notFound((c) => c.json({ error: "Route not found" }, 404));

export { app };
export type AppType = typeof app;
