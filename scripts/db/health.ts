import { Pool } from "pg";

async function main(): Promise<void> {
  const url = process.env.DATABASE_URL?.trim();
  if (!url) {
    console.error(
      "BLOCKED: DATABASE_URL is not configured. Database connectivity cannot be verified."
    );
    process.exit(1);
  }

  const pool = new Pool({
    connectionString: url,
    max: 1,
    connectionTimeoutMillis: Number(process.env.DB_CONNECTION_TIMEOUT_MS || 5000),
  });

  try {
    const startedAt = performance.now();
    await pool.query("SELECT 1");
    const latencyMs = Math.round(performance.now() - startedAt);
    console.info(`OK: PostgreSQL reachable (latency=${latencyMs}ms).`);
  } catch (error) {
    console.error(
      `ERROR: PostgreSQL connection failed (${error instanceof Error ? error.name : "UnknownError"}).`
    );
    process.exit(1);
  } finally {
    await pool.end();
  }
}

void main();
