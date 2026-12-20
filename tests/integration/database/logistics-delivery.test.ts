import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { and, eq } from "drizzle-orm";
import type { Pool } from "pg";
import { getServerEnv, requireTestDatabaseUrl } from "@/config/env";
import { createDrizzleClient, type PackntryDatabase } from "@/server/db/client";
import { createManagedPool } from "@/server/db/pool";
import {
  codCollections,
  codReconciliations,
  deliveryAssignments,
  deliveryAttempts,
  deliveryPartners,
  deliveryRuns,
  deliveryStops,
  deliveryVehicles,
  deliveryVerifications,
  proofOfDelivery,
  rtoShipments,
  serviceAreas,
  shipmentEvents,
  shipmentExceptions,
  shipmentPackages,
  shipments,
  shippingProviders,
  shippingRateRules,
  shippingZones,
} from "@/server/db/schema";

const hasTestDb = Boolean(getServerEnv().TEST_DATABASE_URL?.trim());
let pool: Pool | undefined;
let db: PackntryDatabase;

describe.skipIf(!hasTestDb)("Phase 14 — Shipping, Logistics & Delivery DB Integration", () => {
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

  it("queries all 19 Phase 14 logistics tables cleanly against PostgreSQL", async () => {
    const results = await Promise.all([
      db.select({ id: shippingZones.id }).from(shippingZones).limit(1),
      db.select({ id: serviceAreas.id }).from(serviceAreas).limit(1),
      db.select({ id: shippingProviders.id }).from(shippingProviders).limit(1),
      db.select({ id: shippingRateRules.id }).from(shippingRateRules).limit(1),
      db.select({ id: deliveryPartners.id }).from(deliveryPartners).limit(1),
      db.select({ id: deliveryVehicles.id }).from(deliveryVehicles).limit(1),
      db.select({ id: shipments.id }).from(shipments).limit(1),
      db.select({ id: shipmentPackages.id }).from(shipmentPackages).limit(1),
      db.select({ id: shipmentEvents.id }).from(shipmentEvents).limit(1),
      db.select({ id: deliveryAssignments.id }).from(deliveryAssignments).limit(1),
      db.select({ id: deliveryRuns.id }).from(deliveryRuns).limit(1),
      db.select({ id: deliveryStops.id }).from(deliveryStops).limit(1),
      db.select({ id: deliveryAttempts.id }).from(deliveryAttempts).limit(1),
      db.select({ id: deliveryVerifications.id }).from(deliveryVerifications).limit(1),
      db.select({ id: proofOfDelivery.id }).from(proofOfDelivery).limit(1),
      db.select({ id: codCollections.id }).from(codCollections).limit(1),
      db.select({ id: codReconciliations.id }).from(codReconciliations).limit(1),
      db.select({ id: rtoShipments.id }).from(rtoShipments).limit(1),
      db.select({ id: shipmentExceptions.id }).from(shipmentExceptions).limit(1),
    ]);

    expect(results).toHaveLength(19);
    for (const rows of results) {
      expect(Array.isArray(rows)).toBe(true);
    }
  });

  it("enforces organization isolation filtering on shipments and COD collections", async () => {
    const randomOrgId = "00000000-0000-4000-8000-000000000099";
    const [shipRows, codRows] = await Promise.all([
      db
        .select({ id: shipments.id })
        .from(shipments)
        .where(and(eq(shipments.organizationId, randomOrgId), eq(shipments.status, "in_transit"))),
      db
        .select({ id: codCollections.id })
        .from(codCollections)
        .where(eq(codCollections.organizationId, randomOrgId)),
    ]);

    expect(shipRows).toHaveLength(0);
    expect(codRows).toHaveLength(0);
  });
});
