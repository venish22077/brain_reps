import { Hono } from "hono";
import { catalogRepo } from "@/server/repositories/catalog-repo";

export const categoriesRoutes = new Hono().get("/", async (c) => {
  const categories = await catalogRepo.listCategories();
  return c.json({ items: categories });
});
