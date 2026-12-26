import { z } from "zod";
import { and, eq } from "drizzle-orm";
import { handleAdminMutation } from "@/app/api/su/_helpers";
import { generateNextEmployeeCode } from "@/modules/manufacturing/factory-service";
import { recordSecurityEvent } from "@/server/auth/audit";
import { ROLE_CODES } from "@/server/auth/constants";
import { requireSuperAdminWithMfa } from "@/server/auth/guards";
import { getDb } from "@/server/db/client";
import {
  factoryEmployees,
  factoryProfiles,
  membershipRoles,
  organizationMemberships,
  organizations,
  roles,
  userPlatformRoles,
  users,
} from "@/server/db/schema";
import { NotFoundError, ValidationError } from "@/server/errors";

const approveUserSchema = z.object({
  userId: z.string().uuid(),
  roleType: z.enum([
    "factory_owner",
    "customer_retail",
    "customer_business",
    "customer_distributor",
  ]),
  factoryName: z.string().trim().min(2).max(160).optional(),
});

export async function POST(request: Request) {
  return handleAdminMutation(request, approveUserSchema, async (data) => {
    const admin = await requireSuperAdminWithMfa();
    const db = getDb();

    const [targetUser] = await db
      .select({
        id: users.id,
        email: users.email,
        displayName: users.displayName,
      })
      .from(users)
      .where(eq(users.id, data.userId))
      .limit(1);

    if (!targetUser) {
      throw new NotFoundError("User not found.");
    }

    const existingPlatformRoles = await db
      .select({ code: roles.code })
      .from(userPlatformRoles)
      .innerJoin(roles, eq(userPlatformRoles.roleId, roles.id))
      .where(eq(userPlatformRoles.userId, targetUser.id));

    if (
      existingPlatformRoles.some(
        (r) => r.code === ROLE_CODES.SUPER_ADMIN || r.code === ROLE_CODES.PLATFORM_ADMIN
      )
    ) {
      throw new ValidationError(
        "Cannot reassign portal roles on a Platform Administrator account."
      );
    }

    await db
      .update(users)
      .set({ status: "active", emailVerified: true, updatedAt: new Date() })
      .where(eq(users.id, targetUser.id));

    if (data.roleType === "factory_owner") {
      const [ownerRole] = await db
        .select({ id: roles.id })
        .from(roles)
        .where(eq(roles.code, ROLE_CODES.FACTORY_OWNER))
        .limit(1);

      if (!ownerRole) {
        throw new ValidationError("factory_owner role missing. Run RBAC sync first.");
      }

      const [existingOrg] = await db
        .select({ id: organizations.id })
        .from(organizations)
        .where(eq(organizations.organizationType, "packntry_internal"))
        .limit(1);

      let orgId = existingOrg?.id;
      if (!orgId) {
        const fName = data.factoryName ?? "Packntry Manufacturing Factory";
        const [createdOrg] = await db
          .insert(organizations)
          .values({
            name: fName,
            slug: `packntry-factory-${Date.now()}`,
            organizationType: "packntry_internal",
            status: "active",
          })
          .returning({ id: organizations.id });
        orgId = createdOrg.id;

        await db.insert(factoryProfiles).values({
          organizationId: orgId,
          factoryName: fName,
        });
      }

      const [existingMembership] = await db
        .select({ id: organizationMemberships.id })
        .from(organizationMemberships)
        .where(
          and(
            eq(organizationMemberships.organizationId, orgId),
            eq(organizationMemberships.userId, targetUser.id)
          )
        )
        .limit(1);

      let membershipId = existingMembership?.id;
      if (!membershipId) {
        const [createdMem] = await db
          .insert(organizationMemberships)
          .values({
            organizationId: orgId,
            userId: targetUser.id,
            status: "active",
          })
          .returning({ id: organizationMemberships.id });
        membershipId = createdMem.id;
      }

      await db
        .insert(membershipRoles)
        .values({ membershipId, roleId: ownerRole.id })
        .onConflictDoNothing();

      const [existingEmp] = await db
        .select({ id: factoryEmployees.id })
        .from(factoryEmployees)
        .where(
          and(
            eq(factoryEmployees.organizationId, orgId),
            eq(factoryEmployees.userId, targetUser.id)
          )
        )
        .limit(1);

      if (!existingEmp) {
        await db.transaction(async (tx) => {
          const empCode = await generateNextEmployeeCode(tx, orgId);
          await tx.insert(factoryEmployees).values({
            organizationId: orgId,
            userId: targetUser.id,
            membershipId,
            employeeCode: empCode,
            fullName: targetUser.displayName ?? targetUser.email.split("@")[0] ?? "Factory Owner",
            workEmail: targetUser.email,
            designation: "Factory Owner",
            employmentStatus: "active",
          });
        });
      }

      await recordSecurityEvent({
        eventType: "su.user.approved_factory_owner",
        actorUserId: admin.userId,
        organizationId: orgId,
        targetId: targetUser.id,
        outcome: "success",
      });

      return { userId: targetUser.id, roleType: "factory_owner", organizationId: orgId };
    }

    const [customerRole] = await db
      .select({ id: roles.id })
      .from(roles)
      .where(eq(roles.code, data.roleType))
      .limit(1);

    if (customerRole) {
      await db
        .insert(userPlatformRoles)
        .values({ userId: targetUser.id, roleId: customerRole.id })
        .onConflictDoNothing();
    }

    await recordSecurityEvent({
      eventType: "su.user.approved_customer",
      actorUserId: admin.userId,
      targetId: targetUser.id,
      outcome: "success",
      metadata: { roleType: data.roleType },
    });

    return { userId: targetUser.id, roleType: data.roleType };
  });
}
