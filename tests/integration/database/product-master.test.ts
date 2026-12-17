import { sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { requireTestDatabaseUrl } from "@/config/env";
import { createDrizzleClient, type PackntryDatabase } from "@/server/db/client";
import { createManagedPool } from "@/server/db/pool";
import type { Pool } from "pg";

let pool: Pool | undefined;
let db: PackntryDatabase;

describe("PostgreSQL Phase 08 Product Master Schema Integration", () => {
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

  it("verifies all Phase 08 Product Master tables exist", async () => {
    const res = await db.execute(sql`
      SELECT table_schema || '.' || table_name AS full_name
      FROM information_schema.tables
      WHERE table_schema = 'manufacturing'
        AND table_name IN (
          'product_categories', 'measurement_units', 'tax_masters',
          'product_attributes', 'products', 'product_variants',
          'product_packaging', 'product_price_history'
        )
      ORDER BY full_name
    `);
    const names = res.rows.map((r) => (r as { full_name: string }).full_name);
    expect(names).toEqual([
      "manufacturing.measurement_units",
      "manufacturing.product_attributes",
      "manufacturing.product_categories",
      "manufacturing.product_packaging",
      "manufacturing.product_price_history",
      "manufacturing.product_variants",
      "manufacturing.products",
      "manufacturing.tax_masters",
    ]);
  });
});
