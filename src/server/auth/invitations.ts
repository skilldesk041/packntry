import "server-only";
import crypto from "node:crypto";
import { and, eq } from "drizzle-orm";
import { recordSecurityEvent } from "@/server/auth/audit";
import { PERMISSION_CODES, ROLE_CODES } from "@/server/auth/constants";
import { requirePermission } from "@/server/auth/guards";
import { getDb } from "@/server/db/client";
import {
  invitations,
  membershipRoles,
  organizationMemberships,
  roles,
  users,
} from "@/server/db/schema";
import { withTransaction } from "@/server/db/transaction";
import { AuthorizationError, NotFoundError, ValidationError } from "@/server/errors";

export function hashInvitationToken(rawToken: string): string {
  return crypto.createHash("sha256").update(rawToken).digest("hex");
}

/**
 * Creates a single-use, expiring, organization-scoped factory employee invitation.
 * Prevents granting Super Admin or Platform Admin roles via invitations.
 */
export async function createFactoryInvitation(params: {
  organizationId: string;
  email: string;
  roleCode: string;
  expiresInHours?: number;
}): Promise<{ invitationId: string; rawToken: string; expiresAt: Date }> {
  const actor = await requirePermission(
    PERMISSION_CODES.FACTORY_MEMBERS_MANAGE,
    params.organizationId
  );

  if (params.roleCode === ROLE_CODES.SUPER_ADMIN || params.roleCode === ROLE_CODES.PLATFORM_ADMIN) {
    throw new AuthorizationError("Invitations cannot grant platform administrator roles.");
  }

  const db = getDb();
  const [role] = await db
    .select({ id: roles.id, scope: roles.scope, domain: roles.domain })
    .from(roles)
    .where(eq(roles.code, params.roleCode))
    .limit(1);

  if (!role || role.scope !== "organization" || role.domain !== "manufacturing_commerce") {
    throw new ValidationError("Invalid factory organization role.");
  }

  const rawToken = crypto.randomBytes(32).toString("hex");
  const tokenHash = hashInvitationToken(rawToken);
  const emailTrimmed = params.email.trim();
  const emailNormalized = emailTrimmed.toLowerCase();
  const expiresAt = new Date(Date.now() + (params.expiresInHours ?? 48) * 60 * 60 * 1000);

  const [created] = await db
    .insert(invitations)
    .values({
      organizationId: params.organizationId,
      email: emailTrimmed,
      emailNormalized,
      roleId: role.id,
      tokenHash,
      status: "pending",
      invitedBy: actor.userId,
      expiresAt,
    })
    .returning({ id: invitations.id });

  await recordSecurityEvent({
    eventType: "auth.invitation.created",
    actorUserId: actor.userId,
    organizationId: params.organizationId,
    targetId: created.id,
    outcome: "success",
  });

  return { invitationId: created.id, rawToken, expiresAt };
}

/**
 * Accepts a single-use factory invitation atomically for the matching authenticated user.
 */
export async function acceptFactoryInvitation(params: {
  rawToken: string;
  acceptingUserId: string;
}): Promise<{ organizationId: string; membershipId: string }> {
  const tokenHash = hashInvitationToken(params.rawToken);
  const db = getDb();

  const [inv] = await db
    .select()
    .from(invitations)
    .where(eq(invitations.tokenHash, tokenHash))
    .limit(1);

  if (!inv) {
    throw new NotFoundError("Invitation not found.");
  }
  if (inv.status !== "pending") {
    throw new ValidationError("Invitation is no longer valid.");
  }
  if (inv.expiresAt.getTime() <= Date.now()) {
    await db.update(invitations).set({ status: "expired" }).where(eq(invitations.id, inv.id));
    throw new ValidationError("Invitation has expired.");
  }

  const [acceptingUser] = await db
    .select({ id: users.id, emailNormalized: users.emailNormalized })
    .from(users)
    .where(eq(users.id, params.acceptingUserId))
    .limit(1);

  if (!acceptingUser || acceptingUser.emailNormalized !== inv.emailNormalized) {
    throw new AuthorizationError("Invitation email does not match authenticated identity.");
  }

  const result = await withTransaction(
    async (tx) => {
      const existing = await tx
        .select({ id: organizationMemberships.id })
        .from(organizationMemberships)
        .where(
          and(
            eq(organizationMemberships.organizationId, inv.organizationId),
            eq(organizationMemberships.userId, acceptingUser.id)
          )
        )
        .limit(1);

      if (existing.length > 0) {
        throw new ValidationError("User is already a member of this organization.");
      }

      const [membership] = await tx
        .insert(organizationMemberships)
        .values({
          organizationId: inv.organizationId,
          userId: acceptingUser.id,
          status: "active",
        })
        .returning({ id: organizationMemberships.id });

      await tx.insert(membershipRoles).values({
        membershipId: membership.id,
        roleId: inv.roleId,
        grantedBy: inv.invitedBy,
      });

      await tx
        .update(invitations)
        .set({ status: "accepted", acceptedAt: new Date() })
        .where(eq(invitations.id, inv.id));

      return { organizationId: inv.organizationId, membershipId: membership.id };
    },
    { db }
  );

  await recordSecurityEvent({
    eventType: "auth.invitation.accepted",
    actorUserId: acceptingUser.id,
    organizationId: inv.organizationId,
    targetId: inv.id,
    outcome: "success",
  });

  return result;
}
