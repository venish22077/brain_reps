import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import type { Context } from "hono";
import { catalogRepo } from "@/server/repositories/catalog-repo";
import type { User } from "@/lib/types";

export const SESSION_COOKIE_NAME = "cm_session";

export async function getSessionUser(c: Context): Promise<User | null> {
  const token = getCookie(c, SESSION_COOKIE_NAME);
  if (!token) return null;
  return catalogRepo.getUserBySessionToken(token);
}

export async function createSessionCookie(c: Context, userId: string): Promise<void> {
  const token = await catalogRepo.createSession(userId);
  const forwardedProto = c.req.header("x-forwarded-proto");
  const isHttps = forwardedProto === "https" || c.req.url.startsWith("https://");

  setCookie(c, SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "Lax",
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
}

export async function revokeSessionCookie(c: Context): Promise<void> {
  const token = getCookie(c, SESSION_COOKIE_NAME);
  deleteCookie(c, SESSION_COOKIE_NAME, { path: "/" });
  if (token) {
    // Delete session row asynchronously so logout responds immediately once the cookie is cleared
    void catalogRepo.revokeSessionToken(token).catch(() => {});
  }
}
