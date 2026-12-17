import { sql } from "drizzle-orm";
import { check, text, timestamp, uniqueIndex, uuid } from "drizzle-orm/pg-core";
import { platformSchema } from "@/server/db/schema/namespaces";

export const ORGANIZATION_TYPES = [
  "packntry_internal",
  "customer_business",
  "saas_workspace",
] as const;
export type OrganizationType = (typeof ORGANIZATION_TYPES)[number];

export const ORGANIZATION_STATUSES = ["active", "suspended", "archived"] as const;
export type OrganizationStatus = (typeof ORGANIZATION_STATUSES)[number];

export const organizations = platformSchema.table(
  "organizations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    name: text("name").notNull(),
    slug: text("slug").notNull(),
    organizationType: text("organization_type").$type<OrganizationType>().notNull(),
    status: text("status").$type<OrganizationStatus>().notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_platform_organizations_slug").on(table.slug),
    check(
      "chk_platform_organizations_type",
      sql`${table.organizationType} IN ('packntry_internal', 'customer_business', 'saas_workspace')`
    ),
    check(
      "chk_platform_organizations_status",
      sql`${table.status} IN ('active', 'suspended', 'archived')`
    ),
    check(
      "chk_platform_organizations_slug_format",
      sql`${table.slug} = lower(btrim(${table.slug})) AND ${table.slug} <> ''`
    ),
  ]
);

export type OrganizationRecord = typeof organizations.$inferSelect;
export type NewOrganizationRecord = typeof organizations.$inferInsert;
