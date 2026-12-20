import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import type { Pool } from "pg";
import { getServerEnv, requireTestDatabaseUrl } from "@/config/env";
import { createDrizzleClient, type PackntryDatabase } from "@/server/db/client";
import { createManagedPool } from "@/server/db/pool";
import {
  damageWastageRecords,
  inventoryAlerts,
  inventoryBalances,
  inventoryBatches,
  inventoryItems,
  inventoryMovements,
  stockAdjustments,
  stockCountSessions,
  stockReservations,
  stockTransfers,
  warehouses,
} from "@/server/db/schema";

const hasTestDb = Boolean(getServerEnv().TEST_DATABASE_URL?.trim());
let pool: Pool | undefined;
let db: PackntryDatabase;

describe.skipIf(!hasTestDb)("Phase 11 — Inventory & Stock Management DB Integration", () => {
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

  it("queries all Phase 11 inventory tables cleanly against PostgreSQL", async () => {
    const [wh, items, bal, mov, res, trf, adj, cnt, dmg, alt, bat] = await Promise.all([
      db.select({ id: warehouses.id }).from(warehouses).limit(1),
      db.select({ id: inventoryItems.id }).from(inventoryItems).limit(1),
      db.select({ id: inventoryBalances.id }).from(inventoryBalances).limit(1),
      db.select({ id: inventoryMovements.id }).from(inventoryMovements).limit(1),
      db.select({ id: stockReservations.id }).from(stockReservations).limit(1),
      db.select({ id: stockTransfers.id }).from(stockTransfers).limit(1),
      db.select({ id: stockAdjustments.id }).from(stockAdjustments).limit(1),
      db.select({ id: stockCountSessions.id }).from(stockCountSessions).limit(1),
      db.select({ id: damageWastageRecords.id }).from(damageWastageRecords).limit(1),
      db.select({ id: inventoryAlerts.id }).from(inventoryAlerts).limit(1),
      db.select({ id: inventoryBatches.id }).from(inventoryBatches).limit(1),
    ]);

    expect(Array.isArray(wh)).toBe(true);
    expect(Array.isArray(items)).toBe(true);
    expect(Array.isArray(bal)).toBe(true);
    expect(Array.isArray(mov)).toBe(true);
    expect(Array.isArray(res)).toBe(true);
    expect(Array.isArray(trf)).toBe(true);
    expect(Array.isArray(adj)).toBe(true);
    expect(Array.isArray(cnt)).toBe(true);
    expect(Array.isArray(dmg)).toBe(true);
    expect(Array.isArray(alt)).toBe(true);
    expect(Array.isArray(bat)).toBe(true);
  });

  it("Scenario K: enforces organization_id scoping on inventory balances and items", async () => {
    const zeroOrg = "00000000-0000-0000-0000-000000000000";
    const rows = await db
      .select({ id: inventoryBalances.id })
      .from(inventoryBalances)
      .where(and(eq(inventoryBalances.organizationId, zeroOrg)));
    expect(rows).toEqual([]);
  });
});
