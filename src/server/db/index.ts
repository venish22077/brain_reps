import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import { Pool } from "pg";
import * as schema from "./schema";

type AppDatabase = NodePgDatabase<typeof schema>;

const globalForDb = globalThis as typeof globalThis & {
  __brainrepsPgPool?: Pool;
  __brainrepsDb?: AppDatabase;
};

function shouldUseSsl(connectionString: string): boolean {
  const lower = connectionString.toLowerCase();
  if (lower.includes("localhost") || lower.includes("127.0.0.1")) return false;
  if (lower.includes("railway.internal")) return false;
  if (lower.includes("sslmode=disable")) return false;
  return true;
}

export function isDatabaseConfigured(): boolean {
  return Boolean(process.env.DATABASE_URL?.trim());
}

export function getPool(): Pool {
  if (!globalForDb.__brainrepsPgPool) {
    const connectionString = process.env.DATABASE_URL?.trim();
    if (!connectionString) {
      throw new Error(
        "DATABASE_URL is not configured. Add your Railway PostgreSQL URL to .env.local (or Railway service variables)."
      );
    }

    globalForDb.__brainrepsPgPool = new Pool({
      connectionString,
      ssl: shouldUseSsl(connectionString) ? { rejectUnauthorized: false } : false,
      max: 10,
      idleTimeoutMillis: 30_000,
    });
  }
  return globalForDb.__brainrepsPgPool;
}

export function getDb(): AppDatabase {
  if (!globalForDb.__brainrepsDb) {
    globalForDb.__brainrepsDb = drizzle(getPool(), { schema });
  }
  return globalForDb.__brainrepsDb;
}
