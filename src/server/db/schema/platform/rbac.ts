import { sql } from "drizzle-orm";
import { check, index, primaryKey, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { platformSchema } from "@/server/db/schema/namespaces";
import { organizationMemberships } from "@/server/db/schema/platform/organization-memberships";
import { organizations } from "@/server/db/schema/platform/organizations";
import { users } from "@/server/db/schema/platform/users";

export const ROLE_SCOPES = ["platform", "organization"] as const;
export type RoleScope = (typeof ROLE_SCOPES)[number];

export const ROLE_DOMAINS = ["platform", "manufacturing_commerce", "saas"] as const;
export type RoleDomain = (typeof ROLE_DOMAINS)[number];

export const INVITATION_STATUSES = ["pending", "accepted", "revoked", "expired"] as const;
export type InvitationStatus = (typeof INVITATION_STATUSES)[number];

export const roles = platformSchema.table(
  "roles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull(),
    name: text("name").notNull(),
    scope: text("scope").$type<RoleScope>().notNull(),
    domain: text("domain").$type<RoleDomain>().notNull(),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_platform_roles_code").on(table.code),
    check("chk_platform_roles_scope", sql`${table.scope} IN ('platform', 'organization')`),
    check(
      "chk_platform_roles_domain",
      sql`${table.domain} IN ('platform', 'manufacturing_commerce', 'saas')`
    ),
  ]
);

export const permissions = platformSchema.table(
  "permissions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    code: text("code").notNull(),
    description: text("description"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("uq_platform_permissions_code").on(table.code)]
);

export const rolePermissions = platformSchema.table(
  "role_permissions",
  {
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "cascade", onUpdate: "cascade" }),
    permissionId: uuid("permission_id")
      .notNull()
      .references(() => permissions.id, { onDelete: "cascade", onUpdate: "cascade" }),
  },
  (table) => [
    primaryKey({
      name: "pk_platform_role_permissions",
      columns: [table.roleId, table.permissionId],
    }),
  ]
);

export const userPlatformRoles = platformSchema.table(
  "user_platform_roles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade", onUpdate: "cascade" }),
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "restrict", onUpdate: "cascade" }),
    grantedBy: uuid("granted_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_platform_user_platform_roles_user_role").on(table.userId, table.roleId),
    index("idx_platform_user_platform_roles_user_id").on(table.userId),
  ]
);

export const membershipRoles = platformSchema.table(
  "membership_roles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    membershipId: uuid("membership_id")
      .notNull()
      .references(() => organizationMemberships.id, { onDelete: "cascade", onUpdate: "cascade" }),
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "restrict", onUpdate: "cascade" }),
    grantedBy: uuid("granted_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_platform_membership_roles_membership_role").on(
      table.membershipId,
      table.roleId
    ),
    index("idx_platform_membership_roles_membership_id").on(table.membershipId),
  ]
);

export const invitations = platformSchema.table(
  "invitations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "cascade", onUpdate: "cascade" }),
    email: text("email").notNull(),
    emailNormalized: text("email_normalized").notNull(),
    roleId: uuid("role_id")
      .notNull()
      .references(() => roles.id, { onDelete: "restrict", onUpdate: "cascade" }),
    tokenHash: text("token_hash").notNull(),
    status: text("status").$type<InvitationStatus>().notNull().default("pending"),
    invitedBy: uuid("invited_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict", onUpdate: "cascade" }),
    expiresAt: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
    acceptedAt: timestamp("accepted_at", { withTimezone: true, mode: "date" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_platform_invitations_token_hash").on(table.tokenHash),
    index("idx_platform_invitations_org_email").on(table.organizationId, table.emailNormalized),
    check(
      "chk_platform_invitations_status",
      sql`${table.status} IN ('pending', 'accepted', 'revoked', 'expired')`
    ),
    check(
      "chk_platform_invitations_email_normalized",
      sql`${table.emailNormalized} = lower(btrim(${table.email})) AND ${table.emailNormalized} <> ''`
    ),
  ]
);
