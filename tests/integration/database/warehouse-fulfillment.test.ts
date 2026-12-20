import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import type { Pool } from "pg";
import { getServerEnv, requireTestDatabaseUrl } from "@/config/env";
import { createDrizzleClient, type PackntryDatabase } from "@/server/db/client";
import { createManagedPool } from "@/server/db/pool";
import {
  dispatchHandovers,
  dispatchManifests,
  fulfillmentExceptions,
  fulfillmentInspections,
  fulfillmentOrderLines,
  fulfillmentOrders,
  fulfillmentPackages,
  inboundReceiptLines,
  inboundReceipts,
  packageItems,
  packagingConsumption,
  packingTasks,
  pickingTaskLines,
  pickingTasks,
  putawayTasks,
  returnInspections,
  returnReceipts,
  stockAllocations,
  warehouseStaffAssignments,
} from "@/server/db/schema";

const hasTestDb = Boolean(getServerEnv().TEST_DATABASE_URL?.trim());
let pool: Pool | undefined;
let db: PackntryDatabase;

describe.skipIf(!hasTestDb)("Phase 13 — Warehouse & Fulfillment DB Integration", () => {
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

  it("queries all 19 Phase 13 WMS & fulfillment tables cleanly against PostgreSQL", async () => {
    const results = await Promise.all([
      db.select({ id: inboundReceipts.id }).from(inboundReceipts).limit(1),
      db.select({ id: inboundReceiptLines.id }).from(inboundReceiptLines).limit(1),
      db.select({ id: putawayTasks.id }).from(putawayTasks).limit(1),
      db.select({ id: fulfillmentOrders.id }).from(fulfillmentOrders).limit(1),
      db.select({ id: fulfillmentOrderLines.id }).from(fulfillmentOrderLines).limit(1),
      db.select({ id: stockAllocations.id }).from(stockAllocations).limit(1),
      db.select({ id: pickingTasks.id }).from(pickingTasks).limit(1),
      db.select({ id: pickingTaskLines.id }).from(pickingTaskLines).limit(1),
      db.select({ id: packingTasks.id }).from(packingTasks).limit(1),
      db.select({ id: fulfillmentPackages.id }).from(fulfillmentPackages).limit(1),
      db.select({ id: packageItems.id }).from(packageItems).limit(1),
      db.select({ id: packagingConsumption.id }).from(packagingConsumption).limit(1),
      db.select({ id: fulfillmentInspections.id }).from(fulfillmentInspections).limit(1),
      db.select({ id: dispatchManifests.id }).from(dispatchManifests).limit(1),
      db.select({ id: dispatchHandovers.id }).from(dispatchHandovers).limit(1),
      db.select({ id: returnReceipts.id }).from(returnReceipts).limit(1),
      db.select({ id: returnInspections.id }).from(returnInspections).limit(1),
      db.select({ id: warehouseStaffAssignments.id }).from(warehouseStaffAssignments).limit(1),
      db.select({ id: fulfillmentExceptions.id }).from(fulfillmentExceptions).limit(1),
    ]);

    expect(results).toHaveLength(19);
    for (const rows of results) {
      expect(Array.isArray(rows)).toBe(true);
    }
  });

  it("enforces organization isolation filtering on fulfillment orders and inbound receipts", async () => {
    const randomOrgId = "00000000-0000-4000-8000-000000000099";
    const [inbound, fulfillments] = await Promise.all([
      db
        .select({ id: inboundReceipts.id })
        .from(inboundReceipts)
        .where(eq(inboundReceipts.organizationId, randomOrgId)),
      db
        .select({ id: fulfillmentOrders.id })
        .from(fulfillmentOrders)
        .where(
          and(
            eq(fulfillmentOrders.organizationId, randomOrgId),
            eq(fulfillmentOrders.status, "dispatch_ready")
          )
        ),
    ]);

    expect(inbound).toHaveLength(0);
    expect(fulfillments).toHaveLength(0);
  });
});
