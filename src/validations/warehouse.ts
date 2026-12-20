import { z } from "zod";
import {
  FULFILLMENT_ORDER_TYPES,
  INBOUND_SOURCE_TYPES,
  PACKAGE_TYPES,
  PICKING_MODES,
  STORAGE_LOCATION_TYPES,
  WAREHOUSE_STAFF_ROLES,
} from "@/server/db/schema";

const decimalSchema = z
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

export const createHierarchicalLocationSchema = z.object({
  warehouseId: z.string().uuid(),
  parentLocationId: z.string().uuid().optional().nullable(),
  locationType: z.enum(STORAGE_LOCATION_TYPES),
  code: z.string().trim().min(2).max(60),
  name: z.string().trim().min(2).max(160),
  barcode: z.string().trim().max(120).optional().nullable(),
  zone: z.string().trim().max(40).optional().nullable(),
  rack: z.string().trim().max(40).optional().nullable(),
  shelf: z.string().trim().max(40).optional().nullable(),
  bin: z.string().trim().max(40).optional().nullable(),
  storageCapacity: decimalSchema.optional().nullable(),
  pickingPriority: z.coerce.number().int().min(1).max(1000).default(100),
  isQuarantine: z.boolean().default(false),
  isDamagedZone: z.boolean().default(false),
});

export const createInboundReceiptSchema = z.object({
  warehouseId: z.string().uuid(),
  sourceType: z.enum(INBOUND_SOURCE_TYPES),
  sourceDocumentId: z.string().uuid().optional().nullable(),
  sourceDocumentRef: z.string().trim().max(120).optional().nullable(),
  alreadyPostedUpstream: z.boolean().default(false),
  receivingDate: isoDateSchema,
  inspectionNotes: z.string().trim().max(1000).optional().nullable(),
  idempotencyKey: z.string().trim().min(4).max(160),
  lines: z
    .array(
      z.object({
        inventoryItemId: z.string().uuid(),
        batchNumber: z.string().trim().max(80).optional().nullable(),
        expectedQuantity: positiveDecimalSchema,
        receivedQuantity: positiveDecimalSchema,
        acceptedQuantity: decimalSchema,
        rejectedQuantity: decimalSchema.default("0"),
        damagedQuantity: decimalSchema.default("0"),
      })
    )
    .min(1),
});

export const completePutawaySchema = z.object({
  putawayTaskId: z.string().uuid(),
  targetLocationId: z.string().uuid(),
  putawayQuantity: positiveDecimalSchema,
  discrepancyNotes: z.string().trim().max(500).optional().nullable(),
});

export const createFulfillmentOrderSchema = z.object({
  warehouseId: z.string().uuid().optional().nullable(),
  sourceOrderNumber: z.string().trim().min(2).max(120),
  parentOrderNumber: z.string().trim().max(120).optional().nullable(),
  orderType: z.enum(FULFILLMENT_ORDER_TYPES).default("wholesale"),
  customerId: z.string().uuid().optional().nullable(),
  customerDeliverySummary: z.string().trim().max(500).optional().nullable(),
  deliveryRegion: z.string().trim().max(120).optional().nullable(),
  paymentMethod: z.string().trim().max(40).default("prepaid"),
  codAmount: decimalSchema.default("0"),
  priority: z.enum(["low", "normal", "high", "urgent"]).default("normal"),
  allowPartialFulfillment: z.boolean().default(true),
  lines: z
    .array(
      z.object({
        inventoryItemId: z.string().uuid(),
        orderedQuantity: positiveDecimalSchema,
      })
    )
    .min(1),
});

export const allocateFulfillmentSchema = z.object({
  fulfillmentOrderId: z.string().uuid(),
  warehouseId: z.string().uuid(),
  isManualOverride: z.boolean().default(false),
  alreadyReservedInCheckout: z.boolean().default(false),
});

export const createPickingTaskSchema = z.object({
  fulfillmentOrderId: z.string().uuid(),
  pickingMode: z.enum(PICKING_MODES).default("fifo"),
  assignedPickerId: z.string().uuid().optional().nullable(),
});

export const executePickingLineSchema = z.object({
  pickingTaskLineId: z.string().uuid(),
  scannedSku: z.string().trim().min(1).max(120),
  pickQuantity: positiveDecimalSchema,
  discrepancyReason: z.string().trim().max(500).optional().nullable(),
});

export const packFulfillmentSchema = z.object({
  fulfillmentOrderId: z.string().uuid(),
  packageType: z.enum(PACKAGE_TYPES).default("carton"),
  lengthCm: decimalSchema.optional().nullable(),
  widthCm: decimalSchema.optional().nullable(),
  heightCm: decimalSchema.optional().nullable(),
  actualWeightKg: positiveDecimalSchema,
  notes: z.string().trim().max(500).optional().nullable(),
  items: z
    .array(
      z.object({
        fulfillmentLineId: z.string().uuid(),
        packedQuantity: positiveDecimalSchema,
      })
    )
    .min(1),
  packagingMaterials: z
    .array(
      z.object({
        inventoryItemId: z.string().uuid(),
        quantity: positiveDecimalSchema,
      })
    )
    .optional()
    .default([]),
  idempotencyKey: z.string().trim().min(4).max(160),
});

export const verifyFulfillmentSchema = z.object({
  fulfillmentOrderId: z.string().uuid(),
  decision: z.enum(["approved", "rejected_to_packing", "rejected_to_picking"]),
  checklistResults: z.record(z.string(), z.boolean()).default({}),
  discrepancyNotes: z.string().trim().max(1000).optional().nullable(),
});

export const dispatchHandoverSchema = z.object({
  fulfillmentOrderId: z.string().uuid(),
  manifestId: z.string().uuid().optional().nullable(),
  carrierOrReceiverName: z.string().trim().min(2).max(160),
  idempotencyKey: z.string().trim().min(4).max(160),
});

export const createReturnReceiptSchema = z.object({
  warehouseId: z.string().uuid(),
  fulfillmentOrderId: z.string().uuid().optional().nullable(),
  packageId: z.string().uuid().optional().nullable(),
  inventoryItemId: z.string().uuid(),
  returnedQuantity: positiveDecimalSchema,
  returnReason: z.string().trim().min(3).max(500),
  conditionSummary: z.string().trim().max(500).optional().nullable(),
});

export const inspectReturnSchema = z.object({
  returnReceiptId: z.string().uuid(),
  approvedRestockQty: decimalSchema,
  quarantinedQty: decimalSchema.default("0"),
  damagedQty: decimalSchema.default("0"),
  rejectedQty: decimalSchema.default("0"),
  idempotencyKey: z.string().trim().min(4).max(160),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const assignWarehouseStaffSchema = z.object({
  warehouseId: z.string().uuid(),
  userId: z.string().uuid(),
  employeeId: z.string().uuid().optional().nullable(),
  staffRole: z.enum(WAREHOUSE_STAFF_ROLES),
});
