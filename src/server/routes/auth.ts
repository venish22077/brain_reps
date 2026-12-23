import { randomBytes, timingSafeEqual } from "node:crypto";
import { Hono } from "hono";
import { getCookie, setCookie, deleteCookie } from "hono/cookie";
import { zValidator } from "@hono/zod-validator";
import {
  firebaseSessionSchema,
  loginSchema,
  registerSchema,
  updateProfileSchema,
} from "@/lib/validators";
import {
  isFirebaseAdminConfigured,
  verifyFirebaseIdToken,
} from "@/server/auth/firebase-admin";
import { catalogRepo } from "@/server/repositories/catalog-repo";
import {
  createSessionCookie,
  getSessionUser,
  revokeSessionCookie,
} from "@/server/middleware/session";

const OAUTH_STATE_COOKIE = "cm_oauth_state";
const OAUTH_NEXT_COOKIE = "cm_oauth_next";
const OAUTH_INTENT_COOKIE = "cm_oauth_intent";

function safeEqual(a: string, b: string): boolean {
  const bufA = Buffer.from(a);
  const bufB = Buffer.from(b);
  if (bufA.length !== bufB.length) return false;
  return timingSafeEqual(bufA, bufB);
}

function isGoogleDirectConfigured(): boolean {
  return Boolean(process.env.GOOGLE_CLIENT_ID && process.env.GOOGLE_CLIENT_SECRET);
}

function getBaseUrl(requestUrl: string): string {
  if (process.env.APP_URL) {
    return process.env.APP_URL.replace(/\/+$/, "");
  }
  const url = new URL(requestUrl);
  return url.origin;
}

function getSafeNextPath(nextRaw: string | undefined): string {
  if (!nextRaw || !nextRaw.startsWith("/") || nextRaw.startsWith("//")) {
    return "/";
  }
  return nextRaw;
}

async function exchangeGoogleCode(
  code: string,
  redirectUri: string
): Promise<{ email: string; name: string; avatarUrl?: string } | { error: string }> {
  const tokenRes = await fetch("https://oauth2.googleapis.com/token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: new URLSearchParams({
      code,
      client_id: process.env.GOOGLE_CLIENT_ID!,
      client_secret: process.env.GOOGLE_CLIENT_SECRET!,
      redirect_uri: redirectUri,
      grant_type: "authorization_code",
    }),
  });
  if (!tokenRes.ok) return { error: "Google token exchange failed." };
  const tokens = (await tokenRes.json()) as { access_token?: string };
  if (!tokens.access_token) return { error: "Missing Google access token." };

  const profileRes = await fetch("https://openidconnect.googleapis.com/v1/userinfo", {
    headers: { Authorization: `Bearer ${tokens.access_token}` },
  });
  if (!profileRes.ok) return { error: "Could not read Google profile." };
  const profile = (await profileRes.json()) as {
    email?: string;
    name?: string;
    picture?: string;
  };
  if (!profile.email) return { error: "Google account did not share an email address." };
  return {
    email: profile.email,
    name: profile.name || profile.email.split("@")[0] || "Learner",
    avatarUrl: profile.picture,
  };
}

