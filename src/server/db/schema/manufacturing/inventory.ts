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
import {
  measurementUnits,
  products,
  productVariants,
} from "@/server/db/schema/manufacturing/products";
import { suppliers } from "@/server/db/schema/manufacturing/purchase";
import { organizations } from "@/server/db/schema/platform/organizations";
import { users } from "@/server/db/schema/platform/users";

export const WAREHOUSE_TYPES = [
  "factory_storage",
  "raw_material",
  "finished_goods",
  "packaging",
  "damaged_goods",
  "quarantine",
] as const;
export type WarehouseType = (typeof WAREHOUSE_TYPES)[number];

export const WAREHOUSE_STATUSES = ["active", "inactive", "archived"] as const;
export type WarehouseStatus = (typeof WAREHOUSE_STATUSES)[number];

export const INVENTORY_MOVEMENT_TYPES = [
  "opening_stock",
  "purchase_receipt",
  "purchase_return",
  "stock_inward",
  "stock_outward",
  "stock_adjustment",
  "transfer_outward",
  "transfer_inward",
  "reservation",
  "reservation_release",
  "stock_commitment",
  "commitment_release",
  "damage",
  "wastage",
  "customer_return",
  "quarantine",
  "quarantine_release",
  "reversal",
] as const;
export type InventoryMovementType = (typeof INVENTORY_MOVEMENT_TYPES)[number];

export const BATCH_QUALITY_STATUSES = [
  "available",
  "quarantined",
  "damaged",
  "expired",
  "exhausted",
] as const;
export type BatchQualityStatus = (typeof BATCH_QUALITY_STATUSES)[number];

export const STOCK_TRANSFER_STATUSES = [
  "draft",
  "submitted",
  "approved",
  "dispatched",
  "in_transit",
  "partially_received",
  "received",
  "completed",
  "rejected",
  "cancelled",
] as const;
export type StockTransferStatus = (typeof STOCK_TRANSFER_STATUSES)[number];

export const STOCK_ADJUSTMENT_STATUSES = [
  "draft",
  "pending_approval",
  "approved",
  "posted",
  "rejected",
  "cancelled",
] as const;
export type StockAdjustmentStatus = (typeof STOCK_ADJUSTMENT_STATUSES)[number];

export const STOCK_COUNT_STATUSES = [
  "draft",
  "in_progress",
  "pending_review",
  "reconciled",
  "cancelled",
] as const;
export type StockCountStatus = (typeof STOCK_COUNT_STATUSES)[number];

export const DAMAGE_WASTAGE_TYPES = [
  "damaged_inventory",
  "defective_material",
  "expired_inventory",
  "purchase_rejection",
  "handling_loss",
  "storage_loss",
  "production_wastage",
  "quarantine",
] as const;
export type DamageWastageType = (typeof DAMAGE_WASTAGE_TYPES)[number];

export const DAMAGE_WASTAGE_STATUSES = [
  "recorded",
  "quarantined",
  "written_off",
  "released",
] as const;
export type DamageWastageStatus = (typeof DAMAGE_WASTAGE_STATUSES)[number];

export const INVENTORY_ALERT_TYPES = [
  "low_stock",
  "out_of_stock",
  "below_reorder",
  "excess_stock",
  "expiring_batch",
  "pending_transfer",
  "discrepancy",
] as const;
export type InventoryAlertType = (typeof INVENTORY_ALERT_TYPES)[number];

export const RESERVATION_STATUSES = [
  "active",
  "committed",
  "fulfilled",
  "released",
  "cancelled",
] as const;
export type ReservationStatus = (typeof RESERVATION_STATUSES)[number];

export const warehouses = manufacturingSchema.table(
  "warehouses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    warehouseType: text("warehouse_type").$type<WarehouseType>().notNull(),
    address: text("address"),
    contactName: text("contact_name"),
    contactPhone: text("contact_phone"),
    contactEmail: text("contact_email"),
    managerEmployeeId: uuid("manager_employee_id"),
    operatingHours: text("operating_hours"),
    storageCapacity: numeric("storage_capacity", { precision: 18, scale: 4 }),
    capacityUnit: text("capacity_unit"),
    supportedInventoryTypes: jsonb("supported_inventory_types")
      .$type<string[]>()
      .notNull()
      .default([]),
    isDefault: boolean("is_default").notNull().default(false),
    status: text("status").$type<WarehouseStatus>().notNull().default("active"),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_warehouses_org_code").on(table.organizationId, table.code),
    index("idx_manufacturing_warehouses_org_status").on(table.organizationId, table.status),
  ]
);

