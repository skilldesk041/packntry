import { sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { requireTestDatabaseUrl } from "@/config/env";
import { createDrizzleClient, type PackntryDatabase } from "@/server/db/client";
import { createManagedPool } from "@/server/db/pool";
import type { Pool } from "pg";

let pool: Pool | undefined;
let db: PackntryDatabase;

describe("PostgreSQL Phase 06 Super Admin Schema Integration", () => {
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

  it("verifies all Phase 06 Super Admin tables exist", async () => {
    const res = await db.execute(sql`
      SELECT table_schema || '.' || table_name AS full_name
      FROM information_schema.tables
      WHERE (table_schema = 'platform' AND table_name IN ('media_assets', 'integration_configs'))
      OR (table_schema = 'manufacturing' AND table_name IN (
        'enquiry_notes', 'enquiry_status_history', 'distributor_review_history'
      ))
      OR (table_schema = 'saas' AND table_name IN (
        'software_products', 'saas_plans', 'saas_coupons'
      ))
      ORDER BY full_name
    `);
    const names = res.rows.map((r) => (r as { full_name: string }).full_name);
    expect(names).toEqual([
      "manufacturing.distributor_review_history",
      "manufacturing.enquiry_notes",
      "manufacturing.enquiry_status_history",
      "platform.integration_configs",
      "platform.media_assets",
      "saas.saas_coupons",
      "saas.saas_plans",
      "saas.software_products",
    ]);
  });
});
