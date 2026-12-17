import { sql } from "drizzle-orm";
import {
  check,
  index,
  integer,
  jsonb,
  numeric,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { manufacturingSchema } from "@/server/db/schema/namespaces";
import type { PublicationStatus } from "@/server/db/schema/platform/cms";

export const ENQUIRY_TYPES = [
  "general_contact",
  "product_enquiry",
  "business_enquiry",
  "wholesale_enquiry",
] as const;
export type EnquiryType = (typeof ENQUIRY_TYPES)[number];

export const ENQUIRY_STATUSES = ["new", "in_review", "responded", "closed"] as const;
export type EnquiryStatus = (typeof ENQUIRY_STATUSES)[number];

export const DISTRIBUTOR_APPLICATION_STATUSES = [
  "pending_review",
  "under_review",
  "approved",
  "rejected",
] as const;
export type DistributorApplicationStatus = (typeof DISTRIBUTOR_APPLICATION_STATUSES)[number];

export interface ProductImageMeta {
  url: string;
  alt: string;
}

export interface ProductSpecificationItem {
  label: string;
  value: string;
}

export const publicCategories = manufacturingSchema.table(
  "public_categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    displayOrder: integer("display_order").notNull().default(0),
    status: text("status").$type<PublicationStatus>().notNull().default("draft"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_public_categories_slug").on(table.slug),
    check(
      "chk_manufacturing_public_categories_status",
      sql`${table.status} IN ('draft', 'published', 'archived')`
    ),
  ]
);

export const publicProducts = manufacturingSchema.table(
  "public_products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    categoryId: uuid("category_id")
      .notNull()
      .references(() => publicCategories.id, { onDelete: "restrict", onUpdate: "cascade" }),
    slug: text("slug").notNull(),
    name: text("name").notNull(),
    shortDescription: text("short_description").notNull(),
    description: text("description").notNull(),
    specifications: jsonb("specifications")
      .$type<ProductSpecificationItem[]>()
      .notNull()
      .default([]),
    materialInfo: text("material_info"),
    packagingInfo: text("packaging_info"),
    images: jsonb("images").$type<ProductImageMeta[]>().notNull().default([]),
    variants: jsonb("variants").$type<string[]>().notNull().default([]),
    publicPriceInr: numeric("public_price_inr", { precision: 12, scale: 2 }),
    seoTitle: text("seo_title"),
    seoDescription: text("seo_description"),
    displayOrder: integer("display_order").notNull().default(0),
    status: text("status").$type<PublicationStatus>().notNull().default("draft"),
    publishedAt: timestamp("published_at", { withTimezone: true, mode: "date" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_public_products_slug").on(table.slug),
    index("idx_manufacturing_public_products_category_status").on(table.categoryId, table.status),
    check(
      "chk_manufacturing_public_products_status",
      sql`${table.status} IN ('draft', 'published', 'archived')`
    ),
  ]
);

export const publicEnquiries = manufacturingSchema.table(
  "public_enquiries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    referenceNumber: text("reference_number").notNull(),
    enquiryType: text("enquiry_type").$type<EnquiryType>().notNull(),
    contactName: text("contact_name").notNull(),
    businessName: text("business_name"),
    email: text("email").notNull(),
    phone: text("phone"),
    businessType: text("business_type"),
    city: text("city"),
    state: text("state"),
    productPublicationId: uuid("product_publication_id").references(() => publicProducts.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    interestedCategory: text("interested_category"),
    estimatedQuantity: text("estimated_quantity"),
    quantityUnit: text("quantity_unit"),
    preferredContactMethod: text("preferred_contact_method"),
    subject: text("subject"),
    message: text("message").notNull(),
    idempotencyKey: text("idempotency_key"),
    status: text("status").$type<EnquiryStatus>().notNull().default("new"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_public_enquiries_ref").on(table.referenceNumber),
    uniqueIndex("uq_manufacturing_public_enquiries_idempotency").on(table.idempotencyKey),
    index("idx_manufacturing_public_enquiries_status_created").on(table.status, table.createdAt),
    check(
      "chk_manufacturing_public_enquiries_type",
      sql`${table.enquiryType} IN ('general_contact', 'product_enquiry', 'business_enquiry', 'wholesale_enquiry')`
    ),
    check(
      "chk_manufacturing_public_enquiries_status",
      sql`${table.status} IN ('new', 'in_review', 'responded', 'closed')`
    ),
  ]
);

export const distributorApplications = manufacturingSchema.table(
  "distributor_applications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    referenceNumber: text("reference_number").notNull(),
    applicantName: text("applicant_name").notNull(),
    businessName: text("business_name").notNull(),
    email: text("email").notNull(),
    phone: text("phone").notNull(),
    city: text("city").notNull(),
    district: text("district"),
    state: text("state").notNull(),
    existingBusinessType: text("existing_business_type").notNull(),
    distributionExperience: text("distribution_experience"),
    intendedServiceArea: text("intended_service_area").notNull(),
    interestedCategories: jsonb("interested_categories").$type<string[]>().notNull().default([]),
    additionalInfo: text("additional_info"),
    idempotencyKey: text("idempotency_key"),
    status: text("status")
      .$type<DistributorApplicationStatus>()
      .notNull()
      .default("pending_review"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_distributor_apps_ref").on(table.referenceNumber),
    uniqueIndex("uq_manufacturing_distributor_apps_idempotency").on(table.idempotencyKey),
    index("idx_manufacturing_distributor_apps_status_created").on(table.status, table.createdAt),
    check(
      "chk_manufacturing_distributor_apps_status",
      sql`${table.status} IN ('pending_review', 'under_review', 'approved', 'rejected')`
    ),
  ]
);
