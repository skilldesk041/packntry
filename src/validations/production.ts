import { z } from "zod";
import {
  BOM_COMPONENT_TYPES,
  MACHINE_STATUSES,
  MANUFACTURING_WASTAGE_TYPES,
  PLANNING_MODES,
  PRODUCTION_PLAN_TYPES,
  PRODUCTION_PRIORITIES,
  QUALITY_INSPECTION_STATUSES,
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

export const createBomSchema = z.object({
  bomCode: z.string().trim().min(2).max(60),
  bomName: z.string().trim().min(2).max(160),
  productId: z.string().uuid(),
  variantId: z.string().uuid().optional().nullable(),
  version: z.coerce.number().int().min(1).default(1),
  outputQuantity: positiveDecimalSchema.default("1"),
  outputUnitId: z.string().uuid(),
  expectedProcessLossPercent: decimalStringSchema.default("0"),
  expectedWastagePercent: decimalStringSchema.default("0"),
  estimatedMaterialCost: decimalStringSchema.default("0"),
  estimatedLaborCost: decimalStringSchema.default("0"),
  estimatedMachineCost: decimalStringSchema.default("0"),
  estimatedOverheadCost: decimalStringSchema.default("0"),
  effectiveDate: isoDateSchema,
  approveImmediately: z.boolean().default(false),
  components: z
    .array(
      z.object({
        componentProductId: z.string().uuid(),
        componentVariantId: z.string().uuid().optional().nullable(),
        inventoryItemId: z.string().uuid().optional().nullable(),
        componentType: z.enum(BOM_COMPONENT_TYPES),
        quantityPerOutput: positiveDecimalSchema,
        unitId: z.string().uuid(),
        conversionToBase: positiveDecimalSchema.default("1"),
        scrapPercent: decimalStringSchema.default("0"),
      })
    )
    .min(1),
});

export const createMachineSchema = z.object({
  machineCode: z.string().trim().min(2).max(60),
  name: z.string().trim().min(2).max(160),
  category: z.string().trim().min(2).max(100),
  manufacturerModel: z.string().trim().max(160).optional().nullable(),
  factoryLocation: z.string().trim().max(160).optional().nullable(),
  ratedCapacity: decimalStringSchema.default("0"),
  capacityUnit: z.string().trim().max(40).default("units/hour"),
  status: z.enum(MACHINE_STATUSES).default("available"),
  nextMaintenanceDate: isoDateSchema.optional().nullable(),
});

export const createShiftSchema = z.object({
  code: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(120),
  startTime: z.string().trim().min(4).max(10),
  endTime: z.string().trim().min(4).max(10),
  supervisorEmployeeId: z.string().uuid().optional().nullable(),
});

export const createProductionPlanSchema = z.object({
  planType: z.enum(PRODUCTION_PLAN_TYPES),
  planningMode: z.enum(PLANNING_MODES).default("make_to_stock"),
  productId: z.string().uuid(),
  bomId: z.string().uuid().optional().nullable(),
  machineId: z.string().uuid().optional().nullable(),
  shiftId: z.string().uuid().optional().nullable(),
  plannedQuantity: positiveDecimalSchema,
  plannedStartDate: isoDateSchema,
  plannedEndDate: isoDateSchema,
  priority: z.enum(PRODUCTION_PRIORITIES).default("normal"),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const createManufacturingOrderSchema = z.object({
  productId: z.string().uuid(),
  variantId: z.string().uuid().optional().nullable(),
  bomId: z.string().uuid(),
  planId: z.string().uuid().optional().nullable(),
  machineId: z.string().uuid().optional().nullable(),
  shiftId: z.string().uuid().optional().nullable(),
  assignedOperatorId: z.string().uuid().optional().nullable(),
  plannedQuantity: positiveDecimalSchema,
  priority: z.enum(PRODUCTION_PRIORITIES).default("normal"),
  plannedStartDate: isoDateSchema,
  expectedCompletionDate: isoDateSchema,
  sourceSalesOrderRef: z.string().trim().max(120).optional().nullable(),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const moMaterialReconciliationSchema = z.object({
  manufacturingOrderId: z.string().uuid(),
  warehouseId: z.string().uuid(),
  lines: z
    .array(
      z.object({
        moMaterialId: z.string().uuid(),
        consumedQuantity: decimalStringSchema,
        wastedQuantity: decimalStringSchema.default("0"),
        returnedQuantity: decimalStringSchema.default("0"),
      })
    )
    .min(1),
});

export const createProductionBatchSchema = z.object({
  manufacturingOrderId: z.string().uuid(),
  plannedQuantity: positiveDecimalSchema,
  actualOutputQuantity: positiveDecimalSchema,
  wastageQuantity: decimalStringSchema.default("0"),
  durationMinutes: z.coerce.number().int().min(0).default(0),
  warehouseId: z.string().uuid().optional().nullable(),
  rawMaterialBatchRefs: z.array(z.string()).optional().default([]),
});

export const createQualityInspectionSchema = z.object({
  manufacturingOrderId: z.string().uuid(),
  productionBatchId: z.string().uuid(),
  inspectedQuantity: positiveDecimalSchema,
  acceptedQuantity: decimalStringSchema,
  rejectedQuantity: decimalStringSchema.default("0"),
  reworkQuantity: decimalStringSchema.default("0"),
  decision: z.enum(QUALITY_INSPECTION_STATUSES),
  defectCategories: z.array(z.string()).optional().default([]),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const completeReworkSchema = z.object({
  reworkId: z.string().uuid(),
  completedAcceptedQuantity: decimalStringSchema,
  completedRejectedQuantity: decimalStringSchema.default("0"),
  reworkCost: decimalStringSchema.default("0"),
});

export const recordWastageSchema = z.object({
  manufacturingOrderId: z.string().uuid(),
  productionBatchId: z.string().uuid().optional().nullable(),
  inventoryItemId: z.string().uuid(),
  wastageType: z.enum(MANUFACTURING_WASTAGE_TYPES),
  quantity: positiveDecimalSchema,
  unitId: z.string().uuid(),
  recoverableValue: decimalStringSchema.default("0"),
  reason: z.string().trim().min(3).max(500),
});

export const receiveFinishedGoodsSchema = z.object({
  manufacturingOrderId: z.string().uuid(),
  productionBatchId: z.string().uuid(),
  qualityInspectionId: z.string().uuid(),
  warehouseId: z.string().uuid(),
  laborCost: decimalStringSchema.default("0"),
  machineCost: decimalStringSchema.default("0"),
  electricityCost: decimalStringSchema.default("0"),
  overheadCost: decimalStringSchema.default("0"),
  idempotencyKey: z.string().trim().min(4).max(160),
});
