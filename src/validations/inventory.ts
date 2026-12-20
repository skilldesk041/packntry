import { z } from "zod";
import {
  DAMAGE_WASTAGE_TYPES,
  INVENTORY_MOVEMENT_TYPES,
  STOCK_ADJUSTMENT_STATUSES,
  WAREHOUSE_STATUSES,
  WAREHOUSE_TYPES,
} from "@/server/db/schema";

const decimalStringSchema = z
  .union([z.string(), z.number()])
  .transform((v) => String(v).trim())
  .refine((v) => /^\d+(?:\.\d{1,6})?$/.test(v), "Must be a valid non-negative decimal.");

const positiveDecimalSchema = z
  .union([z.string(), z.number()])
  .transform((v) => String(v).trim())
  .refine(
    (v) => /^\d+(?:\.\d{1,6})?$/.test(v) && Number(v) > 0,
    "Must be a valid positive number."
  );

const isoDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format.");

export const createWarehouseSchema = z.object({
  code: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(160),
  warehouseType: z.enum(WAREHOUSE_TYPES),
  address: z.string().trim().max(500).optional().nullable(),
  isDefault: z.boolean().default(false),
});

export const updateWarehouseSchema = z.object({
  warehouseId: z.string().uuid(),
  name: z.string().trim().min(2).max(160).optional(),
  status: z.enum(WAREHOUSE_STATUSES).optional(),
  isDefault: z.boolean().optional(),
});

export const createStorageLocationSchema = z.object({
  warehouseId: z.string().uuid(),
  code: z.string().trim().min(1).max(40),
  name: z.string().trim().min(2).max(160),
  zone: z.string().trim().max(60).optional().nullable(),
  rack: z.string().trim().max(60).optional().nullable(),
  shelf: z.string().trim().max(60).optional().nullable(),
  bin: z.string().trim().max(60).optional().nullable(),
  isQuarantine: z.boolean().default(false),
  isDamagedZone: z.boolean().default(false),
});

export const createInventoryItemSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid().optional().nullable(),
  sku: z.string().trim().min(2).max(80),
  baseUnitId: z.string().uuid(),
  purchaseUnitId: z.string().uuid().optional().nullable(),
  sellingUnitId: z.string().uuid().optional().nullable(),
  defaultWarehouseId: z.string().uuid().optional().nullable(),
  defaultLocationId: z.string().uuid().optional().nullable(),
  minStockLevel: decimalStringSchema.default("0"),
  reorderLevel: decimalStringSchema.default("0"),
  maxStockLevel: decimalStringSchema.optional().nullable(),
  batchTracked: z.boolean().default(false),
  expiryTracked: z.boolean().default(false),
  estimatedSellingPrice: decimalStringSchema.optional().nullable(),
  allowNegativeStock: z.boolean().default(false),
});

export const postStockMovementSchema = z.object({
  inventoryItemId: z.string().uuid(),
  warehouseId: z.string().uuid(),
  locationId: z.string().uuid().optional().nullable(),
  batchId: z.string().uuid().optional().nullable(),
  movementType: z.enum(INVENTORY_MOVEMENT_TYPES),
  quantity: positiveDecimalSchema,
  unitId: z.string().uuid(),
  conversionFactorToBase: positiveDecimalSchema.default("1"),
  unitCost: decimalStringSchema.default("0"),
  sourceModule: z.string().trim().min(2).max(80).default("inventory_manual"),
  sourceRecordId: z.string().trim().max(120).optional().nullable(),
  reason: z.string().trim().min(2).max(500).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
  idempotencyKey: z.string().trim().min(4).max(160).optional().nullable(),
  supplierBatchNumber: z.string().trim().max(100).optional().nullable(),
  expiryDate: isoDateSchema.optional().nullable(),
});

export const reserveStockSchema = z.object({
  inventoryItemId: z.string().uuid(),
  warehouseId: z.string().uuid(),
  batchId: z.string().uuid().optional().nullable(),
  quantity: positiveDecimalSchema,
  sourceModule: z.string().trim().min(2).max(80),
  sourceRecordId: z.string().trim().min(1).max(120),
  idempotencyKey: z.string().trim().max(160).optional().nullable(),
});

export const releaseReservationSchema = z.object({
  reservationId: z.string().uuid(),
  idempotencyKey: z.string().trim().max(160).optional().nullable(),
});

export const createStockTransferSchema = z.object({
  fromWarehouseId: z.string().uuid(),
  toWarehouseId: z.string().uuid(),
  notes: z.string().trim().max(1000).optional().nullable(),
  lines: z
    .array(
      z.object({
        inventoryItemId: z.string().uuid(),
        batchId: z.string().uuid().optional().nullable(),
        requestedQuantity: positiveDecimalSchema,
      })
    )
    .min(1),
});

export const transitionTransferSchema = z.object({
  transferId: z.string().uuid(),
  action: z.enum(["submit", "approve", "dispatch", "receive", "cancel", "reject"]),
  receivedLines: z
    .array(
      z.object({
        transferLineId: z.string().uuid(),
        receivedQuantity: decimalStringSchema,
        damagedQuantity: decimalStringSchema.default("0"),
      })
    )
    .optional(),
});

export const createStockCountSchema = z.object({
  warehouseId: z.string().uuid(),
  countDate: isoDateSchema,
  notes: z.string().trim().max(1000).optional().nullable(),
  lines: z
    .array(
      z.object({
        inventoryItemId: z.string().uuid(),
        countedQuantity: decimalStringSchema,
      })
    )
    .min(1),
});

export const createStockAdjustmentSchema = z.object({
  warehouseId: z.string().uuid(),
  countSessionId: z.string().uuid().optional().nullable(),
  reason: z.string().trim().min(3).max(500),
  notes: z.string().trim().max(1000).optional().nullable(),
  lines: z
    .array(
      z.object({
        inventoryItemId: z.string().uuid(),
        batchId: z.string().uuid().optional().nullable(),
        countedQuantity: decimalStringSchema,
      })
    )
    .min(1),
});

export const decideStockAdjustmentSchema = z.object({
  adjustmentId: z.string().uuid(),
  decision: z.enum([
    "approved" as (typeof STOCK_ADJUSTMENT_STATUSES)[number],
    "rejected" as (typeof STOCK_ADJUSTMENT_STATUSES)[number],
  ]),
});

export const recordDamageSchema = z.object({
  inventoryItemId: z.string().uuid(),
  warehouseId: z.string().uuid(),
  batchId: z.string().uuid().optional().nullable(),
  recordType: z.enum(DAMAGE_WASTAGE_TYPES),
  quantity: positiveDecimalSchema,
  reason: z.string().trim().min(3).max(500),
  quarantineInsteadOfDamage: z.boolean().default(false),
});

export const writeOffDamageSchema = z.object({
  damageRecordId: z.string().uuid(),
});

export const postGrnToInventorySchema = z.object({
  goodsReceiptId: z.string().uuid(),
  warehouseId: z.string().uuid(),
  idempotencyKey: z.string().trim().max(160).optional(),
});

export const reverseMovementSchema = z.object({
  movementId: z.string().uuid(),
  reason: z.string().trim().min(3).max(500),
});
