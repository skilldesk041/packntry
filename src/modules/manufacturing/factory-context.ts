import "server-only";
import { and, eq } from "drizzle-orm";
import { cache } from "react";
import { getServerEnv } from "@/config/env";
import { requireActiveUser, type AuthenticatedContext } from "@/server/auth/guards";
import type { PermissionCode } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import {
  factoryEmployees,
  membershipRoles,
  organizationMemberships,
  organizations,
  permissions,
  rolePermissions,
  roles,
} from "@/server/db/schema";
import { AuthorizationError } from "@/server/errors";

export interface FactoryContext {
  user: AuthenticatedContext;
  organizationId: string;
  organizationName: string;
  membershipId: string;
  employeeId: string;
  employeeCode: string;
  fullName: string;
  permissions: Set<string>;
}

function hasDb(): boolean {
  try {
    return Boolean(getServerEnv().DATABASE_URL);
  } catch {
    return false;
  }
}

export const getFactoryContext = cache(async (): Promise<FactoryContext | null> => {
  if (!hasDb()) return null;

  const user = await requireActiveUser();
  const db = getDb();

  const [row] = await db
    .select({
      organizationId: organizations.id,
      organizationName: organizations.name,
      orgStatus: organizations.status,
      membershipId: organizationMemberships.id,
      membershipStatus: organizationMemberships.status,
      employeeId: factoryEmployees.id,
      employeeCode: factoryEmployees.employeeCode,
      fullName: factoryEmployees.fullName,
      employmentStatus: factoryEmployees.employmentStatus,
    })
    .from(organizationMemberships)
    .innerJoin(organizations, eq(organizationMemberships.organizationId, organizations.id))
    .innerJoin(factoryEmployees, eq(factoryEmployees.membershipId, organizationMemberships.id))
    .where(
      and(
        eq(organizationMemberships.userId, user.userId),
        eq(organizations.organizationType, "packntry_internal")
      )
    )
    .limit(1);

  if (
    !row ||
    row.orgStatus !== "active" ||
    row.membershipStatus !== "active" ||
    row.employmentStatus !== "active"
  ) {
    return null;
  }

  const permRows = await db
    .select({ code: permissions.code })
    .from(membershipRoles)
    .innerJoin(roles, eq(membershipRoles.roleId, roles.id))
    .innerJoin(rolePermissions, eq(roles.id, rolePermissions.roleId))
    .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(
      and(
        eq(membershipRoles.membershipId, row.membershipId),
        eq(roles.scope, "organization"),
        eq(roles.domain, "manufacturing_commerce")
      )
    );

  return {
    user,
    organizationId: row.organizationId,
    organizationName: row.organizationName,
    membershipId: row.membershipId,
    employeeId: row.employeeId,
    employeeCode: row.employeeCode,
    fullName: row.fullName,
    permissions: new Set(permRows.map((p) => p.code)),
  };
});

export async function requireFactoryContext(
  requiredPermission?: PermissionCode
): Promise<FactoryContext> {
  const ctx = await getFactoryContext();
  if (!ctx) {
    throw new AuthorizationError("Active factory employee membership is required.");
  }
  if (requiredPermission && !ctx.permissions.has(requiredPermission)) {
    throw new AuthorizationError(`Missing factory permission: ${requiredPermission}`);
  }
  return ctx;
}
