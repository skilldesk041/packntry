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
import { factoryEmployees } from "@/server/db/schema/manufacturing/factory";
import {
  inventoryBatches,
  inventoryItems,
  inventoryMovements,
  stockReservations,
  warehouses,
} from "@/server/db/schema/manufacturing/inventory";
import {
  measurementUnits,
  products,
  productVariants,
} from "@/server/db/schema/manufacturing/products";
import { organizations } from "@/server/db/schema/platform/organizations";
import { users } from "@/server/db/schema/platform/users";

export const BOM_APPROVAL_STATUSES = ["draft", "pending_approval", "approved", "archived"] as const;
export type BomApprovalStatus = (typeof BOM_APPROVAL_STATUSES)[number];

export const BOM_COMPONENT_TYPES = [
  "raw_material",
  "packaging_material",
  "consumable",
  "semi_finished",
] as const;
export type BomComponentType = (typeof BOM_COMPONENT_TYPES)[number];

export const PRODUCTION_PLAN_TYPES = ["daily", "weekly", "monthly"] as const;
export type ProductionPlanType = (typeof PRODUCTION_PLAN_TYPES)[number];

export const PLANNING_MODES = ["make_to_stock", "make_to_order"] as const;
export type PlanningMode = (typeof PLANNING_MODES)[number];

export const MANUFACTURING_ORDER_STATUSES = [
  "draft",
  "submitted",
  "approved",
  "material_reserved",
  "ready_for_production",
  "in_progress",
  "on_hold",
  "material_shortage",
  "partially_completed",
  "production_completed",
  "quality_inspection",
  "rework_required",
  "finished_goods_received",
  "closed",
  "cancelled",
] as const;
export type ManufacturingOrderStatus = (typeof MANUFACTURING_ORDER_STATUSES)[number];

export const PRODUCTION_PRIORITIES = ["low", "normal", "high", "urgent"] as const;
export type ProductionPriority = (typeof PRODUCTION_PRIORITIES)[number];

export const MACHINE_STATUSES = [
  "available",
  "running",
  "idle",
  "under_maintenance",
  "out_of_service",
] as const;
export type MachineStatus = (typeof MACHINE_STATUSES)[number];

export const QUALITY_INSPECTION_STATUSES = [
  "pending",
  "under_inspection",
  "passed",
  "partially_passed",
  "failed",
  "rework_required",
] as const;
export type QualityInspectionStatus = (typeof QUALITY_INSPECTION_STATUSES)[number];

export const MANUFACTURING_WASTAGE_TYPES = [
  "raw_material_wastage",
  "process_loss",
  "defective_production",
  "cutting_waste",
  "printing_waste",
  "packaging_waste",
  "machine_loss",
  "reusable_scrap",
  "non_reusable_scrap",
] as const;
export type ManufacturingWastageType = (typeof MANUFACTURING_WASTAGE_TYPES)[number];

export const billsOfMaterials = manufacturingSchema.table(
  "bills_of_materials",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    bomCode: text("bom_code").notNull(),
    bomName: text("bom_name").notNull(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict", onUpdate: "cascade" }),
    variantId: uuid("variant_id").references(() => productVariants.id, {
      onDelete: "restrict",
      onUpdate: "cascade",
    }),
    version: integer("version").notNull().default(1),
    outputQuantity: numeric("output_quantity", { precision: 18, scale: 4 }).notNull().default("1"),
    outputUnitId: uuid("output_unit_id")
      .notNull()
      .references(() => measurementUnits.id, { onDelete: "restrict", onUpdate: "cascade" }),
    expectedProcessLossPercent: numeric("expected_process_loss_percent", { precision: 6, scale: 3 })
      .notNull()
      .default("0"),
    expectedWastagePercent: numeric("expected_wastage_percent", { precision: 6, scale: 3 })
      .notNull()
      .default("0"),
    estimatedMaterialCost: numeric("estimated_material_cost", { precision: 14, scale: 2 })
      .notNull()
      .default("0"),
    estimatedLaborCost: numeric("estimated_labor_cost", { precision: 14, scale: 2 })
      .notNull()
      .default("0"),
    estimatedMachineCost: numeric("estimated_machine_cost", { precision: 14, scale: 2 })
      .notNull()
      .default("0"),
    estimatedOverheadCost: numeric("estimated_overhead_cost", { precision: 14, scale: 2 })
      .notNull()
      .default("0"),
    effectiveDate: date("effective_date").notNull(),
    approvalStatus: text("approval_status").$type<BomApprovalStatus>().notNull().default("draft"),
    isActive: boolean("is_active").notNull().default(true),
    approvedBy: uuid("approved_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_boms_org_code_ver").on(
      table.organizationId,
      table.bomCode,
      table.version
    ),
    index("idx_manufacturing_boms_org_product").on(table.organizationId, table.productId),
    check("chk_manufacturing_boms_output_pos", sql`${table.outputQuantity} > 0`),
    check("chk_manufacturing_boms_version_pos", sql`${table.version} >= 1`),
  ]
);

