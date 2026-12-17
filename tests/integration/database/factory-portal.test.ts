import { sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { requireTestDatabaseUrl } from "@/config/env";
import { createDrizzleClient, type PackntryDatabase } from "@/server/db/client";
import { createManagedPool } from "@/server/db/pool";
import type { Pool } from "pg";

let pool: Pool | undefined;
let db: PackntryDatabase;

describe("PostgreSQL Phase 07 Factory Schema Integration", () => {
  beforeAll(async () => {
    const testUrl = requireTestDatabaseUrl();
    pool = createManagedPool(testUrl);
    db = createDrizzleClient(pool);
    await pool.query("SELECT 1");
  });

  afterAll(async () => {
    if (pool) {
      await pool.end();
    }
  });

  it("verifies all Phase 07 factory and approval tables exist", async () => {
    const res = await db.execute(sql`
      SELECT table_schema || '.' || table_name AS full_name
      FROM information_schema.tables
      WHERE table_schema = 'manufacturing'
        AND table_name IN (
          'factory_profiles', 'factory_departments', 'factory_employees',
          'approval_policies', 'approval_requests', 'approval_decisions'
        )
      ORDER BY full_name
    `);
    const names = res.rows.map((r) => (r as { full_name: string }).full_name);
    expect(names).toEqual([
      "manufacturing.approval_decisions",
      "manufacturing.approval_policies",
      "manufacturing.approval_requests",
      "manufacturing.factory_departments",
      "manufacturing.factory_employees",
      "manufacturing.factory_profiles",
    ]);
  });
});
