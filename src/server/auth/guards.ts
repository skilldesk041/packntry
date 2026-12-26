import "server-only";
import { and, eq } from "drizzle-orm";
import { headers } from "next/headers";
import { cache } from "react";
import { getAuth } from "@/server/auth/better-auth";
import { PERMISSION_CODES, ROLE_CODES, type PermissionCode } from "@/server/auth/constants";
import { getFirebaseSessionFromHeaders } from "@/server/auth/firebase-session";
import { getDb } from "@/server/db/client";
import {
  factoryEmployees,
  organizationMemberships,
  organizations,
  permissions,
  rolePermissions,
  roles,
  membershipRoles,
  userPlatformRoles,
  users,
} from "@/server/db/schema";
import { AuthenticationError, AuthorizationError } from "@/server/errors";

export interface AuthenticatedContext {
  provider: "better-auth" | "firebase";
  sessionId: string;
  userId: string;
  email: string;
  displayName: string | null;
  emailVerified: boolean;
  twoFactorEnabled: boolean;
  status: string;
}

/**
 * Request-scoped deduplicated session lookup.
 * Nested layouts/components within the same server request reuse this result.
 */
export const getSession = cache(async (): Promise<AuthenticatedContext | null> => {
  try {
    const requestHeaders = await headers();
    const auth = getAuth();
    const result = await auth.api.getSession({
      headers: requestHeaders,
    });

    if (!result?.session || !result?.user) {
      return await getFirebaseSessionFromHeaders(requestHeaders);
    }

    const db = getDb();
    const [dbUser] = await db
      .select({
        id: users.id,
        email: users.email,
        displayName: users.displayName,
        emailVerified: users.emailVerified,
        twoFactorEnabled: users.twoFactorEnabled,
        status: users.status,
      })
      .from(users)
      .where(eq(users.id, result.user.id))
      .limit(1);

    if (!dbUser) {
      return null;
    }

    return {
      provider: "better-auth",
      sessionId: result.session.id,
      userId: dbUser.id,
      email: dbUser.email,
      displayName: dbUser.displayName,
      emailVerified: dbUser.emailVerified,
      twoFactorEnabled: dbUser.twoFactorEnabled,
      status: dbUser.status,
    };
  } catch {
    return null;
  }
});

export async function requireSession(): Promise<AuthenticatedContext> {
  const session = await getSession();
  if (!session) {
    throw new AuthenticationError("Authentication is required.");
  }
  return session;
}

export async function requireActiveUser(): Promise<AuthenticatedContext> {
  const session = await requireSession();
  if (session.status !== "active") {
    throw new AuthorizationError("Account is not active.");
  }
  if (!session.emailVerified) {
    throw new AuthorizationError("Email verification is required.");
  }
  return session;
}

export const getUserPlatformPermissions = cache(async (userId: string): Promise<Set<string>> => {
  const db = getDb();
  const rows = await db
    .select({ code: permissions.code })
    .from(userPlatformRoles)
    .innerJoin(roles, eq(userPlatformRoles.roleId, roles.id))
    .innerJoin(rolePermissions, eq(roles.id, rolePermissions.roleId))
    .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
    .where(and(eq(userPlatformRoles.userId, userId), eq(roles.scope, "platform")));

  return new Set(rows.map((r) => r.code));
});

export async function requireOrganizationMembership(
  organizationId: string,
  userId?: string
): Promise<{
  membershipId: string;
  organizationId: string;
  organizationType: string;
}> {
  const actorId = userId ?? (await requireActiveUser()).userId;
  const db = getDb();

  const [row] = await db
    .select({
      membershipId: organizationMemberships.id,
      organizationId: organizations.id,
      organizationType: organizations.organizationType,
      orgStatus: organizations.status,
      membershipStatus: organizationMemberships.status,
    })
    .from(organizationMemberships)
    .innerJoin(organizations, eq(organizationMemberships.organizationId, organizations.id))
    .where(
      and(
        eq(organizationMemberships.organizationId, organizationId),
        eq(organizationMemberships.userId, actorId)
      )
    )
    .limit(1);

  if (!row || row.membershipStatus !== "active" || row.orgStatus !== "active") {
    throw new AuthorizationError("Active organization membership is required.");
  }

  return {
    membershipId: row.membershipId,
    organizationId: row.organizationId,
    organizationType: row.organizationType,
  };
}