export const storageLocations = manufacturingSchema.table(
  "storage_locations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    warehouseId: uuid("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "cascade", onUpdate: "cascade" }),
    parentLocationId: uuid("parent_location_id"),
    locationType: text("location_type").notNull().default("bin"),
    code: text("code").notNull(),
    name: text("name").notNull(),
    barcode: text("barcode"),
    zone: text("zone"),
    rack: text("rack"),
    shelf: text("shelf"),
    bin: text("bin"),
    storageCapacity: numeric("storage_capacity", { precision: 18, scale: 4 }),
    currentOccupancy: numeric("current_occupancy", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    supportedCategoryIds: jsonb("supported_category_ids").$type<string[]>().notNull().default([]),
    storageRestrictions: text("storage_restrictions"),
    pickingPriority: integer("picking_priority").notNull().default(100),
    isQuarantine: boolean("is_quarantine").notNull().default(false),
    isDamagedZone: boolean("is_damaged_zone").notNull().default(false),
    status: text("status").$type<WarehouseStatus>().notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_storage_locations_wh_code").on(table.warehouseId, table.code),
    index("idx_manufacturing_storage_locations_wh_parent").on(
      table.warehouseId,
      table.parentLocationId
    ),
  ]
);

export const inventoryItems = manufacturingSchema.table(
  "inventory_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict", onUpdate: "cascade" }),
    variantId: uuid("variant_id").references(() => productVariants.id, {
      onDelete: "restrict",
      onUpdate: "cascade",
    }),
    sku: text("sku").notNull(),
    baseUnitId: uuid("base_unit_id")
      .notNull()
      .references(() => measurementUnits.id, { onDelete: "restrict", onUpdate: "cascade" }),
    purchaseUnitId: uuid("purchase_unit_id").references(() => measurementUnits.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    sellingUnitId: uuid("selling_unit_id").references(() => measurementUnits.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    defaultWarehouseId: uuid("default_warehouse_id").references(() => warehouses.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    defaultLocationId: uuid("default_location_id").references(() => storageLocations.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    minStockLevel: numeric("min_stock_level", { precision: 18, scale: 4 }).notNull().default("0"),
    reorderLevel: numeric("reorder_level", { precision: 18, scale: 4 }).notNull().default("0"),
    maxStockLevel: numeric("max_stock_level", { precision: 18, scale: 4 }),
    batchTracked: boolean("batch_tracked").notNull().default(false),
    expiryTracked: boolean("expiry_tracked").notNull().default(false),
    costingMethod: text("costing_method").notNull().default("moving_weighted_average"),
    averageUnitCost: numeric("average_unit_cost", { precision: 14, scale: 4 })
      .notNull()
      .default("0"),
    lastPurchaseCost: numeric("last_purchase_cost", { precision: 14, scale: 4 }),
    estimatedSellingPrice: numeric("estimated_selling_price", { precision: 14, scale: 2 }),
    allowNegativeStock: boolean("allow_negative_stock").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_inventory_items_org_sku").on(table.organizationId, table.sku),
    index("idx_manufacturing_inventory_items_org_product").on(
      table.organizationId,
      table.productId
    ),
    check("chk_manufacturing_inventory_items_avg_cost_nonneg", sql`${table.averageUnitCost} >= 0`),
  ]
);

export const unitConversionRules = manufacturingSchema.table(
  "unit_conversion_rules",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    inventoryItemId: uuid("inventory_item_id").references(() => inventoryItems.id, {
      onDelete: "cascade",
      onUpdate: "cascade",
    }),
    fromUnitId: uuid("from_unit_id")
      .notNull()
      .references(() => measurementUnits.id, { onDelete: "restrict", onUpdate: "cascade" }),
    toUnitId: uuid("to_unit_id")
      .notNull()
      .references(() => measurementUnits.id, { onDelete: "restrict", onUpdate: "cascade" }),
    conversionFactor: numeric("conversion_factor", { precision: 18, scale: 6 }).notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [check("chk_manufacturing_unit_conv_factor_pos", sql`${table.conversionFactor} > 0`)]
);

export const inventoryBatches = manufacturingSchema.table(
  "inventory_batches",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    inventoryItemId: uuid("inventory_item_id")
      .notNull()
      .references(() => inventoryItems.id, { onDelete: "restrict", onUpdate: "cascade" }),
    warehouseId: uuid("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict", onUpdate: "cascade" }),
    locationId: uuid("location_id").references(() => storageLocations.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    internalBatchNumber: text("internal_batch_number").notNull(),
    supplierBatchNumber: text("supplier_batch_number"),
    supplierId: uuid("supplier_id").references(() => suppliers.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    manufacturingDate: date("manufacturing_date"),
    receivingDate: date("receiving_date").notNull(),
    expiryDate: date("expiry_date"),
    originalQuantity: numeric("original_quantity", { precision: 18, scale: 4 }).notNull(),
    remainingQuantity: numeric("remaining_quantity", { precision: 18, scale: 4 }).notNull(),
    unitCost: numeric("unit_cost", { precision: 14, scale: 4 }).notNull().default("0"),
    qualityStatus: text("quality_status")
      .$type<BatchQualityStatus>()
      .notNull()
      .default("available"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_inventory_batches_org_num").on(
      table.organizationId,
      table.internalBatchNumber
    ),
    index("idx_manufacturing_inventory_batches_item").on(table.inventoryItemId),
    check("chk_manufacturing_inventory_batches_rem_nonneg", sql`${table.remainingQuantity} >= 0`),
  ]
);

export const inventoryBalances = manufacturingSchema.table(
  "inventory_balances",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    inventoryItemId: uuid("inventory_item_id")
      .notNull()
      .references(() => inventoryItems.id, { onDelete: "restrict", onUpdate: "cascade" }),
    warehouseId: uuid("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict", onUpdate: "cascade" }),
    locationId: uuid("location_id").references(() => storageLocations.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    batchId: uuid("batch_id").references(() => inventoryBatches.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    availableQuantity: numeric("available_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    reservedQuantity: numeric("reserved_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    committedQuantity: numeric("committed_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    quarantinedQuantity: numeric("quarantined_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    damagedQuantity: numeric("damaged_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    inTransitQuantity: numeric("in_transit_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_manufacturing_inventory_balances_org_item_wh").on(
      table.organizationId,
      table.inventoryItemId,
      table.warehouseId
    ),
    check("chk_manufacturing_inv_bal_avail_nonneg", sql`${table.availableQuantity} >= 0`),
    check("chk_manufacturing_inv_bal_res_nonneg", sql`${table.reservedQuantity} >= 0`),
    check("chk_manufacturing_inv_bal_comm_nonneg", sql`${table.committedQuantity} >= 0`),
    check("chk_manufacturing_inv_bal_quar_nonneg", sql`${table.quarantinedQuantity} >= 0`),
    check("chk_manufacturing_inv_bal_dmg_nonneg", sql`${table.damagedQuantity} >= 0`),
    check("chk_manufacturing_inv_bal_transit_nonneg", sql`${table.inTransitQuantity} >= 0`),
  ]
);

export const inventoryMovements = manufacturingSchema.table(
  "inventory_movements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    movementReference: text("movement_reference").notNull(),
    inventoryItemId: uuid("inventory_item_id")
      .notNull()
      .references(() => inventoryItems.id, { onDelete: "restrict", onUpdate: "cascade" }),
    warehouseId: uuid("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict", onUpdate: "cascade" }),
    locationId: uuid("location_id").references(() => storageLocations.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    batchId: uuid("batch_id").references(() => inventoryBatches.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    movementType: text("movement_type").$type<InventoryMovementType>().notNull(),
    quantity: numeric("quantity", { precision: 18, scale: 4 }).notNull(),
    unitId: uuid("unit_id")
      .notNull()
      .references(() => measurementUnits.id, { onDelete: "restrict", onUpdate: "cascade" }),
    baseQuantity: numeric("base_quantity", { precision: 18, scale: 4 }).notNull(),
    previousBalance: numeric("previous_balance", { precision: 18, scale: 4 }).notNull(),
    resultingBalance: numeric("resulting_balance", { precision: 18, scale: 4 }).notNull(),
    unitCost: numeric("unit_cost", { precision: 14, scale: 4 }).notNull().default("0"),
    movementValue: numeric("movement_value", { precision: 14, scale: 2 }).notNull().default("0"),
    sourceModule: text("source_module").notNull(),
    sourceRecordId: text("source_record_id"),
    reversedMovementId: uuid("reversed_movement_id"),
    reason: text("reason"),
    notes: text("notes"),
    idempotencyKey: text("idempotency_key"),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_inventory_movements_org_ref").on(
      table.organizationId,
      table.movementReference
    ),
    uniqueIndex("uq_manufacturing_inventory_movements_org_idemp").on(
      table.organizationId,
      table.idempotencyKey
    ),
    index("idx_manufacturing_inventory_movements_org_item").on(
      table.organizationId,
      table.inventoryItemId
    ),
    index("idx_manufacturing_inventory_movements_created").on(table.createdAt),
  ]
);

export const stockReservations = manufacturingSchema.table(
  "stock_reservations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    inventoryItemId: uuid("inventory_item_id")
      .notNull()
      .references(() => inventoryItems.id, { onDelete: "restrict", onUpdate: "cascade" }),
    warehouseId: uuid("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict", onUpdate: "cascade" }),
    batchId: uuid("batch_id").references(() => inventoryBatches.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    sourceModule: text("source_module").notNull(),
    sourceRecordId: text("source_record_id").notNull(),
    quantity: numeric("quantity", { precision: 18, scale: 4 }).notNull(),
    status: text("status").$type<ReservationStatus>().notNull().default("active"),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_manufacturing_stock_reservations_org_item").on(
      table.organizationId,
      table.inventoryItemId
    ),
    check("chk_manufacturing_stock_reservations_qty_pos", sql`${table.quantity} > 0`),
  ]
);

export const stockTransfers = manufacturingSchema.table(
  "stock_transfers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    transferNumber: text("transfer_number").notNull(),
    fromWarehouseId: uuid("from_warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict", onUpdate: "cascade" }),
    toWarehouseId: uuid("to_warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict", onUpdate: "cascade" }),
    status: text("status").$type<StockTransferStatus>().notNull().default("draft"),
    notes: text("notes"),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    approvedBy: uuid("approved_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    dispatchedBy: uuid("dispatched_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    receivedBy: uuid("received_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_stock_transfers_org_num").on(
      table.organizationId,
      table.transferNumber
    ),
    check(
      "chk_manufacturing_stock_transfers_diff_wh",
      sql`${table.fromWarehouseId} <> ${table.toWarehouseId}`
    ),
  ]
);

