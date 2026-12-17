import { sql } from "drizzle-orm";
import {
  check,
  integer,
  jsonb,
  numeric,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { manufacturingSchema, platformSchema, saasSchema } from "@/server/db/schema/namespaces";
import type { PublicationStatus } from "@/server/db/schema/platform/cms";
import { users } from "@/server/db/schema/platform/users";
import {
  distributorApplications,
  publicEnquiries,
} from "@/server/db/schema/manufacturing/public-catalogue";

export const mediaAssets = platformSchema.table(
  "media_assets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    filename: text("filename").notNull(),
    storageKey: text("storage_key").notNull(),
    mimeType: text("mime_type").notNull(),
    byteSize: integer("byte_size").notNull(),
    altText: text("alt_text"),
    uploadedBy: uuid("uploaded_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_platform_media_assets_storage_key").on(table.storageKey),
    check("chk_platform_media_assets_byte_size", sql`${table.byteSize} > 0`),
  ]
);

export const integrationConfigs = platformSchema.table(
  "integration_configs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    integrationKey: text("integration_key").notNull(),
    displayName: text("display_name").notNull(),
    category: text("category").notNull(),
    status: text("status").notNull().default("not_configured"),
    publicConfig: jsonb("public_config").$type<Record<string, unknown>>().notNull().default({}),
    updatedBy: uuid("updated_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_platform_integration_configs_key").on(table.integrationKey),
    check(
      "chk_platform_integration_configs_status",
      sql`${table.status} IN ('not_configured', 'configured', 'verification_pending', 'verified', 'error', 'disabled')`
    ),
  ]
);

export const enquiryNotes = manufacturingSchema.table("enquiry_notes", {
  id: uuid("id").defaultRandom().primaryKey(),
  enquiryId: uuid("enquiry_id")
    .notNull()
    .references(() => publicEnquiries.id, { onDelete: "cascade", onUpdate: "cascade" }),
  authorUserId: uuid("author_user_id").references(() => users.id, {
    onDelete: "set null",
    onUpdate: "cascade",
  }),
  note: text("note").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
});

export const enquiryStatusHistory = manufacturingSchema.table("enquiry_status_history", {
  id: uuid("id").defaultRandom().primaryKey(),
  enquiryId: uuid("enquiry_id")
    .notNull()
    .references(() => publicEnquiries.id, { onDelete: "cascade", onUpdate: "cascade" }),
  fromStatus: text("from_status").notNull(),
  toStatus: text("to_status").notNull(),
  changedBy: uuid("changed_by").references(() => users.id, {
    onDelete: "set null",
    onUpdate: "cascade",
  }),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
});

export const distributorReviewHistory = manufacturingSchema.table("distributor_review_history", {
  id: uuid("id").defaultRandom().primaryKey(),
  applicationId: uuid("application_id")
    .notNull()
    .references(() => distributorApplications.id, { onDelete: "cascade", onUpdate: "cascade" }),
  fromStatus: text("from_status").notNull(),
  toStatus: text("to_status").notNull(),
  notes: text("notes"),
  reviewedBy: uuid("reviewed_by").references(() => users.id, {
    onDelete: "set null",
    onUpdate: "cascade",
  }),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
});

export const softwareProducts = saasSchema.table(
  "software_products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    description: text("description").notNull(),
    logoUrl: text("logo_url"),
    externalUrl: text("external_url"),
    supportEmail: text("support_email"),
    features: jsonb("features").$type<string[]>().notNull().default([]),
    availabilityStatus: text("availability_status").notNull().default("planned"),
    publicationStatus: text("publication_status")
      .$type<PublicationStatus>()
      .notNull()
      .default("draft"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_saas_software_products_slug").on(table.slug),
    check(
      "chk_saas_software_products_pub_status",
      sql`${table.publicationStatus} IN ('draft', 'published', 'archived')`
    ),
  ]
);

export const saasPlans = saasSchema.table(
  "saas_plans",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    productId: uuid("product_id")
      .notNull()
      .references(() => softwareProducts.id, { onDelete: "restrict", onUpdate: "cascade" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    billingInterval: text("billing_interval").notNull(),
    currency: text("currency").notNull().default("INR"),
    priceInr: numeric("price_inr", { precision: 12, scale: 2 }),
    trialDays: integer("trial_days").notNull().default(0),
    entitlements: jsonb("entitlements").$type<Record<string, unknown>>().notNull().default({}),
    usageLimits: jsonb("usage_limits").$type<Record<string, number>>().notNull().default({}),
    displayOrder: integer("display_order").notNull().default(0),
    status: text("status").$type<PublicationStatus>().notNull().default("draft"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_saas_plans_code").on(table.code),
    check(
      "chk_saas_plans_interval",
      sql`${table.billingInterval} IN ('monthly', 'yearly', 'one_time')`
    ),
    check("chk_saas_plans_status", sql`${table.status} IN ('draft', 'published', 'archived')`),
  ]
);

export const saasCoupons = saasSchema.table(
  "saas_coupons",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    codeNormalized: text("code_normalized").notNull(),
    productId: uuid("product_id").references(() => softwareProducts.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    discountType: text("discount_type").notNull(),
    discountValue: numeric("discount_value", { precision: 12, scale: 2 }).notNull(),
    validFrom: timestamp("valid_from", { withTimezone: true, mode: "date" }),
    validUntil: timestamp("valid_until", { withTimezone: true, mode: "date" }),
    maxUses: integer("max_uses"),
    status: text("status").notNull().default("inactive"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_saas_coupons_code").on(table.codeNormalized),
    check(
      "chk_saas_coupons_discount_type",
      sql`${table.discountType} IN ('percentage', 'fixed_inr')`
    ),
    check("chk_saas_coupons_status", sql`${table.status} IN ('active', 'inactive', 'expired')`),
    check("chk_saas_coupons_value_positive", sql`${table.discountValue} > 0`),
  ]
);
