import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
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
import { publicProducts } from "@/server/db/schema/manufacturing/public-catalogue";
import { organizations } from "@/server/db/schema/platform/organizations";
import { users } from "@/server/db/schema/platform/users";

export const PRODUCT_TYPES = [
  "raw_material",
  "semi_finished",
  "finished_good",
  "packaging_material",
  "consumable",
  "spare_part",
  "trading_good",
  "service",
] as const;
export type ProductType = (typeof PRODUCT_TYPES)[number];

export const PRODUCT_STATUSES = [
  "draft",
  "active",
  "inactive",
  "discontinued",
  "archived",
] as const;
export type ProductStatus = (typeof PRODUCT_STATUSES)[number];

export const MEASUREMENT_DIMENSIONS = ["count", "weight", "length", "area", "volume"] as const;
export type MeasurementDimension = (typeof MEASUREMENT_DIMENSIONS)[number];

export const ATTRIBUTE_DATA_TYPES = [
  "text",
  "number",
  "decimal",
  "boolean",
  "select",
  "measurement",
] as const;
export type AttributeDataType = (typeof ATTRIBUTE_DATA_TYPES)[number];

export const productCategories = manufacturingSchema.table(
  "product_categories",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    parentId: uuid("parent_id"),
    description: text("description"),
    displayOrder: integer("display_order").notNull().default(0),
    isPublicEligible: boolean("is_public_eligible").notNull().default(false),
    status: text("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_product_categories_org_code").on(
      table.organizationId,
      table.code
    ),
    check(
      "chk_manufacturing_product_categories_status",
      sql`${table.status} IN ('active', 'inactive', 'archived')`
    ),
    check(
      "chk_manufacturing_product_categories_no_self_parent",
      sql`${table.parentId} IS NULL OR ${table.parentId} <> ${table.id}`
    ),
  ]
);

export const measurementUnits = manufacturingSchema.table(
  "measurement_units",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    dimension: text("dimension").$type<MeasurementDimension>().notNull(),
    baseUnitCode: text("base_unit_code"),
    conversionFactorToBase: numeric("conversion_factor_to_base", { precision: 18, scale: 6 })
      .notNull()
      .default("1"),
    allowFractional: boolean("allow_fractional").notNull().default(false),
    decimalPlaces: integer("decimal_places").notNull().default(0),
    isSystem: boolean("is_system").notNull().default(false),
    status: text("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_measurement_units_org_code").on(table.organizationId, table.code),
    check(
      "chk_manufacturing_measurement_units_dimension",
      sql`${table.dimension} IN ('count', 'weight', 'length', 'area', 'volume')`
    ),
    check(
      "chk_manufacturing_measurement_units_factor_pos",
      sql`${table.conversionFactorToBase} > 0`
    ),
  ]
);

export const taxMasters = manufacturingSchema.table(
  "tax_masters",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    taxType: text("tax_type").notNull(),
    ratePercent: numeric("rate_percent", { precision: 6, scale: 3 }).notNull(),
    hsnSacCode: text("hsn_sac_code"),
    effectiveFrom: date("effective_from"),
    effectiveTo: date("effective_to"),
    status: text("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_tax_masters_org_code").on(table.organizationId, table.code),
    check("chk_manufacturing_tax_masters_rate", sql`${table.ratePercent} >= 0`),
    check(
      "chk_manufacturing_tax_masters_status",
      sql`${table.status} IN ('active', 'inactive', 'archived')`
    ),
  ]
);

export const productAttributes = manufacturingSchema.table(
  "product_attributes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    dataType: text("data_type").$type<AttributeDataType>().notNull(),
    allowedValues: jsonb("allowed_values").$type<string[]>().notNull().default([]),
    unitSymbol: text("unit_symbol"),
    isRequired: boolean("is_required").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_product_attributes_org_code").on(
      table.organizationId,
      table.code
    ),
  ]
);