export const stockTransferLines = manufacturingSchema.table(
  "stock_transfer_lines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    stockTransferId: uuid("stock_transfer_id")
      .notNull()
      .references(() => stockTransfers.id, { onDelete: "cascade", onUpdate: "cascade" }),
    inventoryItemId: uuid("inventory_item_id")
      .notNull()
      .references(() => inventoryItems.id, { onDelete: "restrict", onUpdate: "cascade" }),
    batchId: uuid("batch_id").references(() => inventoryBatches.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    requestedQuantity: numeric("requested_quantity", { precision: 18, scale: 4 }).notNull(),
    dispatchedQuantity: numeric("dispatched_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    receivedQuantity: numeric("received_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    damagedQuantity: numeric("damaged_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
  },
  (table) => [
    index("idx_manufacturing_stock_transfer_lines_transfer").on(table.stockTransferId),
    check("chk_manufacturing_stock_transfer_lines_qty_pos", sql`${table.requestedQuantity} > 0`),
  ]
);

export const stockCountSessions = manufacturingSchema.table(
  "stock_count_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    countNumber: text("count_number").notNull(),
    warehouseId: uuid("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict", onUpdate: "cascade" }),
    countDate: date("count_date").notNull(),
    status: text("status").$type<StockCountStatus>().notNull().default("draft"),
    notes: text("notes"),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_stock_count_sessions_org_num").on(
      table.organizationId,
      table.countNumber
    ),
  ]
);

