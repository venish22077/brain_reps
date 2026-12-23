import { existsSync } from "node:fs";
import { defineConfig } from "drizzle-kit";

if (existsSync(".env.local")) {
  process.loadEnvFile(".env.local");
}

if (!process.env.DATABASE_URL) {
  throw new Error("DATABASE_URL is not set. Add your Railway PostgreSQL URL to .env.local.");
}

export default defineConfig({
  schema: "./src/server/db/schema.ts",
  out: "./drizzle",
  dialect: "postgresql",
  tablesFilter: [
    "categories",
    "courses",
    "users",
    "sessions",
    "enrollments",
    "orders",
    "module_progress",
  ],
  dbCredentials: {
    url: process.env.DATABASE_URL,
  },
});