export const products = manufacturingSchema.table(
  "products",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    productCode: text("product_code").notNull(),
    name: text("name").notNull(),
    productType: text("product_type").$type<ProductType>().notNull(),
    categoryId: uuid("category_id").references(() => productCategories.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    baseUnitId: uuid("base_unit_id")
      .notNull()
      .references(() => measurementUnits.id, { onDelete: "restrict", onUpdate: "cascade" }),
    taxId: uuid("tax_id").references(() => taxMasters.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    hsnSacCode: text("hsn_sac_code"),
    brand: text("brand"),
    description: text("description"),
    purchasable: boolean("purchasable").notNull().default(false),
    sellable: boolean("sellable").notNull().default(false),
    manufacturable: boolean("manufacturable").notNull().default(false),
    inventoryTracked: boolean("inventory_tracked").notNull().default(true),
    batchTracked: boolean("batch_tracked").notNull().default(false),
    expiryTracked: boolean("expiry_tracked").notNull().default(false),
    publicCatalogueEligible: boolean("public_catalogue_eligible").notNull().default(false),
    reorderLevel: numeric("reorder_level", { precision: 18, scale: 4 }),
    minStockLevel: numeric("min_stock_level", { precision: 18, scale: 4 }),
    maxStockLevel: numeric("max_stock_level", { precision: 18, scale: 4 }),
    quantityPrecision: integer("quantity_precision").notNull().default(0),
    publicPublicationId: uuid("public_publication_id").references(() => publicProducts.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    status: text("status").$type<ProductStatus>().notNull().default("draft"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_products_org_code").on(table.organizationId, table.productCode),
    index("idx_manufacturing_products_org_status").on(table.organizationId, table.status),
    check(
      "chk_manufacturing_products_status",
      sql`${table.status} IN ('draft', 'active', 'inactive', 'discontinued', 'archived')`
    ),
  ]
);

export const productVariants = manufacturingSchema.table(
  "product_variants",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "cascade", onUpdate: "cascade" }),
    sku: text("sku").notNull(),
    barcode: text("barcode"),
    barcodeSource: text("barcode_source"),
    variantName: text("variant_name").notNull(),
    attributes: jsonb("attributes").$type<Record<string, string>>().notNull().default({}),
    referencePurchaseCost: numeric("reference_purchase_cost", { precision: 14, scale: 4 }),
    referenceManufacturingCost: numeric("reference_manufacturing_cost", {
      precision: 14,
      scale: 4,
    }),
    retailPrice: numeric("retail_price", { precision: 14, scale: 2 }),
    wholesalePrice: numeric("wholesale_price", { precision: 14, scale: 2 }),
    minSellingPrice: numeric("min_selling_price", { precision: 14, scale: 2 }),
    taxInclusive: boolean("tax_inclusive").notNull().default(false),
    status: text("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_product_variants_org_sku").on(table.organizationId, table.sku),
    uniqueIndex("uq_manufacturing_product_variants_org_barcode").on(
      table.organizationId,
      table.barcode
    ),
    index("idx_manufacturing_product_variants_product").on(table.productId),
  ]
);

export const productPackaging = manufacturingSchema.table(
  "product_packaging",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    variantId: uuid("variant_id")
      .notNull()
      .references(() => productVariants.id, { onDelete: "cascade", onUpdate: "cascade" }),
    unitName: text("unit_name").notNull(),
    conversionToBase: numeric("conversion_to_base", { precision: 18, scale: 6 }).notNull(),
    barcode: text("barcode"),
    purchasable: boolean("purchasable").notNull().default(true),
    sellable: boolean("sellable").notNull().default(true),
    status: text("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_product_packaging_variant_unit").on(
      table.variantId,
      table.unitName
    ),
    check("chk_manufacturing_product_packaging_pos", sql`${table.conversionToBase} > 0`),
  ]
);

export const productPriceHistory = manufacturingSchema.table(
  "product_price_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    variantId: uuid("variant_id")
      .notNull()
      .references(() => productVariants.id, { onDelete: "cascade", onUpdate: "cascade" }),
    priceType: text("price_type").notNull(),
    previousValue: numeric("previous_value", { precision: 14, scale: 2 }),
    newValue: numeric("new_value", { precision: 14, scale: 2 }).notNull(),
    currency: text("currency").notNull().default("INR"),
    changedBy: uuid("changed_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    reason: text("reason"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [index("idx_manufacturing_product_price_history_variant").on(table.variantId)]
);
