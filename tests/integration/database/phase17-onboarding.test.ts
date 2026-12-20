import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { eq } from "drizzle-orm";
import type { Pool } from "pg";
import { getServerEnv, requireTestDatabaseUrl } from "@/config/env";
import { createDrizzleClient, type PackntryDatabase } from "@/server/db/client";
import { createManagedPool } from "@/server/db/pool";
import {
  bulkImportBatches,
  employeeAttendanceRecords,
  employeeShiftAssignments,
  openingBalanceBatches,
  staffOnboardingProgress,
} from "@/server/db/schema";

const hasTestDb = Boolean(getServerEnv().TEST_DATABASE_URL?.trim());
let pool: Pool | undefined;
let db: PackntryDatabase;

describe.skipIf(!hasTestDb)("Phase 17 — Factory Onboarding & Operations DB Integration", () => {
  beforeAll(async () => {
    const testUrl = requireTestDatabaseUrl();
    pool = createManagedPool(testUrl);
    db = createDrizzleClient(pool);
    await pool.query("SELECT 1");
  });

  afterAll(async () => {
    if (pool) await pool.end();
  });

  it("verifies all 5 Phase 17 operations tables are queryable and organization-scoped", async () => {
    const sentinelOrgId = "00000000-0000-4000-8000-000000000099";
    const checks = await Promise.all([
      db
        .select()
        .from(employeeShiftAssignments)
        .where(eq(employeeShiftAssignments.organizationId, sentinelOrgId)),
      db
        .select()
        .from(employeeAttendanceRecords)
        .where(eq(employeeAttendanceRecords.organizationId, sentinelOrgId)),
      db
        .select()
        .from(bulkImportBatches)
        .where(eq(bulkImportBatches.organizationId, sentinelOrgId)),
      db
        .select()
        .from(openingBalanceBatches)
        .where(eq(openingBalanceBatches.organizationId, sentinelOrgId)),
      db
        .select()
        .from(staffOnboardingProgress)
        .where(eq(staffOnboardingProgress.organizationId, sentinelOrgId)),
    ]);

    expect(checks).toHaveLength(5);
    for (const rows of checks) {
      expect(rows).toEqual([]);
    }
  });
});
