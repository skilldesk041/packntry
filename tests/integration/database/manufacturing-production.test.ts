import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import type { Pool } from "pg";
import { getServerEnv, requireTestDatabaseUrl } from "@/config/env";
import { createDrizzleClient, type PackntryDatabase } from "@/server/db/client";
import { createManagedPool } from "@/server/db/pool";
import {
  billsOfMaterials,
  bomComponents,
  finishedGoodsReceipts,
  machineDowntimeLogs,
  machineMaintenanceRecords,
  manufacturingCostRecords,
  manufacturingOrderMaterials,
  manufacturingOrders,
  manufacturingOrderStages,
  manufacturingWastage,
  productionBatches,
  productionMachines,
  productionPlans,
  productionShifts,
  qualityInspections,
  qualityInspectionTemplates,
  reworkRecords,
} from "@/server/db/schema";

const hasTestDb = Boolean(getServerEnv().TEST_DATABASE_URL?.trim());
let pool: Pool | undefined;
let db: PackntryDatabase;

describe.skipIf(!hasTestDb)("Phase 12 — Manufacturing & Production DB Integration", () => {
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

  it("queries all 17 Phase 12 manufacturing tables cleanly against PostgreSQL", async () => {
    const results = await Promise.all([
      db.select({ id: billsOfMaterials.id }).from(billsOfMaterials).limit(1),
      db.select({ id: bomComponents.id }).from(bomComponents).limit(1),
      db.select({ id: productionMachines.id }).from(productionMachines).limit(1),
      db.select({ id: machineMaintenanceRecords.id }).from(machineMaintenanceRecords).limit(1),
      db.select({ id: machineDowntimeLogs.id }).from(machineDowntimeLogs).limit(1),
      db.select({ id: productionShifts.id }).from(productionShifts).limit(1),
      db.select({ id: productionPlans.id }).from(productionPlans).limit(1),
      db.select({ id: manufacturingOrders.id }).from(manufacturingOrders).limit(1),
      db.select({ id: manufacturingOrderMaterials.id }).from(manufacturingOrderMaterials).limit(1),
      db.select({ id: manufacturingOrderStages.id }).from(manufacturingOrderStages).limit(1),
      db.select({ id: productionBatches.id }).from(productionBatches).limit(1),
      db.select({ id: qualityInspectionTemplates.id }).from(qualityInspectionTemplates).limit(1),
      db.select({ id: qualityInspections.id }).from(qualityInspections).limit(1),
      db.select({ id: reworkRecords.id }).from(reworkRecords).limit(1),
      db.select({ id: manufacturingWastage.id }).from(manufacturingWastage).limit(1),
      db.select({ id: finishedGoodsReceipts.id }).from(finishedGoodsReceipts).limit(1),
      db.select({ id: manufacturingCostRecords.id }).from(manufacturingCostRecords).limit(1),
    ]);

    expect(results).toHaveLength(17);
    for (const rows of results) {
      expect(Array.isArray(rows)).toBe(true);
    }
  });

  it("enforces organization isolation filtering on manufacturing orders and BOMs", async () => {
    const randomOrgId = "00000000-0000-4000-8000-000000000099";
    const [boms, mos] = await Promise.all([
      db
        .select({ id: billsOfMaterials.id })
        .from(billsOfMaterials)
        .where(
          and(eq(billsOfMaterials.organizationId, randomOrgId), eq(billsOfMaterials.isActive, true))
        ),
      db
        .select({ id: manufacturingOrders.id })
        .from(manufacturingOrders)
        .where(eq(manufacturingOrders.organizationId, randomOrgId)),
    ]);

    expect(boms).toHaveLength(0);
    expect(mos).toHaveLength(0);
  });
});