export const stockCountLines = manufacturingSchema.table(
  "stock_count_lines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    stockCountSessionId: uuid("stock_count_session_id")
      .notNull()
      .references(() => stockCountSessions.id, { onDelete: "cascade", onUpdate: "cascade" }),
    inventoryItemId: uuid("inventory_item_id")
      .notNull()
      .references(() => inventoryItems.id, { onDelete: "restrict", onUpdate: "cascade" }),
    expectedQuantity: numeric("expected_quantity", { precision: 18, scale: 4 }).notNull(),
    countedQuantity: numeric("counted_quantity", { precision: 18, scale: 4 }).notNull(),
    varianceQuantity: numeric("variance_quantity", { precision: 18, scale: 4 }).notNull(),
  },
  (table) => [index("idx_manufacturing_stock_count_lines_session").on(table.stockCountSessionId)]
);

export const stockAdjustments = manufacturingSchema.table(
  "stock_adjustments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    adjustmentNumber: text("adjustment_number").notNull(),
    warehouseId: uuid("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict", onUpdate: "cascade" }),
    countSessionId: uuid("count_session_id").references(() => stockCountSessions.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    reason: text("reason").notNull(),
    notes: text("notes"),
    status: text("status").$type<StockAdjustmentStatus>().notNull().default("pending_approval"),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    approvedBy: uuid("approved_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    approvedAt: timestamp("approved_at", { withTimezone: true, mode: "date" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_stock_adjustments_org_num").on(
      table.organizationId,
      table.adjustmentNumber
    ),
  ]
);

