import { integer, jsonb, text, timestamp, uniqueIndex, uuid, index } from "drizzle-orm/pg-core";
import { manufacturingSchema } from "@/server/db/schema/namespaces";
import { organizations } from "@/server/db/schema/platform/organizations";
import { users } from "@/server/db/schema/platform/users";

export const FACTORY_SETTING_DOMAINS = [
  "system",
  "branding",
  "production",
  "inventory",
  "sales_purchase",
  "marketplace",
  "finance",
  "notifications",
  "security",
  "advanced",
] as const;
export type FactorySettingDomain = (typeof FACTORY_SETTING_DOMAINS)[number];

/**
 * Centralized versioned JSONB configuration store per factory & domain.
 * Keeps `factory_profiles` authoritative for core identity (name, GSTIN, PAN,
 * currency, timezone, contact, address) while storing extended ERP settings
 * without duplicating tables or breaking existing records.
 */
export const factorySettingsStore = manufacturingSchema.table(
  "factory_settings_store",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    domain: text("domain").$type<FactorySettingDomain>().notNull(),
    configJson: jsonb("config_json").$type<Record<string, unknown>>().notNull().default({}),
    version: integer("version").notNull().default(1),
    updatedByUserId: uuid("updated_by_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_factory_settings_store_org_domain").on(table.organizationId, table.domain),
    index("idx_factory_settings_store_org").on(table.organizationId),
  ]
);
