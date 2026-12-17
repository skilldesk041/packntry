import "server-only";
import { z } from "zod";

const postgresUrlSchema = z
  .string()
  .url("Must be a valid PostgreSQL connection URL")
  .refine(
    (val) => val.startsWith("postgres://") || val.startsWith("postgresql://"),
    "Database URL must use postgres:// or postgresql:// scheme"
  );

const serverEnvSchema = z.object({
  NODE_ENV: z.enum(["development", "test", "production"]).default("development"),
  NEXT_PUBLIC_APP_URL: z
    .string()
    .url("NEXT_PUBLIC_APP_URL must be a valid URL when provided")
    .optional(),
  NEXT_PUBLIC_APP_NAME: z.string().min(1).default("Packntry"),
  NEXT_PUBLIC_DEFAULT_LOCALE: z.string().min(2).default("en-IN"),
  NEXT_PUBLIC_DEFAULT_CURRENCY: z.string().length(3).default("INR"),
  NEXT_PUBLIC_DISPLAY_TIMEZONE: z.string().min(1).default("Asia/Kolkata"),
  LOG_LEVEL: z.enum(["debug", "info", "warn", "error"]).default("info"),

  // Phase 02 — Server-only PostgreSQL configuration
  DATABASE_URL: postgresUrlSchema.optional(),
  DATABASE_MIGRATION_URL: postgresUrlSchema.optional(),
  TEST_DATABASE_URL: postgresUrlSchema.optional(),
  DB_POOL_MAX: z.coerce.number().int().min(1).max(100).default(5),
  DB_IDLE_TIMEOUT_MS: z.coerce.number().int().min(1000).max(300000).default(30000),
  DB_CONNECTION_TIMEOUT_MS: z.coerce.number().int().min(500).max(60000).default(5000),
  DB_STATEMENT_TIMEOUT_MS: z.coerce.number().int().min(500).max(120000).default(15000),
  DB_SSL_MODE: z.enum(["disable", "require", "verify-full"]).default("disable"),

  // Phase 03 — Server-only authentication & security configuration
  BETTER_AUTH_SECRET: z
    .string()
    .min(32, "BETTER_AUTH_SECRET must be at least 32 characters")
    .optional(),
  BETTER_AUTH_URL: z.string().url("BETTER_AUTH_URL must be a valid URL").optional(),
  AUTH_SESSION_MAX_AGE_SECONDS: z.coerce.number().int().min(300).max(2592000).default(604800),
  AUTH_ADMIN_SESSION_MAX_AGE_SECONDS: z.coerce.number().int().min(300).max(86400).default(28800),
  EMAIL_PROVIDER: z.enum(["unconfigured", "smtp", "resend"]).default("unconfigured"),
  EMAIL_FROM: z.string().email("EMAIL_FROM must be a valid email address").optional(),
  RATE_LIMIT_WINDOW_MS: z.coerce.number().int().min(1000).max(3600000).default(900000),
  RATE_LIMIT_MAX_ATTEMPTS: z.coerce.number().int().min(1).max(1000).default(10),

  // Firebase Client SDK Configuration (Public NEXT_PUBLIC_ variables)
  NEXT_PUBLIC_FIREBASE_API_KEY: z.string().min(1).optional(),
  NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN: z.string().min(1).optional(),
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: z.string().min(1).optional(),
  NEXT_PUBLIC_FIREBASE_STORAGE_BUCKET: z.string().min(1).optional(),
  NEXT_PUBLIC_FIREBASE_MESSAGING_SENDER_ID: z.string().min(1).optional(),
  NEXT_PUBLIC_FIREBASE_APP_ID: z.string().min(1).optional(),
  NEXT_PUBLIC_FIREBASE_MEASUREMENT_ID: z.string().min(1).optional(),
});

export type ServerEnv = z.infer<typeof serverEnvSchema>;

export class EnvValidationError extends Error {
  public readonly issues: readonly string[];

  constructor(issues: readonly string[]) {
    super(`Invalid server environment configuration:\n- ${issues.join("\n- ")}`);
    this.name = "EnvValidationError";
    this.issues = issues;
  }
}

export function parseServerEnv(rawEnv: Record<string, string | undefined>): ServerEnv {
  const normalized: Record<string, string | undefined> = { ...rawEnv };
  for (const [key, value] of Object.entries(normalized)) {
    if (typeof value === "string" && value.trim() === "") {
      normalized[key] = undefined;
    }
  }

  const parsed = serverEnvSchema.safeParse(normalized);
  if (!parsed.success) {
    const issues = parsed.error.issues.map(
      (issue) => `${issue.path.join(".") || "env"}: ${issue.message}`
    );
    throw new EnvValidationError(issues);
  }

  return parsed.data;
}

let cachedEnv: ServerEnv | null = null;

export function getServerEnv(): ServerEnv {
  if (!cachedEnv) {
    cachedEnv = parseServerEnv(process.env);
  }
  return cachedEnv;
}

export function resetServerEnvCache(): void {
  cachedEnv = null;
}

export function isProduction(): boolean {
  return getServerEnv().NODE_ENV === "production";
}

export function isTest(): boolean {
  return getServerEnv().NODE_ENV === "test";
}

export function isDevelopment(): boolean {
  return getServerEnv().NODE_ENV === "development";
}

/**
 * Validates and returns the runtime DATABASE_URL, or throws EnvValidationError if unset.
 */
export function requireDatabaseUrl(): string {
  const env = getServerEnv();
  if (!env.DATABASE_URL) {
    throw new EnvValidationError([
      "DATABASE_URL is required for database operations but is not configured.",
    ]);
  }
  return env.DATABASE_URL;
}

/**
 * Validates and returns TEST_DATABASE_URL, ensuring tests never target a non-test database.
 */
export function requireTestDatabaseUrl(): string {
  const env = getServerEnv();
  if (!env.TEST_DATABASE_URL) {
    throw new EnvValidationError([
      "TEST_DATABASE_URL is required for database tests but is not configured.",
    ]);
  }
  if (env.DATABASE_URL && env.TEST_DATABASE_URL === env.DATABASE_URL) {
    throw new EnvValidationError(["TEST_DATABASE_URL must not match runtime DATABASE_URL."]);
  }
  const parsed = new URL(env.TEST_DATABASE_URL);
  const dbName = parsed.pathname.replace(/^\//, "");
  if (dbName !== "packntry_test" && !dbName.endsWith("_test")) {
    throw new EnvValidationError([
      `TEST_DATABASE_URL database "${dbName}" must be an isolated test database (e.g. packntry_test).`,
    ]);
  }
  return env.TEST_DATABASE_URL;
}

/**
 * Validates and returns BETTER_AUTH_SECRET for runtime auth operations.
 * Rejects missing or weak secrets in production.
 */
export function requireAuthSecret(): string {
  const env = getServerEnv();
  if (!env.BETTER_AUTH_SECRET) {
    throw new EnvValidationError([
      "BETTER_AUTH_SECRET (minimum 32 characters) is required for authentication operations.",
    ]);
  }
  return env.BETTER_AUTH_SECRET;
}
