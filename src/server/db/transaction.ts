import "server-only";
import type { PackntryDatabase } from "@/server/db/client";
import { getDb } from "@/server/db/client";
import { recordQueryExecution } from "@/server/db/pool";

export type TransactionIsolationLevel = "read committed" | "repeatable read" | "serializable";

export type DatabaseTransaction = Parameters<Parameters<PackntryDatabase["transaction"]>[0]>[0];

export interface TransactionOptions {
  isolationLevel?: TransactionIsolationLevel;
  db?: PackntryDatabase;
}

/**
 * Executes a callback inside an atomic PostgreSQL transaction.
 * Automatically commits on success and rolls back on any thrown error.
 */
export async function withTransaction<T>(
  callback: (tx: DatabaseTransaction) => Promise<T>,
  options?: TransactionOptions
): Promise<T> {
  const db = options?.db ?? getDb();
  const startedAt = performance.now();
  let succeeded = false;

  try {
    const result = await db.transaction(callback, {
      isolationLevel: options?.isolationLevel ?? "read committed",
    });
    succeeded = true;
    return result;
  } finally {
    recordQueryExecution(performance.now() - startedAt, succeeded);
  }
}