export const bomComponents = manufacturingSchema.table(
  "bom_components",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    bomId: uuid("bom_id")
      .notNull()
      .references(() => billsOfMaterials.id, { onDelete: "cascade", onUpdate: "cascade" }),
    componentProductId: uuid("component_product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict", onUpdate: "cascade" }),
    componentVariantId: uuid("component_variant_id").references(() => productVariants.id, {
      onDelete: "restrict",
      onUpdate: "cascade",
    }),
    inventoryItemId: uuid("inventory_item_id").references(() => inventoryItems.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    componentType: text("component_type").$type<BomComponentType>().notNull(),
    quantityPerOutput: numeric("quantity_per_output", { precision: 18, scale: 6 }).notNull(),
    unitId: uuid("unit_id")
      .notNull()
      .references(() => measurementUnits.id, { onDelete: "restrict", onUpdate: "cascade" }),
    conversionToBase: numeric("conversion_to_base", { precision: 18, scale: 6 })
      .notNull()
      .default("1"),
    scrapPercent: numeric("scrap_percent", { precision: 6, scale: 3 }).notNull().default("0"),
    notes: text("notes"),
  },
  (table) => [
    index("idx_manufacturing_bom_components_bom").on(table.bomId),
    check("chk_manufacturing_bom_comp_qty_pos", sql`${table.quantityPerOutput} > 0`),
    check("chk_manufacturing_bom_comp_conv_pos", sql`${table.conversionToBase} > 0`),
  ]
);

