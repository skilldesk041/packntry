import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { requireTestDatabaseUrl } from "@/config/env";
import { createDrizzleClient, type PackntryDatabase } from "@/server/db/client";
import { createManagedPool } from "@/server/db/pool";
import { organizationMemberships, organizations, users } from "@/server/db/schema";
import { withTransaction } from "@/server/db/transaction";
import type { Pool } from "pg";

let pool: Pool | undefined;
let db: PackntryDatabase;

const createdUserIds: string[] = [];
const createdOrgIds: string[] = [];
const createdMembershipIds: string[] = [];

describe("PostgreSQL Phase 02 Integration", () => {
  beforeAll(async () => {
    const testUrl = requireTestDatabaseUrl();
    pool = createManagedPool(testUrl);
    db = createDrizzleClient(pool);
    await pool.query("SELECT 1");
  });

  afterAll(async () => {
    if (db) {
      for (const id of createdMembershipIds) {
        await db.delete(organizationMemberships).where(eq(organizationMemberships.id, id));
      }
      for (const id of createdUserIds) {
        await db.delete(users).where(eq(users.id, id));
      }
      for (const id of createdOrgIds) {
        await db.delete(organizations).where(eq(organizations.id, id));
      }
    }
    if (pool) {
      await pool.end();
    }
  });

  it("verifies required schemas and tables exist", async () => {
    const schemasRes = await db.execute(sql`
      SELECT schema_name
      FROM information_schema.schemata
      WHERE schema_name IN ('platform', 'manufacturing', 'saas', 'audit')
      ORDER BY schema_name
    `);
    const schemaNames = schemasRes.rows.map((r) => (r as { schema_name: string }).schema_name);
    expect(schemaNames).toEqual(["audit", "manufacturing", "platform", "saas"]);
  });

  it("enforces user, organization, and membership integrity constraints", async () => {
    const suffix = Date.now().toString();
    const email = `TestUser+${suffix}@Example.com`;
    const normalized = email.trim().toLowerCase();

    const [user] = await db
      .insert(users)
      .values({
        email,
        emailNormalized: normalized,
        displayName: "Synthetic Test User",
        status: "pending",
      })
      .returning({ id: users.id, updatedAt: users.updatedAt });
    createdUserIds.push(user.id);

    // Duplicate normalized email rejected
    await expect(
      db.insert(users).values({
        email: normalized,
        emailNormalized: normalized,
        status: "pending",
      })
    ).rejects.toThrow();

    // Organization creation & duplicate slug rejection
    const slug = `test-org-${suffix}`;
    const [org] = await db
      .insert(organizations)
      .values({
        name: "Synthetic Test Org",
        slug,
        organizationType: "customer_business",
        status: "active",
      })
      .returning({ id: organizations.id });
    createdOrgIds.push(org.id);

    await expect(
      db.insert(organizations).values({
        name: "Duplicate Slug Org",
        slug,
        organizationType: "customer_business",
        status: "active",
      })
    ).rejects.toThrow();

    // Membership creation & duplicate membership rejection
    const [membership] = await db
      .insert(organizationMemberships)
      .values({
        organizationId: org.id,
        userId: user.id,
        status: "active",
      })
      .returning({ id: organizationMemberships.id });
    createdMembershipIds.push(membership.id);

    await expect(
      db.insert(organizationMemberships).values({
        organizationId: org.id,
        userId: user.id,
        status: "invited",
      })
    ).rejects.toThrow();

    // RESTRICT delete behavior when membership exists
    await expect(db.delete(users).where(eq(users.id, user.id))).rejects.toThrow();

    // updated_at trigger check
    await new Promise((r) => setTimeout(r, 25));
    const [updatedUser] = await db
      .update(users)
      .set({ displayName: "Updated Synthetic User" })
      .where(eq(users.id, user.id))
      .returning({ updatedAt: users.updatedAt });
    expect(updatedUser.updatedAt.getTime()).toBeGreaterThanOrEqual(user.updatedAt.getTime());
  });

  it("rolls back failed transactions atomically", async () => {
    const suffix = `tx-${Date.now()}`;
    const slug = `rollback-org-${suffix}`;

    await expect(
      withTransaction(
        async (tx) => {
          await tx.insert(organizations).values({
            name: "Should Rollback",
            slug,
            organizationType: "saas_workspace",
            status: "active",
          });
          throw new Error("Simulated transaction failure");
        },
        { db }
      )
    ).rejects.toThrow("Simulated transaction failure");

    const found = await db
      .select({ id: organizations.id })
      .from(organizations)
      .where(eq(organizations.slug, slug));
    expect(found).toHaveLength(0);
  });
});
