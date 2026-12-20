import { sql } from "drizzle-orm";
import {
  boolean,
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
import { organizations } from "@/server/db/schema/platform/organizations";
import { users } from "@/server/db/schema/platform/users";
import { customers } from "@/server/db/schema/manufacturing/crm";
import { factoryEmployees } from "@/server/db/schema/manufacturing/factory";
import {
  inventoryBatches,
  inventoryItems,
  inventoryMovements,
  stockReservations,
  storageLocations,
  warehouses,
} from "@/server/db/schema/manufacturing/inventory";
import {
  measurementUnits,
  products,
  productVariants,
} from "@/server/db/schema/manufacturing/products";

export const INBOUND_SOURCE_TYPES = [
  "purchase_order",
  "manufacturing_fg",
  "warehouse_transfer",
  "customer_return",
  "opening_stock",
  "other_inbound",
] as const;
export type InboundSourceType = (typeof INBOUND_SOURCE_TYPES)[number];

export const INBOUND_RECEIPT_STATUSES = [
  "expected",
  "arrived",
  "receiving",
  "verification",
  "accepted",
  "rejected",
  "putaway_pending",
  "completed",
] as const;
export type InboundReceiptStatus = (typeof INBOUND_RECEIPT_STATUSES)[number];

export const PUTAWAY_TASK_STATUSES = [
  "pending",
  "assigned",
  "in_progress",
  "partially_completed",
  "completed",
  "discrepancy",
  "cancelled",
] as const;
export type PutawayTaskStatus = (typeof PUTAWAY_TASK_STATUSES)[number];

export const FULFILLMENT_ORDER_TYPES = ["retail", "wholesale", "business", "bulk"] as const;
export type FulfillmentOrderType = (typeof FULFILLMENT_ORDER_TYPES)[number];

export const FULFILLMENT_STATUSES = [
  "awaiting_allocation",
  "allocated",
  "picking_pending",
  "picking_in_progress",
  "picked",
  "packing_pending",
  "packing_in_progress",
  "packed",
  "verification_pending",
  "dispatch_ready",
  "handed_over",
  "on_hold",
  "partial_fulfillment",
  "stock_shortage",
  "picking_discrepancy",
  "packing_discrepancy",
  "cancelled",
  "returned_to_stock",
] as const;
export type FulfillmentStatus = (typeof FULFILLMENT_STATUSES)[number];

export const PICKING_MODES = [
  "single_order",
  "batch",
  "multi_order",
  "location_based",
  "fifo",
  "fefo",
] as const;
export type PickingMode = (typeof PICKING_MODES)[number];

export const PICKING_TASK_STATUSES = [
  "pending",
  "assigned",
  "in_progress",
  "partially_picked",
  "picked",
  "verified",
  "discrepancy",
  "cancelled",
] as const;
export type PickingTaskStatus = (typeof PICKING_TASK_STATUSES)[number];

export const PACKAGE_TYPES = [
  "carton",
  "box",
  "bundle",
  "packet",
  "bag",
  "pallet",
  "other",
] as const;
export type PackageType = (typeof PACKAGE_TYPES)[number];

export const PACKAGE_VERIFICATION_STATUSES = ["pending", "verified", "rejected"] as const;
export type PackageVerificationStatus = (typeof PACKAGE_VERIFICATION_STATUSES)[number];

export const RETURN_RECEIPT_STATUSES = [
  "expected_return",
  "received",
  "inspection_pending",
  "inspected",
  "restocked",
  "quarantined",
  "damaged",
  "rejected",
  "completed",
] as const;
export type ReturnReceiptStatus = (typeof RETURN_RECEIPT_STATUSES)[number];

export const WAREHOUSE_STAFF_ROLES = [
  "warehouse_manager",
  "receiving_staff",
  "putaway_staff",
  "picker",
  "packer",
  "fulfillment_verifier",
  "dispatch_staff",
  "returns_inspector",
] as const;
export type WarehouseStaffRole = (typeof WAREHOUSE_STAFF_ROLES)[number];

export const STORAGE_LOCATION_TYPES = ["zone", "aisle", "rack", "shelf", "bin"] as const;
export type StorageLocationType = (typeof STORAGE_LOCATION_TYPES)[number];

export const inboundReceipts = manufacturingSchema.table(
  "inbound_receipts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    warehouseId: uuid("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict", onUpdate: "cascade" }),
    receiptNumber: text("receipt_number").notNull(),
    sourceType: text("source_type").$type<InboundSourceType>().notNull(),
    sourceDocumentId: uuid("source_document_id"),
    sourceDocumentRef: text("source_document_ref"),
    alreadyPostedUpstream: boolean("already_posted_upstream").notNull().default(false),
    receivingDate: text("receiving_date").notNull(),
    receivingStaffId: uuid("receiving_staff_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    status: text("status").$type<InboundReceiptStatus>().notNull().default("expected"),
    inspectionNotes: text("inspection_notes"),
    documentUrls: jsonb("document_urls").$type<string[]>().notNull().default([]),
    idempotencyKey: text("idempotency_key").notNull(),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_inbound_receipts_org_num").on(
      table.organizationId,
      table.receiptNumber
    ),
    uniqueIndex("uq_manufacturing_inbound_receipts_org_idemp").on(
      table.organizationId,
      table.idempotencyKey
    ),
    index("idx_manufacturing_inbound_receipts_wh_status").on(table.warehouseId, table.status),
  ]
);

