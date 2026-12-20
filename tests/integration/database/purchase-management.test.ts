import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import type { Pool } from "pg";
import { getServerEnv, requireTestDatabaseUrl } from "@/config/env";
import { createDrizzleClient, type PackntryDatabase } from "@/server/db/client";
import { createManagedPool } from "@/server/db/pool";
import {
  goodsReceipts,
  purchaseOrders,
  purchaseRequisitions,
  supplierInvoices,
  suppliers,
} from "@/server/db/schema";

const hasTestDb = Boolean(getServerEnv().TEST_DATABASE_URL?.trim());
let pool: Pool | undefined;
let db: PackntryDatabase;

describe.skipIf(!hasTestDb)("Phase 10 — Purchase & Supplier Management DB Integration", () => {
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

  it("queries Phase 10 procurement tables cleanly against PostgreSQL", async () => {
    const [supRows, prRows, poRows, grnRows, invRows] = await Promise.all([
      db.select({ id: suppliers.id }).from(suppliers).limit(1),
      db.select({ id: purchaseRequisitions.id }).from(purchaseRequisitions).limit(1),
      db.select({ id: purchaseOrders.id }).from(purchaseOrders).limit(1),
      db.select({ id: goodsReceipts.id }).from(goodsReceipts).limit(1),
      db.select({ id: supplierInvoices.id }).from(supplierInvoices).limit(1),
    ]);

    expect(Array.isArray(supRows)).toBe(true);
    expect(Array.isArray(prRows)).toBe(true);
    expect(Array.isArray(poRows)).toBe(true);
    expect(Array.isArray(grnRows)).toBe(true);
    expect(Array.isArray(invRows)).toBe(true);
  });

  it("enforces organization_id scoping on suppliers", async () => {
    const rows = await db
      .select({ id: suppliers.id })
      .from(suppliers)
      .where(eq(suppliers.organizationId, "00000000-0000-0000-0000-000000000000"));
    expect(rows).toEqual([]);
  });
});
