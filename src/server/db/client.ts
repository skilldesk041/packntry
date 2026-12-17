import "server-only";
import { drizzle, type NodePgDatabase } from "drizzle-orm/node-postgres";
import type { Pool } from "pg";
import { getDatabasePool } from "@/server/db/pool";
import * as schema from "@/server/db/schema";

export type PackntryDatabase = NodePgDatabase<typeof schema>;

export function createDrizzleClient(pool: Pool): PackntryDatabase {
  return drizzle(pool, { schema });
}

let cachedDb: PackntryDatabase | null = null;

/**
 * Returns the shared Drizzle ORM database client.
 * Lazy-initialized so importing this module during static builds never opens a DB connection.
 */
export function getDb(): PackntryDatabase {
  if (!cachedDb) {
    cachedDb = createDrizzleClient(getDatabasePool());
  }
  return cachedDb;
}

export function resetCachedDb(): void {
  cachedDb = null;
}
