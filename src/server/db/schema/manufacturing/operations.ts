import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  integer,
  jsonb,
  numeric,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { manufacturingSchema } from "@/server/db/schema/namespaces";
import { organizations } from "@/server/db/schema/platform/organizations";
import { users } from "@/server/db/schema/platform/users";
import { factoryEmployees } from "@/server/db/schema/manufacturing/factory";
import { productionShifts } from "@/server/db/schema/manufacturing/production";

export const ATTENDANCE_STATUSES = ["present", "absent", "leave", "holiday", "half_day"] as const;
export type AttendanceStatus = (typeof ATTENDANCE_STATUSES)[number];

export const ATTENDANCE_APPROVAL_STATUSES = ["pending", "approved", "rejected"] as const;
export type AttendanceApprovalStatus = (typeof ATTENDANCE_APPROVAL_STATUSES)[number];

export const BULK_IMPORT_TYPES = [
  "products",
  "categories",
  "raw_materials",
  "suppliers",
  "customers",
  "employees",
  "warehouses",
  "storage_locations",
  "opening_inventory",
  "boms",
  "opening_finance",
] as const;
export type BulkImportType = (typeof BULK_IMPORT_TYPES)[number];

export const employeeShiftAssignments = manufacturingSchema.table(
  "employee_shift_assignments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => factoryEmployees.id, { onDelete: "cascade", onUpdate: "cascade" }),
    shiftId: uuid("shift_id")
      .notNull()
      .references(() => productionShifts.id, { onDelete: "restrict", onUpdate: "cascade" }),
    effectiveFrom: text("effective_from").notNull(),
    effectiveTo: text("effective_to"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_emp_shift_active").on(
      table.organizationId,
      table.employeeId,
      table.effectiveFrom
    ),
  ]
);

export const employeeAttendanceRecords = manufacturingSchema.table(
  "employee_attendance_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => factoryEmployees.id, { onDelete: "cascade", onUpdate: "cascade" }),
    shiftId: uuid("shift_id").references(() => productionShifts.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    attendanceDate: text("attendance_date").notNull(),
    status: text("status").$type<AttendanceStatus>().notNull().default("present"),
    checkInAt: text("check_in_at"),
    checkOutAt: text("check_out_at"),
    overtimeMinutes: integer("overtime_minutes").notNull().default(0),
    correctionReason: text("correction_reason"),
    approvalStatus: text("approval_status")
      .$type<AttendanceApprovalStatus>()
      .notNull()
      .default("approved"),
    approvedBy: uuid("approved_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_emp_attendance_date").on(
      table.organizationId,
      table.employeeId,
      table.attendanceDate
    ),
    check("chk_manufacturing_attendance_overtime_nonneg", sql`${table.overtimeMinutes} >= 0`),
  ]
);

export const bulkImportBatches = manufacturingSchema.table(
  "bulk_import_batches",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    importType: text("import_type").$type<BulkImportType>().notNull(),
    fileName: text("file_name").notNull(),
    duplicatePolicy: text("duplicate_policy").notNull().default("skip"),
    status: text("status").notNull().default("validated"),
    totalRows: integer("total_rows").notNull().default(0),
    validRows: integer("valid_rows").notNull().default(0),
    importedRows: integer("imported_rows").notNull().default(0),
    skippedRows: integer("skipped_rows").notNull().default(0),
    errorRows: integer("error_rows").notNull().default(0),
    errorReport: jsonb("error_report")
      .$type<Array<{ rowNumber: number; field: string; message: string }>>()
      .notNull()
      .default([]),
    idempotencyKey: text("idempotency_key").notNull(),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_bulk_import_idemp").on(
      table.organizationId,
      table.idempotencyKey
    ),
  ]
);

export const openingBalanceBatches = manufacturingSchema.table(
  "opening_balance_batches",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    batchType: text("batch_type").notNull(),
    effectiveDate: text("effective_date").notNull(),
    status: text("status").notNull().default("posted"),
    recordCount: integer("record_count").notNull().default(0),
    totalValue: numeric("total_value", { precision: 16, scale: 2 }).notNull().default("0.00"),
    postedJournalEntryId: uuid("posted_journal_entry_id"),
    notes: text("notes"),
    idempotencyKey: text("idempotency_key").notNull(),
    approvedBy: uuid("approved_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_opening_batch_idemp").on(
      table.organizationId,
      table.batchType,
      table.idempotencyKey
    ),
  ]
);

export const staffOnboardingProgress = manufacturingSchema.table(
  "staff_onboarding_progress",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade", onUpdate: "cascade" }),
    roleCode: text("role_code").notNull(),
    dismissed: boolean("dismissed").notNull().default(false),
    completedSteps: jsonb("completed_steps").$type<string[]>().notNull().default([]),
    trainingModeAcknowledged: boolean("training_mode_acknowledged").notNull().default(false),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_staff_onboarding_user").on(table.organizationId, table.userId),
  ]
);