export const authRoutes = new Hono()
  .get("/me", async (c) => {
    const user = await getSessionUser(c);
    if (!user) {
      return c.json({ user: null, enrolledCount: 0 });
    }
    const enrollments = await catalogRepo.listEnrollmentsForUser(user.id);
    return c.json({ user, enrolledCount: enrollments.length });
  })
  .get("/providers", (c) => {
    const firebaseReady = isFirebaseAdminConfigured();
    return c.json({
      firebase: firebaseReady,
      google: firebaseReady || isGoogleDirectConfigured(),
      guest: true,
    });
  })
  .post("/firebase", zValidator("json", firebaseSessionSchema), async (c) => {
    if (!isFirebaseAdminConfigured()) {
      return c.json(
        {
          error:
            "Firebase Admin is not configured. Set FIREBASE_PROJECT_ID, FIREBASE_CLIENT_EMAIL, and FIREBASE_PRIVATE_KEY in .env.local (see .env.example).",
          configured: false,
        },
        503
      );
    }

    const { idToken, name, major, intent } = c.req.valid("json");
    let decoded;
    try {
      decoded = await verifyFirebaseIdToken(idToken);
    } catch {
      return c.json({ error: "Invalid or expired Firebase authentication token." }, 401);
    }

    const signInProvider = decoded.firebase?.sign_in_provider ?? "";
    const provider: "email" | "google" | "guest" =
      signInProvider === "google.com"
        ? "google"
        : signInProvider === "anonymous"
          ? "guest"
          : "email";

    const syncResult = await catalogRepo.findOrCreateFirebaseUser({
      uid: decoded.uid,
      email: decoded.email,
      name: name ?? (typeof decoded.name === "string" ? decoded.name : undefined),
      avatarUrl: typeof decoded.picture === "string" ? decoded.picture : undefined,
      major,
      provider,
      rejectIfExists: intent === "register",
    });

    if ("error" in syncResult) {
      return c.json({ error: syncResult.error }, 409);
    }

    const { user, isNewUser } = syncResult;
    const isEmailSignup = intent === "register" && provider === "email";
    if (isEmailSignup) {
      return c.json({ user, enrolledCount: 0, isNewUser: true }, 201);
    }

    const [, enrollments] = await Promise.all([
      createSessionCookie(c, user.id),
      isNewUser ? Promise.resolve([]) : catalogRepo.listEnrollmentsForUser(user.id),
    ]);
    return c.json({ user, enrolledCount: enrollments.length, isNewUser });
  })
  .post("/guest", async (c) => {
    const { user, isNewUser } = await catalogRepo.createGuestUser();
    await createSessionCookie(c, user.id);
    return c.json({ user, enrolledCount: 0, isNewUser }, 201);
  })
  .get("/oauth/:provider", (c) => {
    const raw = c.req.param("provider");
    if (raw !== "google") {
      return c.json({ error: "Unsupported authentication provider." }, 404);
    }

    if (!isGoogleDirectConfigured()) {
      return c.json(
        {
          error:
            "Google Sign-In requires Firebase credentials (or GOOGLE_CLIENT_ID and GOOGLE_CLIENT_SECRET) in .env.local.",
          configured: false,
          provider: raw,
        },
        503
      );
    }

    const state = randomBytes(24).toString("base64url");
    const nextPath = getSafeNextPath(c.req.query("next"));
    const intent = c.req.query("intent") === "register" ? "register" : "login";
    const isHttps =
      c.req.header("x-forwarded-proto") === "https" || c.req.url.startsWith("https://");

    setCookie(c, OAUTH_STATE_COOKIE, state, {
      httpOnly: true,
      sameSite: "Lax",
      secure: isHttps,
      path: "/",
      maxAge: 600,
    });
    setCookie(c, OAUTH_NEXT_COOKIE, nextPath, {
      httpOnly: true,
      sameSite: "Lax",
      secure: isHttps,
      path: "/",
      maxAge: 600,
    });
    setCookie(c, OAUTH_INTENT_COOKIE, intent, {
      httpOnly: true,
      sameSite: "Lax",
      secure: isHttps,
      path: "/",
      maxAge: 600,
    });

    const redirectUri = `${getBaseUrl(c.req.url)}/api/v1/auth/callback/google`;
    const authParams = new URLSearchParams({
      client_id: process.env.GOOGLE_CLIENT_ID!,
      redirect_uri: redirectUri,
      response_type: "code",
      scope: "openid email profile",
      state,
      prompt: "select_account",
    });

    return c.redirect(`https://accounts.google.com/o/oauth2/v2/auth?${authParams.toString()}`, 302);
  })
  .get("/callback/:provider", async (c) => {
    const raw = c.req.param("provider");
    if (raw !== "google") {
      return c.redirect("/login?oauth_error=Unsupported%20provider", 302);
    }

    const code = c.req.query("code");
    const state = c.req.query("state");
    const savedState = getCookie(c, OAUTH_STATE_COOKIE);
    const nextPath = getSafeNextPath(getCookie(c, OAUTH_NEXT_COOKIE));
    const intent = getCookie(c, OAUTH_INTENT_COOKIE) === "register" ? "register" : "login";
    deleteCookie(c, OAUTH_STATE_COOKIE, { path: "/" });
    deleteCookie(c, OAUTH_NEXT_COOKIE, { path: "/" });
    deleteCookie(c, OAUTH_INTENT_COOKIE, { path: "/" });

    if (!isGoogleDirectConfigured()) {
      return c.redirect("/login?oauth_error=Google%20is%20not%20configured.", 302);
    }
    if (!code || !state || !savedState || !safeEqual(state, savedState)) {
      return c.redirect("/login?oauth_error=Invalid%20OAuth%20state.%20Please%20try%20again.", 302);
    }

    const redirectUri = `${getBaseUrl(c.req.url)}/api/v1/auth/callback/google`;
    const profile = await exchangeGoogleCode(code, redirectUri);
    if ("error" in profile) {
      return c.redirect(`/login?oauth_error=${encodeURIComponent(profile.error)}`, 302);
    }

    if (intent === "register" && (await catalogRepo.hasUserWithEmail(profile.email))) {
      return c.redirect(
        `/register?oauth_error=${encodeURIComponent("User already exists. Please sign in instead.")}`,
        302
      );
    }

    const { user } = await catalogRepo.findOrCreateSocialUser({
      email: profile.email,
      name: profile.name,
      provider: "google",
      avatarUrl: profile.avatarUrl,
    });
    await createSessionCookie(c, user.id);
    return c.redirect(nextPath, 302);
  })
  .post("/register", zValidator("json", registerSchema), async (c) => {
    const body = c.req.valid("json");
    const result = await catalogRepo.registerStudent({
      name: body.name,
      email: body.email,
      password: body.password,
      major: body.major,
    });

    if ("error" in result) {
      return c.json({ error: result.error }, 409);
    }

    return c.json({ user: result.user, enrolledCount: 0, isNewUser: true }, 201);
  })
  .post("/login", zValidator("json", loginSchema), async (c) => {
    const body = c.req.valid("json");
    const user = await catalogRepo.authenticateStudent(body.email, body.password);

    if (!user) {
      return c.json({ error: "Invalid email address or password." }, 401);
    }

    await createSessionCookie(c, user.id);
    const enrollments = await catalogRepo.listEnrollmentsForUser(user.id);
    return c.json({ user, enrolledCount: enrollments.length, isNewUser: false });
  })
  .patch("/profile", zValidator("json", updateProfileSchema), async (c) => {
    const sessionUser = await getSessionUser(c);
    if (!sessionUser) {
      return c.json({ error: "Please sign in to update your profile." }, 401);
    }

    const body = c.req.valid("json");
    const updated = await catalogRepo.updateUserProfile(sessionUser.id, body);
    if (!updated) {
      return c.json({ error: "Account not found." }, 404);
    }

    const enrollments = await catalogRepo.listEnrollmentsForUser(updated.id);
    return c.json({ user: updated, enrolledCount: enrollments.length });
  })
  .post("/logout", async (c) => {
    await revokeSessionCookie(c);
    return c.json({ ok: true });
  });
