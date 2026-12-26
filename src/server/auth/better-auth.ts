import "server-only";
import crypto from "node:crypto";
import { drizzleAdapter } from "@better-auth/drizzle-adapter";
import { betterAuth } from "better-auth";
import { APIError, createAuthMiddleware } from "better-auth/api";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";
import { and, eq } from "drizzle-orm";
import { getPublicAppUrl } from "@/config/app";
import { getServerEnv, requireAuthSecret } from "@/config/env";
import { getDb } from "@/server/db/client";
import {
  accounts,
  roles,
  sessions,
  twoFactors,
  userPlatformRoles,
  users,
  verifications,
} from "@/server/db/schema";
import { recordSecurityEvent } from "@/server/auth/audit";
import {
  ADMIN_PIN_HEADER,
  getAdminLoginConfig,
  matchesAdminSecret,
} from "@/server/auth/admin-login";
import { ROLE_CODES } from "@/server/auth/constants";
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
    hooks: {
      before: createAuthMiddleware(async (ctx) => {
        if (ctx.path !== "/sign-in/email") return;

        const adminEmail = process.env.SUPER_ADMIN_EMAIL?.trim().toLowerCase();
        const email: unknown = ctx.body?.email;
        if (!adminEmail || typeof email !== "string" || email.trim().toLowerCase() !== adminEmail) {
          return;
        }

        const config = getAdminLoginConfig();
        const pin = ctx.headers?.get(ADMIN_PIN_HEADER);
        const password: unknown = ctx.body?.password;
        if (
          !config ||
          typeof password !== "string" ||
          !pin ||
          !matchesAdminSecret(pin, config.pin) ||
          !matchesAdminSecret(password, config.password)
        ) {
          throw new APIError("UNAUTHORIZED", { message: "Use the Super Admin sign-in page." });
        }

        const [admin] = await db
          .select({ id: users.id })
          .from(users)
          .innerJoin(userPlatformRoles, eq(userPlatformRoles.userId, users.id))
          .innerJoin(roles, eq(roles.id, userPlatformRoles.roleId))
          .where(
            and(
              eq(users.emailNormalized, config.email),
              eq(users.status, "active"),
              eq(users.emailVerified, true),
              eq(roles.code, ROLE_CODES.SUPER_ADMIN)
            )
          )
          .limit(1);
        if (!admin) {
          throw new APIError("FORBIDDEN", {
            message: "An active Super Admin account is required.",
          });
        }
      }),
    },
    trustedOrigins:
      env.NODE_ENV !== "production"
        ? [
            baseURL,
            "http://localhost:3000",
            "http://localhost:3001",
            "http://localhost:3002",
            "http://127.0.0.1:3000",
            "http://127.0.0.1:3001",
          ]
        : [baseURL],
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
      fields: {
        name: "displayName",
      },
      additionalFields: {
        emailNormalized: { type: "string", input: false, returned: false },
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
      afterEmailVerification: async (user) => {
        await db
          .update(users)
          .set({ status: "active", updatedAt: new Date() })
          .where(and(eq(users.id, user.id), eq(users.status, "pending")));
      },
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
                name: user.name?.trim() || normalizedEmail,
                emailNormalized: normalizedEmail,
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
