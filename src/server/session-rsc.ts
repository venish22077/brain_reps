import { cookies } from "next/headers";
import { SESSION_COOKIE_NAME } from "@/server/middleware/session";
import { catalogRepo } from "@/server/repositories/catalog-repo";
import type { User } from "@/lib/types";

export async function getServerSessionUser(): Promise<User | null> {
  const cookieStore = await cookies();
  const token = cookieStore.get(SESSION_COOKIE_NAME)?.value;
  if (!token) return null;
  return catalogRepo.getUserBySessionToken(token);
}