export async function requirePermission(
  permission: PermissionCode,
  organizationId?: string
): Promise<AuthenticatedContext> {
  const user = await requireActiveUser();

  const platformPerms = await getUserPlatformPermissions(user.userId);
  if (platformPerms.has(permission)) {
    return user;
  }

  if (organizationId) {
    const membership = await requireOrganizationMembership(organizationId, user.userId);
    const db = getDb();
    const orgPerms = await db
      .select({ code: permissions.code })
      .from(membershipRoles)
      .innerJoin(roles, eq(membershipRoles.roleId, roles.id))
      .innerJoin(rolePermissions, eq(roles.id, rolePermissions.roleId))
      .innerJoin(permissions, eq(rolePermissions.permissionId, permissions.id))
      .where(
        and(
          eq(membershipRoles.membershipId, membership.membershipId),
          eq(roles.scope, "organization")
        )
      );

    if (orgPerms.some((p) => p.code === permission)) {
      return user;
    }
  }

  throw new AuthorizationError(`Missing required permission: ${permission}`);
}

export async function requirePlatformAdministrator(): Promise<AuthenticatedContext> {
  const user = await requireActiveUser();
  const db = getDb();
  const rows = await db
    .select({ code: roles.code })
    .from(userPlatformRoles)
    .innerJoin(roles, eq(userPlatformRoles.roleId, roles.id))
    .where(eq(userPlatformRoles.userId, user.userId));

  const hasAdminRole = rows.some(
    (r) => r.code === ROLE_CODES.SUPER_ADMIN || r.code === ROLE_CODES.PLATFORM_ADMIN
  );
  if (!hasAdminRole) {
    throw new AuthorizationError("Platform administrator privileges are required.");
  }
  return user;
}

export interface AuthorizedFactoryMembership {
  membershipId: string;
  organizationId: string;
  organizationName: string;
}

export interface UserPortalAccess {
  platformRoles: string[];
  isPlatformAdmin: boolean;
  customerTier: string | null;
  hasFactoryAccess: boolean;
  factoryMemberships: AuthorizedFactoryMembership[];
}

export const getUserPortalAccess = cache(async (userId: string): Promise<UserPortalAccess> => {
  const db = getDb();
  const [platformRoleRows, factoryRows] = await Promise.all([
    db
      .select({ code: roles.code })
      .from(userPlatformRoles)
      .innerJoin(roles, eq(userPlatformRoles.roleId, roles.id))
      .where(eq(userPlatformRoles.userId, userId)),
    db
      .select({
        membershipId: organizationMemberships.id,
        organizationId: organizations.id,
        organizationName: organizations.name,
        orgStatus: organizations.status,
        membershipStatus: organizationMemberships.status,
        employmentStatus: factoryEmployees.employmentStatus,
      })
      .from(organizationMemberships)
      .innerJoin(organizations, eq(organizationMemberships.organizationId, organizations.id))
      .innerJoin(factoryEmployees, eq(factoryEmployees.membershipId, organizationMemberships.id))
      .where(
        and(
          eq(organizationMemberships.userId, userId),
          eq(organizations.organizationType, "packntry_internal")
        )
      ),
  ]);

  const platformRoles = platformRoleRows.map((r) => r.code);
  const isPlatformAdmin =
    platformRoles.includes(ROLE_CODES.SUPER_ADMIN) ||
    platformRoles.includes(ROLE_CODES.PLATFORM_ADMIN);
  const customerTier =
    platformRoles.find(
      (c) =>
        c === ROLE_CODES.CUSTOMER_RETAIL ||
        c === ROLE_CODES.CUSTOMER_BUSINESS ||
        c === ROLE_CODES.CUSTOMER_DISTRIBUTOR
    ) ?? null;

  const factoryMemberships = factoryRows
    .filter(
      (r) =>
        r.orgStatus === "active" &&
        r.membershipStatus === "active" &&
        r.employmentStatus === "active"
    )
    .map((r) => ({
      membershipId: r.membershipId,
      organizationId: r.organizationId,
      organizationName: r.organizationName,
    }));

  return {
    platformRoles,
    isPlatformAdmin,
    customerTier,
    hasFactoryAccess: factoryMemberships.length > 0,
    factoryMemberships,
  };
});

export async function requireCustomerUser(): Promise<
  AuthenticatedContext & { customerTier: string }
> {
  const user = await requireActiveUser();
  const access = await getUserPortalAccess(user.userId);
  return {
    ...user,
    customerTier: access.customerTier ?? ROLE_CODES.CUSTOMER_RETAIL,
  };
}

export async function requireSuperAdminWithMfa(): Promise<AuthenticatedContext> {
  const user = await requirePlatformAdministrator();
  if (user.provider !== "better-auth") {
    throw new AuthorizationError("Super Admin session must use Better Auth.");
  }
  const perms = await getUserPlatformPermissions(user.userId);
  if (!perms.has(PERMISSION_CODES.PLATFORM_ROLES_MANAGE)) {
    throw new AuthorizationError("Super Admin permission is required.");
  }
  return user;
}