export const productionMachines = manufacturingSchema.table(
  "production_machines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    machineCode: text("machine_code").notNull(),
    name: text("name").notNull(),
    category: text("category").notNull(),
    manufacturerModel: text("manufacturer_model"),
    factoryLocation: text("factory_location"),
    supportedProcesses: jsonb("supported_processes").$type<string[]>().notNull().default([]),
    ratedCapacity: numeric("rated_capacity", { precision: 14, scale: 2 }).notNull().default("0"),
    capacityUnit: text("capacity_unit").notNull().default("units/hour"),
    status: text("status").$type<MachineStatus>().notNull().default("available"),
    assignedOperatorId: uuid("assigned_operator_id").references(() => factoryEmployees.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    operatingHours: numeric("operating_hours", { precision: 12, scale: 2 }).notNull().default("0"),
    nextMaintenanceDate: date("next_maintenance_date"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_machines_org_code").on(table.organizationId, table.machineCode),
  ]
);

export const machineMaintenanceRecords = manufacturingSchema.table(
  "machine_maintenance_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    machineId: uuid("machine_id")
      .notNull()
      .references(() => productionMachines.id, { onDelete: "cascade", onUpdate: "cascade" }),
    maintenanceType: text("maintenance_type").notNull(),
    scheduledDate: date("scheduled_date").notNull(),
    completedDate: date("completed_date"),
    costAmount: numeric("cost_amount", { precision: 14, scale: 2 }).notNull().default("0"),
    status: text("status").notNull().default("scheduled"),
    notes: text("notes"),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [index("idx_manufacturing_machine_maint_machine").on(table.machineId)]
);

export const machineDowntimeLogs = manufacturingSchema.table(
  "machine_downtime_logs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    machineId: uuid("machine_id")
      .notNull()
      .references(() => productionMachines.id, { onDelete: "cascade", onUpdate: "cascade" }),
    manufacturingOrderId: uuid("manufacturing_order_id"),
    startedAt: timestamp("started_at", { withTimezone: true, mode: "date" }).notNull(),
    endedAt: timestamp("ended_at", { withTimezone: true, mode: "date" }),
    durationMinutes: integer("duration_minutes").notNull().default(0),
    reason: text("reason").notNull(),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [index("idx_manufacturing_downtime_machine").on(table.machineId)]
);

export const productionShifts = manufacturingSchema.table(
  "production_shifts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    startTime: text("start_time").notNull(),
    endTime: text("end_time").notNull(),
    supervisorEmployeeId: uuid("supervisor_employee_id").references(() => factoryEmployees.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("uq_manufacturing_shifts_org_code").on(table.organizationId, table.code)]
);

export const productionPlans = manufacturingSchema.table(
  "production_plans",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    planNumber: text("plan_number").notNull(),
    planType: text("plan_type").$type<ProductionPlanType>().notNull(),
    planningMode: text("planning_mode").$type<PlanningMode>().notNull().default("make_to_stock"),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict", onUpdate: "cascade" }),
    bomId: uuid("bom_id").references(() => billsOfMaterials.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    machineId: uuid("machine_id").references(() => productionMachines.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    shiftId: uuid("shift_id").references(() => productionShifts.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    plannedQuantity: numeric("planned_quantity", { precision: 18, scale: 4 }).notNull(),
    plannedStartDate: date("planned_start_date").notNull(),
    plannedEndDate: date("planned_end_date").notNull(),
    priority: text("priority").$type<ProductionPriority>().notNull().default("normal"),
    status: text("status").notNull().default("draft"),
    notes: text("notes"),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_plans_org_num").on(table.organizationId, table.planNumber),
    check("chk_manufacturing_plans_qty_pos", sql`${table.plannedQuantity} > 0`),
  ]
);

export const manufacturingOrders = manufacturingSchema.table(
  "manufacturing_orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    moNumber: text("mo_number").notNull(),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict", onUpdate: "cascade" }),
    variantId: uuid("variant_id").references(() => productVariants.id, {
      onDelete: "restrict",
      onUpdate: "cascade",
    }),
    bomId: uuid("bom_id")
      .notNull()
      .references(() => billsOfMaterials.id, { onDelete: "restrict", onUpdate: "cascade" }),
    bomVersion: integer("bom_version").notNull(),
    planId: uuid("plan_id").references(() => productionPlans.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    machineId: uuid("machine_id").references(() => productionMachines.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    shiftId: uuid("shift_id").references(() => productionShifts.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    assignedOperatorId: uuid("assigned_operator_id").references(() => factoryEmployees.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    plannedQuantity: numeric("planned_quantity", { precision: 18, scale: 4 }).notNull(),
    actualProducedQuantity: numeric("actual_produced_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    acceptedQuantity: numeric("accepted_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    rejectedQuantity: numeric("rejected_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    reworkQuantity: numeric("rework_quantity", { precision: 18, scale: 4 }).notNull().default("0"),
    priority: text("priority").$type<ProductionPriority>().notNull().default("normal"),
    plannedStartDate: date("planned_start_date").notNull(),
    expectedCompletionDate: date("expected_completion_date").notNull(),
    actualStartAt: timestamp("actual_start_at", { withTimezone: true, mode: "date" }),
    actualCompletedAt: timestamp("actual_completed_at", { withTimezone: true, mode: "date" }),
    pausedDurationMinutes: integer("paused_duration_minutes").notNull().default(0),
    sourceSalesOrderRef: text("source_sales_order_ref"),
    estimatedCost: numeric("estimated_cost", { precision: 14, scale: 2 }).notNull().default("0"),
    actualCost: numeric("actual_cost", { precision: 14, scale: 2 }).notNull().default("0"),
    status: text("status").$type<ManufacturingOrderStatus>().notNull().default("draft"),
    notes: text("notes"),
    approvedBy: uuid("approved_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_orders_org_num").on(table.organizationId, table.moNumber),
    index("idx_manufacturing_orders_org_status").on(table.organizationId, table.status),
    check("chk_manufacturing_orders_planned_pos", sql`${table.plannedQuantity} > 0`),
  ]
);

export const manufacturingOrderMaterials = manufacturingSchema.table(
  "manufacturing_order_materials",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    manufacturingOrderId: uuid("manufacturing_order_id")
      .notNull()
      .references(() => manufacturingOrders.id, { onDelete: "cascade", onUpdate: "cascade" }),
    inventoryItemId: uuid("inventory_item_id")
      .notNull()
      .references(() => inventoryItems.id, { onDelete: "restrict", onUpdate: "cascade" }),
    warehouseId: uuid("warehouse_id").references(() => warehouses.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    reservationId: uuid("reservation_id").references(() => stockReservations.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    requiredQuantity: numeric("required_quantity", { precision: 18, scale: 4 }).notNull(),
    reservedQuantity: numeric("reserved_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    issuedQuantity: numeric("issued_quantity", { precision: 18, scale: 4 }).notNull().default("0"),
    consumedQuantity: numeric("consumed_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    returnedQuantity: numeric("returned_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    wastedQuantity: numeric("wasted_quantity", { precision: 18, scale: 4 }).notNull().default("0"),
    unitCost: numeric("unit_cost", { precision: 14, scale: 4 }).notNull().default("0"),
  },
  (table) => [index("idx_manufacturing_mo_materials_mo").on(table.manufacturingOrderId)]
);

export const manufacturingOrderStages = manufacturingSchema.table(
  "manufacturing_order_stages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    manufacturingOrderId: uuid("manufacturing_order_id")
      .notNull()
      .references(() => manufacturingOrders.id, { onDelete: "cascade", onUpdate: "cascade" }),
    stageName: text("stage_name").notNull(),
    sequenceOrder: integer("sequence_order").notNull().default(1),
    status: text("status").notNull().default("pending"),
    completedAt: timestamp("completed_at", { withTimezone: true, mode: "date" }),
  },
  (table) => [index("idx_manufacturing_mo_stages_mo").on(table.manufacturingOrderId)]
);

export const productionBatches = manufacturingSchema.table(
  "production_batches",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    batchNumber: text("batch_number").notNull(),
    manufacturingOrderId: uuid("manufacturing_order_id")
      .notNull()
      .references(() => manufacturingOrders.id, { onDelete: "restrict", onUpdate: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict", onUpdate: "cascade" }),
    variantId: uuid("variant_id").references(() => productVariants.id, {
      onDelete: "restrict",
      onUpdate: "cascade",
    }),
    machineId: uuid("machine_id").references(() => productionMachines.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    operatorEmployeeId: uuid("operator_employee_id").references(() => factoryEmployees.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    shiftId: uuid("shift_id").references(() => productionShifts.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    manufacturingDate: date("manufacturing_date").notNull(),
    rawMaterialBatchRefs: jsonb("raw_material_batch_refs").$type<string[]>().notNull().default([]),
    plannedQuantity: numeric("planned_quantity", { precision: 18, scale: 4 }).notNull(),
    actualOutputQuantity: numeric("actual_output_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    acceptedQuantity: numeric("accepted_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    rejectedQuantity: numeric("rejected_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    reworkQuantity: numeric("rework_quantity", { precision: 18, scale: 4 }).notNull().default("0"),
    wastageQuantity: numeric("wastage_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    durationMinutes: integer("duration_minutes").notNull().default(0),
    qcStatus: text("qc_status").$type<QualityInspectionStatus>().notNull().default("pending"),
    warehouseId: uuid("warehouse_id").references(() => warehouses.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    productionCost: numeric("production_cost", { precision: 14, scale: 2 }).notNull().default("0"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_prod_batches_org_num").on(
      table.organizationId,
      table.batchNumber
    ),
    index("idx_manufacturing_prod_batches_mo").on(table.manufacturingOrderId),
  ]
);

export const qualityInspectionTemplates = manufacturingSchema.table(
  "quality_inspection_templates",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    name: text("name").notNull(),
    productId: uuid("product_id").references(() => products.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    criteria: jsonb("criteria")
      .$type<Array<{ name: string; requirement: string }>>()
      .notNull()
      .default([]),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  }
);

export const qualityInspections = manufacturingSchema.table(
  "quality_inspections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    inspectionNumber: text("inspection_number").notNull(),
    manufacturingOrderId: uuid("manufacturing_order_id")
      .notNull()
      .references(() => manufacturingOrders.id, { onDelete: "restrict", onUpdate: "cascade" }),
    productionBatchId: uuid("production_batch_id")
      .notNull()
      .references(() => productionBatches.id, { onDelete: "restrict", onUpdate: "cascade" }),
    templateId: uuid("template_id").references(() => qualityInspectionTemplates.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    inspectedQuantity: numeric("inspected_quantity", { precision: 18, scale: 4 }).notNull(),
    acceptedQuantity: numeric("accepted_quantity", { precision: 18, scale: 4 }).notNull(),
    rejectedQuantity: numeric("rejected_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    reworkQuantity: numeric("rework_quantity", { precision: 18, scale: 4 }).notNull().default("0"),
    criteriaResults: jsonb("criteria_results")
      .$type<Record<string, string>>()
      .notNull()
      .default({}),
    defectCategories: jsonb("defect_categories").$type<string[]>().notNull().default([]),
    inspectorUserId: uuid("inspector_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    inspectionDate: date("inspection_date").notNull(),
    decision: text("decision").$type<QualityInspectionStatus>().notNull().default("pending"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_qc_org_num").on(table.organizationId, table.inspectionNumber),
    check(
      "chk_manufacturing_qc_reconcile",
      sql`${table.acceptedQuantity} + ${table.rejectedQuantity} + ${table.reworkQuantity} = ${table.inspectedQuantity}`
    ),
  ]
);

export const reworkRecords = manufacturingSchema.table(
  "rework_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    reworkNumber: text("rework_number").notNull(),
    manufacturingOrderId: uuid("manufacturing_order_id")
      .notNull()
      .references(() => manufacturingOrders.id, { onDelete: "restrict", onUpdate: "cascade" }),
    productionBatchId: uuid("production_batch_id")
      .notNull()
      .references(() => productionBatches.id, { onDelete: "restrict", onUpdate: "cascade" }),
    qualityInspectionId: uuid("quality_inspection_id").references(() => qualityInspections.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    reworkQuantity: numeric("rework_quantity", { precision: 18, scale: 4 }).notNull(),
    completedAcceptedQuantity: numeric("completed_accepted_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    completedRejectedQuantity: numeric("completed_rejected_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    reworkCost: numeric("rework_cost", { precision: 14, scale: 2 }).notNull().default("0"),
    status: text("status").notNull().default("pending"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_rework_org_num").on(table.organizationId, table.reworkNumber),
  ]
);

export const manufacturingWastage = manufacturingSchema.table(
  "manufacturing_wastage",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    wastageNumber: text("wastage_number").notNull(),
    manufacturingOrderId: uuid("manufacturing_order_id")
      .notNull()
      .references(() => manufacturingOrders.id, { onDelete: "restrict", onUpdate: "cascade" }),
    productionBatchId: uuid("production_batch_id").references(() => productionBatches.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    inventoryItemId: uuid("inventory_item_id")
      .notNull()
      .references(() => inventoryItems.id, { onDelete: "restrict", onUpdate: "cascade" }),
    wastageType: text("wastage_type").$type<ManufacturingWastageType>().notNull(),
    quantity: numeric("quantity", { precision: 18, scale: 4 }).notNull(),
    unitId: uuid("unit_id")
      .notNull()
      .references(() => measurementUnits.id, { onDelete: "restrict", onUpdate: "cascade" }),
    costImpact: numeric("cost_impact", { precision: 14, scale: 2 }).notNull().default("0"),
    recoverableValue: numeric("recoverable_value", { precision: 14, scale: 2 })
      .notNull()
      .default("0"),
    reason: text("reason").notNull(),
    approvalStatus: text("approval_status").notNull().default("pending"),
    approvedBy: uuid("approved_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_wastage_org_num").on(table.organizationId, table.wastageNumber),
    check("chk_manufacturing_wastage_qty_pos", sql`${table.quantity} > 0`),
  ]
);

export const finishedGoodsReceipts = manufacturingSchema.table(
  "finished_goods_receipts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    receiptNumber: text("receipt_number").notNull(),
    manufacturingOrderId: uuid("manufacturing_order_id")
      .notNull()
      .references(() => manufacturingOrders.id, { onDelete: "restrict", onUpdate: "cascade" }),
    productionBatchId: uuid("production_batch_id")
      .notNull()
      .references(() => productionBatches.id, { onDelete: "restrict", onUpdate: "cascade" }),
    qualityInspectionId: uuid("quality_inspection_id")
      .notNull()
      .references(() => qualityInspections.id, { onDelete: "restrict", onUpdate: "cascade" }),
    warehouseId: uuid("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict", onUpdate: "cascade" }),
    inventoryBatchId: uuid("inventory_batch_id").references(() => inventoryBatches.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    inventoryMovementId: uuid("inventory_movement_id").references(() => inventoryMovements.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    acceptedQuantity: numeric("accepted_quantity", { precision: 18, scale: 4 }).notNull(),
    actualUnitCost: numeric("actual_unit_cost", { precision: 14, scale: 4 }).notNull().default("0"),
    totalCost: numeric("total_cost", { precision: 14, scale: 2 }).notNull().default("0"),
    idempotencyKey: text("idempotency_key").notNull(),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_fg_receipts_org_num").on(
      table.organizationId,
      table.receiptNumber
    ),
    uniqueIndex("uq_manufacturing_fg_receipts_org_idemp").on(
      table.organizationId,
      table.idempotencyKey
    ),
  ]
);

export const manufacturingCostRecords = manufacturingSchema.table(
  "manufacturing_cost_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    manufacturingOrderId: uuid("manufacturing_order_id")
      .notNull()
      .references(() => manufacturingOrders.id, { onDelete: "cascade", onUpdate: "cascade" }),
    productionBatchId: uuid("production_batch_id").references(() => productionBatches.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    rawMaterialCost: numeric("raw_material_cost", { precision: 14, scale: 2 })
      .notNull()
      .default("0"),
    packagingCost: numeric("packaging_cost", { precision: 14, scale: 2 }).notNull().default("0"),
    laborCost: numeric("labor_cost", { precision: 14, scale: 2 }).notNull().default("0"),
    machineCost: numeric("machine_cost", { precision: 14, scale: 2 }).notNull().default("0"),
    electricityCost: numeric("electricity_cost", { precision: 14, scale: 2 })
      .notNull()
      .default("0"),
    overheadCost: numeric("overhead_cost", { precision: 14, scale: 2 }).notNull().default("0"),
    reworkCost: numeric("rework_cost", { precision: 14, scale: 2 }).notNull().default("0"),
    otherExpenseCost: numeric("other_expense_cost", { precision: 14, scale: 2 })
      .notNull()
      .default("0"),
    totalBatchCost: numeric("total_batch_cost", { precision: 14, scale: 2 }).notNull().default("0"),
    acceptedOutputQuantity: numeric("accepted_output_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    actualCostPerUnit: numeric("actual_cost_per_unit", { precision: 14, scale: 4 })
      .notNull()
      .default("0"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [index("idx_manufacturing_cost_records_mo").on(table.manufacturingOrderId)]
);
