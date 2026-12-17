import { sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { requireAuthSecret, requireTestDatabaseUrl } from "@/config/env";
import { createDrizzleClient, type PackntryDatabase } from "@/server/db/client";
import { createManagedPool } from "@/server/db/pool";
import type { Pool } from "pg";

let pool: Pool | undefined;
let db: PackntryDatabase;

describe("PostgreSQL Phase 03 Auth, RBAC & Audit Integration", () => {
  beforeAll(async () => {
    const testUrl = requireTestDatabaseUrl();
    requireAuthSecret();
    pool = createManagedPool(testUrl);
    db = createDrizzleClient(pool);
    await pool.query("SELECT 1");
  });

  afterAll(async () => {
    if (pool) {
      await pool.end();
    }
  });

  it("verifies all Phase 03 auth, RBAC, and audit tables exist", async () => {
    const res = await db.execute(sql`
      SELECT table_schema || '.' || table_name AS full_name
      FROM information_schema.tables
      WHERE (table_schema = 'platform' AND table_name IN (
        'users', 'organizations', 'organization_memberships',
        'sessions', 'accounts', 'verifications', 'two_factors',
        'roles', 'permissions', 'role_permissions',
        'user_platform_roles', 'membership_roles', 'invitations'
      ))
      OR (table_schema = 'audit' AND table_name = 'security_events')
      ORDER BY full_name
    `);

    const names = res.rows.map((r) => (r as { full_name: string }).full_name);
    expect(names).toContain("platform.sessions");
    expect(names).toContain("platform.accounts");
    expect(names).toContain("platform.roles");
    expect(names).toContain("platform.permissions");
    expect(names).toContain("platform.invitations");
    expect(names).toContain("audit.security_events");
  });
});
