import "server-only";
import { createHmac, randomBytes, timingSafeEqual } from "crypto";
import { and, eq, gt, sql } from "drizzle-orm";
import { getServerEnv, requireAuthSecret } from "@/config/env";
import type { AuthenticatedContext } from "@/server/auth/guards";
import { getDb } from "@/server/db/client";
import { sessions, users } from "@/server/db/schema";
import { AuthenticationError, AuthorizationError } from "@/server/errors";

export const FIREBASE_SESSION_COOKIE = "packntry_fb_session";

function signToken(token: string): string {
  const secret = requireAuthSecret();
  const sig = createHmac("sha256", secret).update(token).digest("hex");
  return `${token}.${sig}`;
}

export function verifySignedSessionCookie(cookieValue: string): string | null {
  const dotIdx = cookieValue.lastIndexOf(".");
  if (dotIdx <= 0) return null;
  const token = cookieValue.slice(0, dotIdx);
  const sig = cookieValue.slice(dotIdx + 1);
  if (!token || !sig) return null;

  try {
    const secret = requireAuthSecret();
    const expected = createHmac("sha256", secret).update(token).digest("hex");
    const sigBuf = Buffer.from(sig, "utf8");
    const expBuf = Buffer.from(expected, "utf8");
    if (sigBuf.length !== expBuf.length) return null;
    return timingSafeEqual(sigBuf, expBuf) ? token : null;
  } catch {
    return null;
  }
}

function parseCookieHeader(cookieHeader: string | null, name: string): string | null {
  if (!cookieHeader) return null;
  const parts = cookieHeader.split(";");
  for (const part of parts) {
    const eqIdx = part.indexOf("=");
    if (eqIdx === -1) continue;
    const key = part.slice(0, eqIdx).trim();
    if (key === name) {
      return decodeURIComponent(part.slice(eqIdx + 1).trim());
    }
  }
  return null;
}

interface FirebaseLookupUser {
  email?: string;
  emailVerified?: boolean;
  displayName?: string;
}

export async function verifyFirebaseIdToken(idToken: string): Promise<{
  email: string;
  emailVerified: boolean;
  displayName: string | null;
}> {
  const env = getServerEnv();
  const apiKey = env.NEXT_PUBLIC_FIREBASE_API_KEY;
  if (!apiKey) {
    throw new AuthenticationError("Firebase API key is not configured on the server.");
  }

  const response = await fetch(
    `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(apiKey)}`,
    {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ idToken }),
      cache: "no-store",
    }
  );

  if (!response.ok) {
    throw new AuthenticationError("Invalid or expired Firebase authentication token.");
  }

  const data = (await response.json()) as { users?: FirebaseLookupUser[] };
  const fbUser = data.users?.[0];
  if (!fbUser?.email) {
    throw new AuthenticationError("Firebase account does not contain a valid email address.");
  }

  return {
    email: fbUser.email.trim(),
    emailVerified: Boolean(fbUser.emailVerified),
    displayName: fbUser.displayName?.trim() || null,
  };
}

export async function createFirebaseDatabaseSession(params: {
  idToken: string;
  ipAddress?: string | null;
  userAgent?: string | null;
}): Promise<{
  signedCookieValue: string;
  emailVerified: boolean;
  expiresAt: Date;
}> {
  const fbUser = await verifyFirebaseIdToken(params.idToken);
  const emailNormalized = fbUser.email.toLowerCase();
  const db = getDb();

  const [existing] = await db
    .select({
      id: users.id,
      status: users.status,
      emailVerified: users.emailVerified,
      displayName: users.displayName,
    })
    .from(users)
    .where(eq(users.emailNormalized, emailNormalized))
    .limit(1);

  let userId: string;
  let emailVerified = fbUser.emailVerified;

  if (existing) {
    if (existing.status === "suspended" || existing.status === "deactivated") {
      throw new AuthorizationError("This account is suspended or deactivated.");
    }
    userId = existing.id;
    emailVerified = existing.emailVerified || fbUser.emailVerified;
    await db
      .update(users)
      .set({
        status: "active",
        emailVerified,
        displayName: existing.displayName ?? fbUser.displayName,
        updatedAt: new Date(),
      })
      .where(eq(users.id, userId));
  } else {
    const [inserted] = await db
      .insert(users)
      .values({
        email: fbUser.email,
        emailNormalized,
        displayName: fbUser.displayName,
        emailVerified: fbUser.emailVerified,
        status: "active",
      })
      .returning({ id: users.id });
    if (!inserted) {
      throw new AuthenticationError("Unable to provision user record.");
    }
    userId = inserted.id;
  }

  const env = getServerEnv();
  const token = randomBytes(32).toString("hex");
  const expiresAt = new Date(Date.now() + env.AUTH_SESSION_MAX_AGE_SECONDS * 1000);

  await db.insert(sessions).values({
    token,
    userId,
    expiresAt,
    ipAddress: params.ipAddress ?? null,
    userAgent: params.userAgent ?? null,
  });

  return {
    signedCookieValue: signToken(token),
    emailVerified,
    expiresAt,
  };
}

export async function getFirebaseSessionFromHeaders(
  requestHeaders: Headers
): Promise<AuthenticatedContext | null> {
  const rawCookie = parseCookieHeader(requestHeaders.get("cookie"), FIREBASE_SESSION_COOKIE);
  if (!rawCookie) return null;

  const token = verifySignedSessionCookie(rawCookie);
  if (!token) return null;

  try {
    const db = getDb();
    const [row] = await db
      .select({
        sessionId: sessions.id,
        userId: users.id,
        email: users.email,
        displayName: users.displayName,
        emailVerified: users.emailVerified,
        twoFactorEnabled: users.twoFactorEnabled,
        status: users.status,
      })
      .from(sessions)
      .innerJoin(users, eq(sessions.userId, users.id))
      .where(and(eq(sessions.token, token), gt(sessions.expiresAt, sql`now()`)))
      .limit(1);

    if (!row || row.status === "suspended" || row.status === "deactivated") {
      return null;
    }

    return { ...row, provider: "firebase" };
  } catch {
    return null;
  }
}

export async function revokeFirebaseSessionFromHeaders(requestHeaders: Headers): Promise<void> {
  const rawCookie = parseCookieHeader(requestHeaders.get("cookie"), FIREBASE_SESSION_COOKIE);
  if (!rawCookie) return;
  const token = verifySignedSessionCookie(rawCookie);
  if (!token) return;
  try {
    const db = getDb();
    await db.delete(sessions).where(eq(sessions.token, token));
  } catch {
    // ignore cleanup errors
  }
}
