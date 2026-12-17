import "server-only";
import { Pool, type PoolConfig } from "pg";
import { getServerEnv, requireDatabaseUrl } from "@/config/env";
import { logger } from "@/server/logger";

export interface PoolMetricsSnapshot {
  totalQueries: number;
  failedQueries: number;
  slowQueries: number;
  poolTotalCount: number;
  poolIdleCount: number;
  poolWaitingCount: number;
}

const SLOW_QUERY_THRESHOLD_MS = 500;

const globalForDb = globalThis as unknown as {
  __packntryPgPool?: Pool;
  __packntryDbMetrics?: {
    totalQueries: number;
    failedQueries: number;
    slowQueries: number;
  };
};

function getMetricsStore() {
  if (!globalForDb.__packntryDbMetrics) {
    globalForDb.__packntryDbMetrics = {
      totalQueries: 0,
      failedQueries: 0,
      slowQueries: 0,
    };
  }
  return globalForDb.__packntryDbMetrics;
}

function normalizePostgresSslUrl(connectionString: string, sslDisabled: boolean): string {
  if (sslDisabled) return connectionString;
  try {
    const parsed = new URL(connectionString);
    const sslMode = parsed.searchParams.get("sslmode");
    const hasCompat = parsed.searchParams.has("uselibpqcompat");
    if (!hasCompat && (sslMode === "require" || sslMode === "prefer" || sslMode === "verify-ca")) {
      parsed.searchParams.set("sslmode", "verify-full");
      return parsed.toString();
    }
  } catch {
    // leave malformed or non-standard URLs untouched for pg to report
  }
  return connectionString;
}

export function buildPoolConfig(connectionString: string): PoolConfig {
  const env = getServerEnv();
  const sslDisabled = env.DB_SSL_MODE === "disable";
  const ssl = sslDisabled
    ? false
    : {
        rejectUnauthorized: env.DB_SSL_MODE === "verify-full",
      };

  return {
    connectionString: normalizePostgresSslUrl(connectionString, sslDisabled),
    max: env.DB_POOL_MAX,
    idleTimeoutMillis: env.DB_IDLE_TIMEOUT_MS,
    connectionTimeoutMillis: env.DB_CONNECTION_TIMEOUT_MS,
    statement_timeout: env.DB_STATEMENT_TIMEOUT_MS,
    ssl,
    application_name: env.NEXT_PUBLIC_APP_NAME,
  };
}

export function createManagedPool(connectionString: string): Pool {
  const pool = new Pool(buildPoolConfig(connectionString));

  pool.on("error", (err) => {
    logger.error("Unexpected idle PostgreSQL pool client error", {
      errorName: err.name,
    });
  });

  return pool;
}

/**
 * Returns the shared lazy-initialized PostgreSQL connection pool.
 * Safe across Next.js development hot reloads.
 */
export function getDatabasePool(): Pool {
  if (!globalForDb.__packntryPgPool) {
    const connectionString = requireDatabaseUrl();
    globalForDb.__packntryPgPool = createManagedPool(connectionString);
  }
  return globalForDb.__packntryPgPool;
}

export function recordQueryExecution(durationMs: number, succeeded: boolean): void {
  const metrics = getMetricsStore();
  metrics.totalQueries += 1;
  if (!succeeded) {
    metrics.failedQueries += 1;
  }
  if (durationMs >= SLOW_QUERY_THRESHOLD_MS) {
    metrics.slowQueries += 1;
    logger.warn("Slow database operation detected", {
      durationMs: Math.round(durationMs),
    });
  }
}

export function getPoolMetricsSnapshot(): PoolMetricsSnapshot {
  const metrics = getMetricsStore();
  const pool = globalForDb.__packntryPgPool;
  return {
    totalQueries: metrics.totalQueries,
    failedQueries: metrics.failedQueries,
    slowQueries: metrics.slowQueries,
    poolTotalCount: pool?.totalCount ?? 0,
    poolIdleCount: pool?.idleCount ?? 0,
    poolWaitingCount: pool?.waitingCount ?? 0,
  };
}

export async function closeDatabasePool(): Promise<void> {
  if (globalForDb.__packntryPgPool) {
    const pool = globalForDb.__packntryPgPool;
    globalForDb.__packntryPgPool = undefined;
    await pool.end();
  }
}
