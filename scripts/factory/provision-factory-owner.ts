import { and, eq } from "drizzle-orm";
import { generateNextEmployeeCode } from "@/modules/manufacturing/factory-service";
import { recordSecurityEvent } from "@/server/auth/audit";
import { ROLE_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { closeDatabasePool } from "@/server/db/pool";
import {
  factoryEmployees,
  factoryProfiles,
  membershipRoles,
  organizationMemberships,
  organizations,
  roles,
  users,
} from "@/server/db/schema";
import { withTransaction } from "@/server/db/transaction";

/**
 * Secure one-time Factory Owner & Factory Organization provisioning CLI.
 * Requires OWNER_EMAIL (existing active verified user) and FACTORY_NAME in env.
 */
async function main(): Promise<void> {
  const ownerEmail = process.env.OWNER_EMAIL?.trim().toLowerCase();
  const factoryName = process.env.FACTORY_NAME?.trim();

  if (!ownerEmail || !factoryName) {
    console.error("USAGE: Set OWNER_EMAIL and FACTORY_NAME in the process environment.");
    process.exit(1);
  }

  const db = getDb();
  const [ownerUser] = await db
    .select({ id: users.id, displayName: users.displayName, status: users.status })
    .from(users)
    .where(eq(users.emailNormalized, ownerEmail))
    .limit(1);

  if (!ownerUser || ownerUser.status !== "active") {
    console.error("ERROR: OWNER_EMAIL must belong to an existing active user.");
    process.exit(1);
  }

  const [ownerRole] = await db
    .select({ id: roles.id })
    .from(roles)
    .where(eq(roles.code, ROLE_CODES.FACTORY_OWNER))
    .limit(1);

  if (!ownerRole) {
    console.error(
      "ERROR: factory_owner role missing. Run `npx tsx scripts/auth/sync-rbac.ts` first."
    );
    process.exit(1);
  }

  await withTransaction(
    async (tx) => {
      const existingOrg = await tx
        .select({ id: organizations.id })
        .from(organizations)
        .where(eq(organizations.organizationType, "packntry_internal"))
        .limit(1);

      if (existingOrg.length > 0) {
        throw new Error("REFUSED: Packntry internal factory organization already exists.");
      }

      const [org] = await tx
        .insert(organizations)
        .values({
          name: factoryName,
          slug: "packntry-factory",
          organizationType: "packntry_internal",
          status: "active",
        })
        .returning({ id: organizations.id });

      await tx.insert(factoryProfiles).values({
        organizationId: org.id,
        factoryName,
      });

      const [membership] = await tx
        .insert(organizationMemberships)
        .values({
          organizationId: org.id,
          userId: ownerUser.id,
          status: "active",
        })
        .returning({ id: organizationMemberships.id });

      await tx.insert(membershipRoles).values({
        membershipId: membership.id,
        roleId: ownerRole.id,
        grantedBy: ownerUser.id,
      });

      const empCode = await generateNextEmployeeCode(tx, org.id);
      await tx.insert(factoryEmployees).values({
        organizationId: org.id,
        userId: ownerUser.id,
        membershipId: membership.id,
        employeeCode: empCode,
        fullName: ownerUser.displayName ?? ownerEmail,
        workEmail: ownerEmail,
        designation: "Factory Owner",
        employmentStatus: "active",
      });

      await recordSecurityEvent({
        eventType: "factory.owner.provisioned",
        actorUserId: ownerUser.id,
        organizationId: org.id,
        targetId: ownerUser.id,
        outcome: "success",
      });
    },
    { db }
  );

  console.info("OK: Factory organization and Factory Owner provisioned.");
}

main()
  .catch((err) => {
    console.error("ERROR:", err instanceof Error ? err.message : err);
    process.exit(1);
  })
  .finally(async () => {
    await closeDatabasePool();
  });
