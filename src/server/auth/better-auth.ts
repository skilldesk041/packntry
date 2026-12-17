import "server-only";
import crypto from "node:crypto";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { getPublicAppUrl } from "@/config/app";
import { getServerEnv, requireAuthSecret } from "@/config/env";
import { getDb } from "@/server/db/client";
import { accounts, sessions, twoFactors, users, verifications } from "@/server/db/schema";
import { recordSecurityEvent } from "@/server/auth/audit";
import { sendTransactionalAuthEmail } from "@/server/auth/email";

function createBetterAuthInstance() {
  const env = getServerEnv();
  const secret = requireAuthSecret();
  const baseURL = env.BETTER_AUTH_URL ?? getPublicAppUrl();
  const db = getDb();

  return betterAuth({
    appName: env.NEXT_PUBLIC_APP_NAME,
    baseURL,
    secret,
    trustedOrigins: [baseURL],
    database: drizzleAdapter(db, {
      provider: "pg",
      schema: {
        user: users,
        session: sessions,
        account: accounts,
        verification: verifications,
        twoFactor: twoFactors,
      },
    }),
    user: {
      modelName: "users",
      fields: {
        name: "displayName",
      },
    },
    session: {
      expiresIn: env.AUTH_SESSION_MAX_AGE_SECONDS,
      updateAge: 60 * 60 * 24, // Refresh session at most once every 24h (avoid per-request writes)
      cookieCache: {
        enabled: false, // Always validate against authoritative DB session state
      },
    },
    emailAndPassword: {
      enabled: true,
      requireEmailVerification: true,
      minPasswordLength: 10,
      maxPasswordLength: 128,
      sendResetPassword: async ({ user }) => {
        await sendTransactionalAuthEmail({
          to: user.email,
          subject: "Packntry Password Recovery",
          actionType: "password_reset",
        });
      },
    },
    emailVerification: {
      sendOnSignUp: true,
      autoSignInAfterVerification: false,
      sendVerificationEmail: async ({ user }) => {
        await sendTransactionalAuthEmail({
          to: user.email,
          subject: "Verify your Packntry email address",
          actionType: "email_verification",
        });
      },
    },
    rateLimit: {
      enabled: true,
      window: Math.floor(env.RATE_LIMIT_WINDOW_MS / 1000),
      max: env.RATE_LIMIT_MAX_ATTEMPTS,
    },
    advanced: {
      useSecureCookies: env.NODE_ENV === "production",
      database: {
        generateId: () => crypto.randomUUID(),
      },
    },
    databaseHooks: {
      user: {
        create: {
          before: async (user) => {
            const normalizedEmail = user.email.trim().toLowerCase();
            return {
              data: {
                ...user,
                email: user.email.trim(),
                emailNormalized: normalizedEmail,
                displayName: user.name?.trim() || normalizedEmail,
                status: "pending",
              },
            };
          },
          after: async (user) => {
            await recordSecurityEvent({
              eventType: "auth.user.registered",
              actorUserId: user.id,
              targetId: user.id,
              outcome: "success",
            });
          },
        },
      },
      session: {
        create: {
          after: async (session) => {
            await recordSecurityEvent({
              eventType: "auth.session.created",
              actorUserId: session.userId,
              targetId: session.id,
              outcome: "success",
              ipAddress: session.ipAddress ?? null,
              userAgent: session.userAgent ?? null,
            });
          },
        },
      },
    },
    plugins: [
      twoFactor({
        issuer: env.NEXT_PUBLIC_APP_NAME,
      }),
      nextCookies(),
    ],
  });
}

type BetterAuthInstance = ReturnType<typeof createBetterAuthInstance>;

let cachedAuth: BetterAuthInstance | null = null;

export function getAuth(): BetterAuthInstance {
  if (!cachedAuth) {
    cachedAuth = createBetterAuthInstance();
  }
  return cachedAuth;
}