export const inboundReceiptLines = manufacturingSchema.table(
  "inbound_receipt_lines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    inboundReceiptId: uuid("inbound_receipt_id")
      .notNull()
      .references(() => inboundReceipts.id, { onDelete: "cascade", onUpdate: "cascade" }),
    inventoryItemId: uuid("inventory_item_id")
      .notNull()
      .references(() => inventoryItems.id, { onDelete: "restrict", onUpdate: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict", onUpdate: "cascade" }),
    variantId: uuid("variant_id").references(() => productVariants.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    unitId: uuid("unit_id")
      .notNull()
      .references(() => measurementUnits.id, { onDelete: "restrict", onUpdate: "cascade" }),
    inventoryBatchId: uuid("inventory_batch_id").references(() => inventoryBatches.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    inventoryMovementId: uuid("inventory_movement_id").references(() => inventoryMovements.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    batchNumber: text("batch_number"),
    expectedQuantity: numeric("expected_quantity", { precision: 18, scale: 4 }).notNull(),
    receivedQuantity: numeric("received_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    acceptedQuantity: numeric("accepted_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    rejectedQuantity: numeric("rejected_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    damagedQuantity: numeric("damaged_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
  },
  (table) => [
    index("idx_manufacturing_inbound_lines_receipt").on(table.inboundReceiptId),
    check("chk_manufacturing_inbound_lines_qty", sql`${table.expectedQuantity} > 0`),
  ]
);

export const putawayTasks = manufacturingSchema.table(
  "putaway_tasks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    warehouseId: uuid("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict", onUpdate: "cascade" }),
    taskNumber: text("task_number").notNull(),
    inboundReceiptLineId: uuid("inbound_receipt_line_id").references(() => inboundReceiptLines.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    inventoryItemId: uuid("inventory_item_id")
      .notNull()
      .references(() => inventoryItems.id, { onDelete: "restrict", onUpdate: "cascade" }),
    inventoryBatchId: uuid("inventory_batch_id").references(() => inventoryBatches.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    fromLocationId: uuid("from_location_id").references(() => storageLocations.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    suggestedLocationId: uuid("suggested_location_id").references(() => storageLocations.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    targetLocationId: uuid("target_location_id").references(() => storageLocations.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    plannedQuantity: numeric("planned_quantity", { precision: 18, scale: 4 }).notNull(),
    putawayQuantity: numeric("putaway_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    assignedStaffId: uuid("assigned_staff_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    discrepancyNotes: text("discrepancy_notes"),
    status: text("status").$type<PutawayTaskStatus>().notNull().default("pending"),
    completedAt: timestamp("completed_at", { withTimezone: true, mode: "date" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_putaway_tasks_org_num").on(
      table.organizationId,
      table.taskNumber
    ),
    index("idx_manufacturing_putaway_tasks_wh_status").on(table.warehouseId, table.status),
  ]
);

export const fulfillmentOrders = manufacturingSchema.table(
  "fulfillment_orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    warehouseId: uuid("warehouse_id").references(() => warehouses.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    fulfillmentNumber: text("fulfillment_number").notNull(),
    sourceOrderId: uuid("source_order_id"),
    sourceOrderNumber: text("source_order_number").notNull(),
    parentOrderNumber: text("parent_order_number"),
    orderType: text("order_type").$type<FulfillmentOrderType>().notNull().default("wholesale"),
    customerId: uuid("customer_id").references(() => customers.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    customerDeliverySummary: text("customer_delivery_summary"),
    deliveryRegion: text("delivery_region"),
    paymentMethod: text("payment_method").notNull().default("prepaid"),
    codAmount: numeric("cod_amount", { precision: 14, scale: 2 }).notNull().default("0"),
    priority: text("priority").notNull().default("normal"),
    status: text("status").$type<FulfillmentStatus>().notNull().default("awaiting_allocation"),
    allowPartialFulfillment: boolean("allow_partial_fulfillment").notNull().default(true),
    allocatedAt: timestamp("allocated_at", { withTimezone: true, mode: "date" }),
    pickedAt: timestamp("picked_at", { withTimezone: true, mode: "date" }),
    packedAt: timestamp("packed_at", { withTimezone: true, mode: "date" }),
    verifiedAt: timestamp("verified_at", { withTimezone: true, mode: "date" }),
    handedOverAt: timestamp("handed_over_at", { withTimezone: true, mode: "date" }),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_fulfillment_org_num").on(
      table.organizationId,
      table.fulfillmentNumber
    ),
    index("idx_manufacturing_fulfillment_org_status").on(table.organizationId, table.status),
    index("idx_manufacturing_fulfillment_source").on(table.organizationId, table.sourceOrderNumber),
  ]
);

export const fulfillmentOrderLines = manufacturingSchema.table(
  "fulfillment_order_lines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    fulfillmentOrderId: uuid("fulfillment_order_id")
      .notNull()
      .references(() => fulfillmentOrders.id, { onDelete: "cascade", onUpdate: "cascade" }),
    inventoryItemId: uuid("inventory_item_id")
      .notNull()
      .references(() => inventoryItems.id, { onDelete: "restrict", onUpdate: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict", onUpdate: "cascade" }),
    variantId: uuid("variant_id").references(() => productVariants.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    orderedQuantity: numeric("ordered_quantity", { precision: 18, scale: 4 }).notNull(),
    allocatedQuantity: numeric("allocated_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    pickedQuantity: numeric("picked_quantity", { precision: 18, scale: 4 }).notNull().default("0"),
    packedQuantity: numeric("packed_quantity", { precision: 18, scale: 4 }).notNull().default("0"),
    handedOverQuantity: numeric("handed_over_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    cancelledQuantity: numeric("cancelled_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
  },
  (table) => [
    index("idx_manufacturing_fulfillment_lines_order").on(table.fulfillmentOrderId),
    check("chk_manufacturing_fulfillment_lines_ordered_pos", sql`${table.orderedQuantity} > 0`),
  ]
);

export const stockAllocations = manufacturingSchema.table(
  "stock_allocations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    fulfillmentOrderId: uuid("fulfillment_order_id")
      .notNull()
      .references(() => fulfillmentOrders.id, { onDelete: "cascade", onUpdate: "cascade" }),
    fulfillmentLineId: uuid("fulfillment_line_id")
      .notNull()
      .references(() => fulfillmentOrderLines.id, { onDelete: "cascade", onUpdate: "cascade" }),
    warehouseId: uuid("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict", onUpdate: "cascade" }),
    storageLocationId: uuid("storage_location_id").references(() => storageLocations.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    inventoryItemId: uuid("inventory_item_id")
      .notNull()
      .references(() => inventoryItems.id, { onDelete: "restrict", onUpdate: "cascade" }),
    inventoryBatchId: uuid("inventory_batch_id").references(() => inventoryBatches.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    reservationId: uuid("reservation_id").references(() => stockReservations.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    allocatedQuantity: numeric("allocated_quantity", { precision: 18, scale: 4 }).notNull(),
    isManualOverride: boolean("is_manual_override").notNull().default(false),
    status: text("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [index("idx_manufacturing_stock_allocations_fulfillment").on(table.fulfillmentOrderId)]
);

export const pickingTasks = manufacturingSchema.table(
  "picking_tasks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    warehouseId: uuid("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict", onUpdate: "cascade" }),
    fulfillmentOrderId: uuid("fulfillment_order_id")
      .notNull()
      .references(() => fulfillmentOrders.id, { onDelete: "cascade", onUpdate: "cascade" }),
    taskNumber: text("task_number").notNull(),
    pickingMode: text("picking_mode").$type<PickingMode>().notNull().default("fifo"),
    assignedPickerId: uuid("assigned_picker_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    priority: integer("priority").notNull().default(100),
    status: text("status").$type<PickingTaskStatus>().notNull().default("pending"),
    startedAt: timestamp("started_at", { withTimezone: true, mode: "date" }),
    completedAt: timestamp("completed_at", { withTimezone: true, mode: "date" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_picking_tasks_org_num").on(
      table.organizationId,
      table.taskNumber
    ),
    index("idx_manufacturing_picking_tasks_wh_status").on(table.warehouseId, table.status),
  ]
);

export const pickingTaskLines = manufacturingSchema.table(
  "picking_task_lines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    pickingTaskId: uuid("picking_task_id")
      .notNull()
      .references(() => pickingTasks.id, { onDelete: "cascade", onUpdate: "cascade" }),
    fulfillmentLineId: uuid("fulfillment_line_id")
      .notNull()
      .references(() => fulfillmentOrderLines.id, { onDelete: "cascade", onUpdate: "cascade" }),
    inventoryItemId: uuid("inventory_item_id")
      .notNull()
      .references(() => inventoryItems.id, { onDelete: "restrict", onUpdate: "cascade" }),
    storageLocationId: uuid("storage_location_id").references(() => storageLocations.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    inventoryBatchId: uuid("inventory_batch_id").references(() => inventoryBatches.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    expectedSku: text("expected_sku").notNull(),
    requiredQuantity: numeric("required_quantity", { precision: 18, scale: 4 }).notNull(),
    pickedQuantity: numeric("picked_quantity", { precision: 18, scale: 4 }).notNull().default("0"),
    discrepancyReason: text("discrepancy_reason"),
    pickingPriority: integer("picking_priority").notNull().default(100),
    status: text("status").notNull().default("pending"),
  },
  (table) => [index("idx_manufacturing_picking_lines_task").on(table.pickingTaskId)]
);

export const packingTasks = manufacturingSchema.table(
  "packing_tasks",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    warehouseId: uuid("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict", onUpdate: "cascade" }),
    fulfillmentOrderId: uuid("fulfillment_order_id")
      .notNull()
      .references(() => fulfillmentOrders.id, { onDelete: "cascade", onUpdate: "cascade" }),
    taskNumber: text("task_number").notNull(),
    assignedPackerId: uuid("assigned_packer_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    notes: text("notes"),
    status: text("status").notNull().default("pending"),
    completedAt: timestamp("completed_at", { withTimezone: true, mode: "date" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_packing_tasks_org_num").on(
      table.organizationId,
      table.taskNumber
    ),
  ]
);

export const fulfillmentPackages = manufacturingSchema.table(
  "fulfillment_packages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    warehouseId: uuid("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict", onUpdate: "cascade" }),
    fulfillmentOrderId: uuid("fulfillment_order_id")
      .notNull()
      .references(() => fulfillmentOrders.id, { onDelete: "cascade", onUpdate: "cascade" }),
    packageCode: text("package_code").notNull(),
    packageType: text("package_type").$type<PackageType>().notNull().default("carton"),
    lengthCm: numeric("length_cm", { precision: 10, scale: 2 }),
    widthCm: numeric("width_cm", { precision: 10, scale: 2 }),
    heightCm: numeric("height_cm", { precision: 10, scale: 2 }),
    actualWeightKg: numeric("actual_weight_kg", { precision: 12, scale: 3 }).notNull().default("0"),
    packedBy: uuid("packed_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    packedAt: timestamp("packed_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    verificationStatus: text("verification_status")
      .$type<PackageVerificationStatus>()
      .notNull()
      .default("pending"),
    labelPrinted: boolean("label_printed").notNull().default(false),
    notes: text("notes"),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_packages_org_code").on(table.organizationId, table.packageCode),
    index("idx_manufacturing_packages_fulfillment").on(table.fulfillmentOrderId),
  ]
);

export const packageItems = manufacturingSchema.table(
  "package_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    packageId: uuid("package_id")
      .notNull()
      .references(() => fulfillmentPackages.id, { onDelete: "cascade", onUpdate: "cascade" }),
    fulfillmentLineId: uuid("fulfillment_line_id")
      .notNull()
      .references(() => fulfillmentOrderLines.id, { onDelete: "cascade", onUpdate: "cascade" }),
    inventoryItemId: uuid("inventory_item_id")
      .notNull()
      .references(() => inventoryItems.id, { onDelete: "restrict", onUpdate: "cascade" }),
    inventoryBatchId: uuid("inventory_batch_id").references(() => inventoryBatches.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    packedQuantity: numeric("packed_quantity", { precision: 18, scale: 4 }).notNull(),
  },
  (table) => [check("chk_manufacturing_package_items_qty", sql`${table.packedQuantity} > 0`)]
);

export const packagingConsumption = manufacturingSchema.table(
  "packaging_consumption",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    fulfillmentOrderId: uuid("fulfillment_order_id")
      .notNull()
      .references(() => fulfillmentOrders.id, { onDelete: "cascade", onUpdate: "cascade" }),
    warehouseId: uuid("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict", onUpdate: "cascade" }),
    inventoryItemId: uuid("inventory_item_id")
      .notNull()
      .references(() => inventoryItems.id, { onDelete: "restrict", onUpdate: "cascade" }),
    inventoryMovementId: uuid("inventory_movement_id").references(() => inventoryMovements.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    quantity: numeric("quantity", { precision: 18, scale: 4 }).notNull(),
    unitCost: numeric("unit_cost", { precision: 14, scale: 2 }).notNull().default("0"),
    totalCost: numeric("total_cost", { precision: 14, scale: 2 }).notNull().default("0"),
    idempotencyKey: text("idempotency_key").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_pkg_cons_org_idemp").on(
      table.organizationId,
      table.idempotencyKey
    ),
  ]
);

export const fulfillmentInspections = manufacturingSchema.table(
  "fulfillment_inspections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    fulfillmentOrderId: uuid("fulfillment_order_id")
      .notNull()
      .references(() => fulfillmentOrders.id, { onDelete: "cascade", onUpdate: "cascade" }),
    verifierUserId: uuid("verifier_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict", onUpdate: "cascade" }),
    decision: text("decision").notNull(),
    checklistResults: jsonb("checklist_results")
      .$type<Record<string, boolean>>()
      .notNull()
      .default({}),
    discrepancyNotes: text("discrepancy_notes"),
    verifiedAt: timestamp("verified_at", { withTimezone: true, mode: "date" })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("idx_manufacturing_fulfillment_insp_order").on(table.fulfillmentOrderId)]
);

export const dispatchManifests = manufacturingSchema.table(
  "dispatch_manifests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    warehouseId: uuid("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict", onUpdate: "cascade" }),
    manifestNumber: text("manifest_number").notNull(),
    status: text("status").notNull().default("open"),
    totalPackages: integer("total_packages").notNull().default(0),
    totalWeightKg: numeric("total_weight_kg", { precision: 14, scale: 3 }).notNull().default("0"),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_dispatch_manifests_org_num").on(
      table.organizationId,
      table.manifestNumber
    ),
  ]
);

export const dispatchHandovers = manufacturingSchema.table(
  "dispatch_handovers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    warehouseId: uuid("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict", onUpdate: "cascade" }),
    fulfillmentOrderId: uuid("fulfillment_order_id")
      .notNull()
      .references(() => fulfillmentOrders.id, { onDelete: "restrict", onUpdate: "cascade" }),
    manifestId: uuid("manifest_id").references(() => dispatchManifests.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    handoverNumber: text("handover_number").notNull(),
    handoverStaffId: uuid("handover_staff_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict", onUpdate: "cascade" }),
    carrierOrReceiverName: text("carrier_or_receiver_name"),
    loadingVerified: boolean("loading_verified").notNull().default(true),
    idempotencyKey: text("idempotency_key").notNull(),
    handedOverAt: timestamp("handed_over_at", { withTimezone: true, mode: "date" })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_handovers_org_num").on(
      table.organizationId,
      table.handoverNumber
    ),
    uniqueIndex("uq_manufacturing_handovers_org_idemp").on(
      table.organizationId,
      table.idempotencyKey
    ),
  ]
);

export const returnReceipts = manufacturingSchema.table(
  "return_receipts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    warehouseId: uuid("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict", onUpdate: "cascade" }),
    returnNumber: text("return_number").notNull(),
    fulfillmentOrderId: uuid("fulfillment_order_id").references(() => fulfillmentOrders.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    packageId: uuid("package_id").references(() => fulfillmentPackages.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    inventoryItemId: uuid("inventory_item_id")
      .notNull()
      .references(() => inventoryItems.id, { onDelete: "restrict", onUpdate: "cascade" }),
    inventoryBatchId: uuid("inventory_batch_id").references(() => inventoryBatches.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    returnedQuantity: numeric("returned_quantity", { precision: 18, scale: 4 }).notNull(),
    returnReason: text("return_reason").notNull(),
    conditionSummary: text("condition_summary"),
    imageUrls: jsonb("image_urls").$type<string[]>().notNull().default([]),
    status: text("status").$type<ReturnReceiptStatus>().notNull().default("received"),
    receivedBy: uuid("received_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_return_receipts_org_num").on(
      table.organizationId,
      table.returnNumber
    ),
  ]
);

export const returnInspections = manufacturingSchema.table(
  "return_inspections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    returnReceiptId: uuid("return_receipt_id")
      .notNull()
      .references(() => returnReceipts.id, { onDelete: "cascade", onUpdate: "cascade" }),
    inspectorUserId: uuid("inspector_user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict", onUpdate: "cascade" }),
    approvedRestockQty: numeric("approved_restock_qty", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    quarantinedQty: numeric("quarantined_qty", { precision: 18, scale: 4 }).notNull().default("0"),
    damagedQty: numeric("damaged_qty", { precision: 18, scale: 4 }).notNull().default("0"),
    rejectedQty: numeric("rejected_qty", { precision: 18, scale: 4 }).notNull().default("0"),
    restockMovementId: uuid("restock_movement_id").references(() => inventoryMovements.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    idempotencyKey: text("idempotency_key").notNull(),
    notes: text("notes"),
    inspectedAt: timestamp("inspected_at", { withTimezone: true, mode: "date" })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_return_inspections_org_idemp").on(
      table.organizationId,
      table.idempotencyKey
    ),
  ]
);

export const warehouseStaffAssignments = manufacturingSchema.table(
  "warehouse_staff_assignments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    warehouseId: uuid("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "cascade", onUpdate: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade", onUpdate: "cascade" }),
    employeeId: uuid("employee_id").references(() => factoryEmployees.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    staffRole: text("staff_role").$type<WarehouseStaffRole>().notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_wh_staff_assign").on(
      table.organizationId,
      table.warehouseId,
      table.userId
    ),
  ]
);

export const fulfillmentExceptions = manufacturingSchema.table(
  "fulfillment_exceptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    fulfillmentOrderId: uuid("fulfillment_order_id")
      .notNull()
      .references(() => fulfillmentOrders.id, { onDelete: "cascade", onUpdate: "cascade" }),
    exceptionType: text("exception_type").notNull(),
    reason: text("reason").notNull(),
    reportedBy: uuid("reported_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    resolutionStatus: text("resolution_status").notNull().default("open"),
    resolutionNotes: text("resolution_notes"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [index("idx_manufacturing_fulfillment_exceptions_order").on(table.fulfillmentOrderId)]
);
