import "server-only";
import { getServerEnv } from "@/config/env";
import { getDatabasePool, recordQueryExecution } from "@/server/db/pool";
import { logger } from "@/server/logger";

export type DatabaseHealthStatus = "not_configured" | "reachable" | "unavailable";

export interface DatabaseHealthResult {
  configured: boolean;
  status: DatabaseHealthStatus;
  latencyMs?: number;
}

/**
 * Executes a lightweight `SELECT 1` connectivity check with bounded timeout.
 * Never exposes connection strings, database usernames, or raw driver errors.
 */
export async function checkDatabaseHealth(): Promise<DatabaseHealthResult> {
  const env = getServerEnv();
  if (!env.DATABASE_URL) {
    return {
      configured: false,
      status: "not_configured",
    };
  }

  const startedAt = performance.now();
  try {
    const pool = getDatabasePool();
    await pool.query("SELECT 1");
    const latencyMs = Math.round(performance.now() - startedAt);
    recordQueryExecution(latencyMs, true);
    return {
      configured: true,
      status: "reachable",
      latencyMs,
    };
  } catch (error) {
    const latencyMs = Math.round(performance.now() - startedAt);
    recordQueryExecution(latencyMs, false);
    logger.warn("Database readiness check failed", {
      errorName: error instanceof Error ? error.name : "UnknownError",
    });
    return {
      configured: true,
      status: "unavailable",
    };
  }
}
