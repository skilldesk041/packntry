import { z } from "zod";
import {
  ATTRIBUTE_DATA_TYPES,
  MEASUREMENT_DIMENSIONS,
  PRODUCT_STATUSES,
  PRODUCT_TYPES,
} from "@/server/db/schema";

const decimalString = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,4})?$/, "Must be a non-negative decimal value");

export const productCategoryMutationSchema = z.object({
  id: z.string().uuid().optional(),
  code: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .regex(/^[A-Z0-9_-]+$/, "Category code must use uppercase letters, numbers, _ or -"),
  name: z.string().trim().min(2).max(120),
  parentId: z.string().uuid().optional().or(z.literal("")),
  description: z.string().trim().max(400).optional(),
  displayOrder: z.coerce.number().int().min(0).max(10000).default(0),
  isPublicEligible: z.boolean().default(false),
  status: z.enum(["active", "inactive", "archived"]).default("active"),
});

export function wouldCreateCategoryCycle(
  categoryId: string,
  proposedParentId: string | null,
  parentMap: ReadonlyMap<string, string | null>
): boolean {
  if (!proposedParentId) return false;
  if (proposedParentId === categoryId) return true;
  const visited = new Set<string>([categoryId]);
  let cursor: string | null | undefined = proposedParentId;
  while (cursor) {
    if (visited.has(cursor)) return true;
    visited.add(cursor);
    cursor = parentMap.get(cursor) ?? null;
  }
  return false;
}

export const measurementUnitMutationSchema = z.object({
  code: z
    .string()
    .trim()
    .min(1)
    .max(20)
    .regex(/^[A-Za-z0-9_-]+$/),
  name: z.string().trim().min(1).max(60),
  dimension: z.enum(MEASUREMENT_DIMENSIONS),
  baseUnitCode: z.string().trim().max(20).optional(),
  conversionFactorToBase: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,6})?$/)
    .refine((v) => Number(v) > 0, "Conversion factor must be positive")
    .default("1"),
  allowFractional: z.boolean().default(false),
  decimalPlaces: z.coerce.number().int().min(0).max(6).default(0),
});

export const taxMasterMutationSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(30)
    .regex(/^[A-Z0-9_-]+$/),
  name: z.string().trim().min(2).max(100),
  taxType: z.enum(["gst", "igst", "cgst_sgst", "exempt"]),
  ratePercent: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,3})?$/)
    .refine((v) => Number(v) >= 0 && Number(v) <= 100, "Rate must be 0 to 100"),
  hsnSacCode: z
    .string()
    .trim()
    .regex(/^\d{4,8}$/, "HSN/SAC must be 4 to 8 digits")
    .optional()
    .or(z.literal("")),
  status: z.enum(["active", "inactive", "archived"]).default("active"),
});

export const productAttributeMutationSchema = z.object({
  code: z
    .string()
    .trim()
    .min(2)
    .max(40)
    .regex(/^[a-z0-9_]+$/),
  name: z.string().trim().min(2).max(80),
  dataType: z.enum(ATTRIBUTE_DATA_TYPES),
  allowedValues: z.array(z.string().trim().max(60)).max(50).default([]),
  unitSymbol: z.string().trim().max(16).optional(),
  isRequired: z.boolean().default(false),
});

export const productCreateSchema = z
  .object({
    productCode: z
      .string()
      .trim()
      .min(2)
      .max(40)
      .regex(/^[A-Z0-9_-]+$/),
    name: z.string().trim().min(2).max(160),
    productType: z.enum(PRODUCT_TYPES),
    categoryId: z.string().uuid().optional().or(z.literal("")),
    baseUnitId: z.string().uuid(),
    taxId: z.string().uuid().optional().or(z.literal("")),
    hsnSacCode: z
      .string()
      .trim()
      .regex(/^\d{4,8}$/)
      .optional()
      .or(z.literal("")),
    brand: z.string().trim().max(80).optional(),
    description: z.string().trim().max(4000).optional(),
    purchasable: z.boolean().default(false),
    sellable: z.boolean().default(false),
    manufacturable: z.boolean().default(false),
    inventoryTracked: z.boolean().default(true),
    batchTracked: z.boolean().default(false),
    expiryTracked: z.boolean().default(false),
    publicCatalogueEligible: z.boolean().default(false),
    quantityPrecision: z.coerce.number().int().min(0).max(4).default(0),
    sku: z
      .string()
      .trim()
      .max(60)
      .regex(/^[A-Z0-9_-]+$/)
      .optional()
      .or(z.literal("")),
    barcode: z.string().trim().max(64).optional(),
    barcodeSource: z.enum(["internal", "external"]).optional(),
    referencePurchaseCost: decimalString.optional().or(z.literal("")),
    referenceManufacturingCost: decimalString.optional().or(z.literal("")),
    retailPrice: decimalString.optional().or(z.literal("")),
    wholesalePrice: decimalString.optional().or(z.literal("")),
    minSellingPrice: decimalString.optional().or(z.literal("")),
    taxInclusive: z.boolean().default(false),
    status: z.enum(PRODUCT_STATUSES).default("draft"),
  })
  .refine(
    (data) => !(data.productType === "service" && data.inventoryTracked),
    "Services cannot have physical inventory tracking enabled."
  );

export const productPackagingMutationSchema = z.object({
  variantId: z.string().uuid(),
  unitName: z.string().trim().min(1).max(40),
  conversionToBase: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,6})?$/)
    .refine((v) => Number(v) > 0, "Conversion factor must be positive"),
  barcode: z.string().trim().max(64).optional(),
  purchasable: z.boolean().default(true),
  sellable: z.boolean().default(true),
});

export const variantPricingUpdateSchema = z.object({
  variantId: z.string().uuid(),
  retailPrice: decimalString.optional().or(z.literal("")),
  wholesalePrice: decimalString.optional().or(z.literal("")),
  minSellingPrice: decimalString.optional().or(z.literal("")),
  referencePurchaseCost: decimalString.optional().or(z.literal("")),
  referenceManufacturingCost: decimalString.optional().or(z.literal("")),
  taxInclusive: z.boolean().default(false),
  reason: z.string().trim().max(300).optional(),
});

export const productImportRowSchema = z.object({
  productCode: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(160),
  productType: z.enum(PRODUCT_TYPES),
  baseUnitCode: z.string().trim().min(1).max(20),
  sku: z.string().trim().min(2).max(60),
  barcode: z.string().trim().max(64).optional(),
  retailPrice: decimalString.optional().or(z.literal("")),
});
