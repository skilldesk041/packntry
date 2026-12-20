import { z } from "zod";
import {
  ATTENDANCE_APPROVAL_STATUSES,
  ATTENDANCE_STATUSES,
  BULK_IMPORT_TYPES,
} from "@/server/db/schema/manufacturing/operations";

const dateStringSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD");

export const assignShiftSchema = z.object({
  employeeId: z.string().uuid(),
  shiftId: z.string().uuid(),
  effectiveFrom: dateStringSchema,
  effectiveTo: dateStringSchema.optional().nullable(),
});

export const recordAttendanceSchema = z.object({
  employeeId: z.string().uuid(),
  shiftId: z.string().uuid().optional().nullable(),
  attendanceDate: dateStringSchema,
  status: z.enum(ATTENDANCE_STATUSES).default("present"),
  checkInAt: z.string().trim().max(40).optional().nullable(),
  checkOutAt: z.string().trim().max(40).optional().nullable(),
  overtimeMinutes: z.number().int().min(0).max(720).default(0),
  correctionReason: z.string().trim().max(300).optional().nullable(),
  approvalStatus: z.enum(ATTENDANCE_APPROVAL_STATUSES).default("approved"),
  notes: z.string().trim().max(500).optional().nullable(),
});

export const bulkImportRequestSchema = z.object({
  importType: z.enum(BULK_IMPORT_TYPES),
  fileName: z.string().trim().min(1).max(200),
  csvContent: z.string().min(1).max(2_000_000),
  duplicatePolicy: z.enum(["skip", "reject"]).default("skip"),
  dryRun: z.boolean().default(true),
  idempotencyKey: z.string().trim().min(3).max(160),
});

export const openingInventoryLineSchema = z.object({
  inventoryItemId: z.string().uuid(),
  warehouseId: z.string().uuid(),
  quantity: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,4})?$/),
  unitCost: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/),
});

export const postOpeningInventorySchema = z.object({
  effectiveDate: dateStringSchema,
  idempotencyKey: z.string().trim().min(3).max(160),
  notes: z.string().trim().max(500).optional(),
  lines: z.array(openingInventoryLineSchema).min(1),
});

export const postOpeningFinanceSchema = z.object({
  effectiveDate: dateStringSchema,
  idempotencyKey: z.string().trim().min(3).max(160),
  notes: z.string().trim().max(500).optional(),
  lines: z
    .array(
      z.object({
        accountId: z.string().uuid(),
        debitAmount: z
          .string()
          .trim()
          .regex(/^\d+(\.\d{1,2})?$/),
        creditAmount: z
          .string()
          .trim()
          .regex(/^\d+(\.\d{1,2})?$/),
        description: z.string().trim().max(200).optional(),
      })
    )
    .min(2),
});

export const updateOnboardingChecklistSchema = z.object({
  roleCode: z.string().trim().min(2).max(60),
  dismissed: z.boolean().optional(),
  completedSteps: z.array(z.string().trim().min(1).max(80)).optional(),
  trainingModeAcknowledged: z.boolean().optional(),
});
