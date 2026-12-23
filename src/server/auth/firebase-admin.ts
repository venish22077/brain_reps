import { createRemoteJWKSet, jwtVerify, type JWTPayload } from "jose";

export interface VerifiedFirebaseToken extends JWTPayload {
  uid: string;
  email?: string;
  name?: string;
  picture?: string;
  firebase?: {
    sign_in_provider?: string;
    [key: string]: unknown;
  };
}

const FIREBASE_JWKS_URL = new URL(
  "https://www.googleapis.com/service_accounts/v1/jwk/securetoken@system.gserviceaccount.com"
);

const firebaseJwks = createRemoteJWKSet(FIREBASE_JWKS_URL);

function getFirebaseProjectId(): string | undefined {
  return (
    process.env.FIREBASE_PROJECT_ID?.trim() ||
    process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID?.trim() ||
    undefined
  );
}

export function isFirebaseAdminConfigured(): boolean {
  return Boolean(getFirebaseProjectId());
}

/**
 * Verifies a Firebase Auth ID token using Google's official rotating JWKS keys
 * via WebCrypto-native `jose` (serverless- and Node/ESM-safe with zero CJS/ESM friction).
 */
export async function verifyFirebaseIdToken(
  idToken: string
): Promise<VerifiedFirebaseToken> {
  const projectId = getFirebaseProjectId();
  if (!projectId) {
    throw new Error(
      "Firebase project ID is not configured. Set FIREBASE_PROJECT_ID in .env.local or Vercel environment variables."
    );
  }

  const { payload } = await jwtVerify(idToken, firebaseJwks, {
    algorithms: ["RS256"],
    issuer: `https://securetoken.google.com/${projectId}`,
    audience: projectId,
  });

  if (typeof payload.sub !== "string" || payload.sub.length === 0) {
    throw new Error("Invalid Firebase token subject.");
  }

  const nowSeconds = Math.floor(Date.now() / 1000);
  if (typeof payload.auth_time === "number" && payload.auth_time > nowSeconds + 60) {
    throw new Error("Firebase token auth_time is in the future.");
  }

  const firebaseClaim =
    payload.firebase && typeof payload.firebase === "object"
      ? (payload.firebase as VerifiedFirebaseToken["firebase"])
      : undefined;

  return {
    ...payload,
    uid: payload.sub,
    email: typeof payload.email === "string" ? payload.email : undefined,
    name: typeof payload.name === "string" ? payload.name : undefined,
    picture: typeof payload.picture === "string" ? payload.picture : undefined,
    firebase: firebaseClaim,
  };
}
