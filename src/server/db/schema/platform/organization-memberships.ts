import { sql } from "drizzle-orm";
import { check, index, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { platformSchema } from "@/server/db/schema/namespaces";
import { organizations } from "@/server/db/schema/platform/organizations";
import { users } from "@/server/db/schema/platform/users";

export const MEMBERSHIP_STATUSES = ["invited", "active", "suspended", "removed"] as const;
export type MembershipStatus = (typeof MEMBERSHIP_STATUSES)[number];

export const organizationMemberships = platformSchema.table(
  "organization_memberships",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict", onUpdate: "cascade" }),
    status: text("status").$type<MembershipStatus>().notNull().default("invited"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_platform_org_memberships_org_user").on(table.organizationId, table.userId),
    index("idx_platform_org_memberships_user_id").on(table.userId),
    check(
      "chk_platform_org_memberships_status",
      sql`${table.status} IN ('invited', 'active', 'suspended', 'removed')`
    ),
  ]
);

export type OrganizationMembershipRecord = typeof organizationMemberships.$inferSelect;
export type NewOrganizationMembershipRecord = typeof organizationMemberships.$inferInsert;