export const stockAdjustmentLines = manufacturingSchema.table(
  "stock_adjustment_lines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    stockAdjustmentId: uuid("stock_adjustment_id")
      .notNull()
      .references(() => stockAdjustments.id, { onDelete: "cascade", onUpdate: "cascade" }),
    inventoryItemId: uuid("inventory_item_id")
      .notNull()
      .references(() => inventoryItems.id, { onDelete: "restrict", onUpdate: "cascade" }),
    batchId: uuid("batch_id").references(() => inventoryBatches.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    expectedQuantity: numeric("expected_quantity", { precision: 18, scale: 4 }).notNull(),
    countedQuantity: numeric("counted_quantity", { precision: 18, scale: 4 }).notNull(),
    varianceQuantity: numeric("variance_quantity", { precision: 18, scale: 4 }).notNull(),
  },
  (table) => [index("idx_manufacturing_stock_adjustment_lines_adj").on(table.stockAdjustmentId)]
);

export const damageWastageRecords = manufacturingSchema.table(
  "damage_wastage_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    recordNumber: text("record_number").notNull(),
    inventoryItemId: uuid("inventory_item_id")
      .notNull()
      .references(() => inventoryItems.id, { onDelete: "restrict", onUpdate: "cascade" }),
    warehouseId: uuid("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict", onUpdate: "cascade" }),
    batchId: uuid("batch_id").references(() => inventoryBatches.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    recordType: text("record_type").$type<DamageWastageType>().notNull(),
    quantity: numeric("quantity", { precision: 18, scale: 4 }).notNull(),
    unitCost: numeric("unit_cost", { precision: 14, scale: 4 }).notNull().default("0"),
    costImpact: numeric("cost_impact", { precision: 14, scale: 2 }).notNull().default("0"),
    reason: text("reason").notNull(),
    status: text("status").$type<DamageWastageStatus>().notNull().default("recorded"),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    approvedBy: uuid("approved_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_damage_wastage_org_num").on(
      table.organizationId,
      table.recordNumber
    ),
    check("chk_manufacturing_damage_wastage_qty_pos", sql`${table.quantity} > 0`),
  ]
);

export const inventoryAlerts = manufacturingSchema.table(
  "inventory_alerts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    inventoryItemId: uuid("inventory_item_id").references(() => inventoryItems.id, {
      onDelete: "cascade",
      onUpdate: "cascade",
    }),
    warehouseId: uuid("warehouse_id").references(() => warehouses.id, {
      onDelete: "cascade",
      onUpdate: "cascade",
    }),
    alertType: text("alert_type").$type<InventoryAlertType>().notNull(),
    alertKey: text("alert_key").notNull(),
    message: text("message").notNull(),
    suggestedReorderQty: numeric("suggested_reorder_qty", { precision: 18, scale: 4 }),
    status: text("status").notNull().default("open"),
    resolvedAt: timestamp("resolved_at", { withTimezone: true, mode: "date" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_inventory_alerts_open_key")
      .on(table.organizationId, table.alertKey)
      .where(sql`${table.status} = 'open'`),
  ]
);
