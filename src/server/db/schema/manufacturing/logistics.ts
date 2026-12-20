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
import { factoryEmployees } from "@/server/db/schema/manufacturing/factory";
import { warehouses } from "@/server/db/schema/manufacturing/inventory";
import {
  fulfillmentOrders,
  fulfillmentPackages,
  returnReceipts,
} from "@/server/db/schema/manufacturing/warehouse";

export const SHIPMENT_STATUSES = [
  "draft",
  "ready_for_pickup",
  "assigned",
  "picked_up",
  "in_transit",
  "out_for_delivery",
  "delivered",
  "closed",
  "on_hold",
  "pickup_failed",
  "delivery_attempt_failed",
  "delivery_rescheduled",
  "address_issue",
  "damaged_in_transit",
  "lost_shipment",
  "cancelled",
  "rto_initiated",
  "return_in_transit",
  "returned_to_origin",
] as const;
export type ShipmentStatus = (typeof SHIPMENT_STATUSES)[number];

export const DELIVERY_PARTNER_TYPES = [
  "individual_staff",
  "manufacturer_team",
  "transport_company",
  "local_provider",
  "external_courier",
] as const;
export type DeliveryPartnerType = (typeof DELIVERY_PARTNER_TYPES)[number];

export const VEHICLE_TYPES = [
  "two_wheeler",
  "three_wheeler",
  "car",
  "delivery_van",
  "pickup_vehicle",
  "commercial_truck",
  "other",
] as const;
export type VehicleType = (typeof VEHICLE_TYPES)[number];

export const RATE_PRICING_METHODS = [
  "flat_rate",
  "pin_code",
  "zone",
  "weight",
  "volumetric_weight",
  "distance",
  "order_value",
  "quantity",
] as const;
export type RatePricingMethod = (typeof RATE_PRICING_METHODS)[number];

export const DELIVERY_FAILURE_REASONS = [
  "customer_unavailable",
  "incorrect_address",
  "customer_refused",
  "customer_rescheduled",
  "contact_unavailable",
  "payment_issue",
  "package_damage",
  "service_interruption",
  "other",
] as const;
export type DeliveryFailureReason = (typeof DELIVERY_FAILURE_REASONS)[number];

export const RTO_STATUSES = [
  "rto_requested",
  "approved",
  "return_assigned",
  "return_in_transit",
  "returned_to_warehouse",
  "inspection_pending",
  "reconciled",
  "closed",
] as const;
export type RtoStatus = (typeof RTO_STATUSES)[number];

export const shippingZones = manufacturingSchema.table(
  "shipping_zones",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_shipping_zones_org_code").on(table.organizationId, table.code),
  ]
);

export const serviceAreas = manufacturingSchema.table(
  "service_areas",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    warehouseId: uuid("warehouse_id").references(() => warehouses.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    zoneId: uuid("zone_id").references(() => shippingZones.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    country: text("country").notNull().default("India"),
    state: text("state").notNull(),
    district: text("district"),
    city: text("city").notNull(),
    pinCode: text("pin_code").notNull(),
    estimatedDays: integer("estimated_days").notNull().default(3),
    minOrderValue: numeric("min_order_value", { precision: 14, scale: 2 }).notNull().default("0"),
    maxWeightKg: numeric("max_weight_kg", { precision: 12, scale: 3 }),
    codAvailable: boolean("cod_available").notNull().default(true),
    isRemoteArea: boolean("is_remote_area").notNull().default(false),
    remoteSurcharge: numeric("remote_surcharge", { precision: 12, scale: 2 })
      .notNull()
      .default("0"),
    isServiceable: boolean("is_serviceable").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_service_areas_org_pin").on(table.organizationId, table.pinCode),
    index("idx_manufacturing_service_areas_pin").on(table.pinCode),
  ]
);

export const shippingProviders = manufacturingSchema.table(
  "shipping_providers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    providerType: text("provider_type").notNull().default("manufacturer_managed"),
    volumetricDivisor: integer("volumetric_divisor").notNull().default(5000),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_shipping_providers_org_code").on(
      table.organizationId,
      table.code
    ),
  ]
);

export const shippingRateRules = manufacturingSchema.table(
  "shipping_rate_rules",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    providerId: uuid("provider_id").references(() => shippingProviders.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    zoneId: uuid("zone_id").references(() => shippingZones.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    name: text("name").notNull(),
    pricingMethod: text("pricing_method").$type<RatePricingMethod>().notNull().default("weight"),
    baseCharge: numeric("base_charge", { precision: 14, scale: 2 }).notNull().default("0"),
    perKgRate: numeric("per_kg_rate", { precision: 14, scale: 2 }).notNull().default("0"),
    codHandlingFee: numeric("cod_handling_fee", { precision: 14, scale: 2 }).notNull().default("0"),
    freeShippingThreshold: numeric("free_shipping_threshold", { precision: 14, scale: 2 }),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [index("idx_manufacturing_shipping_rates_org").on(table.organizationId)]
);

export const deliveryPartners = manufacturingSchema.table(
  "delivery_partners",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    userId: uuid("user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    employeeId: uuid("employee_id").references(() => factoryEmployees.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    partnerCode: text("partner_code").notNull(),
    name: text("name").notNull(),
    contactPhone: text("contact_phone").notNull(),
    partnerType: text("partner_type")
      .$type<DeliveryPartnerType>()
      .notNull()
      .default("manufacturer_team"),
    supportedPinCodes: jsonb("supported_pin_codes").$type<string[]>().notNull().default([]),
    codEligible: boolean("cod_eligible").notNull().default(true),
    isAvailable: boolean("is_available").notNull().default(true),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_delivery_partners_org_code").on(
      table.organizationId,
      table.partnerCode
    ),
  ]
);

export const deliveryVehicles = manufacturingSchema.table(
  "delivery_vehicles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    registrationRef: text("registration_ref").notNull(),
    vehicleType: text("vehicle_type").$type<VehicleType>().notNull().default("delivery_van"),
    maxLoadKg: numeric("max_load_kg", { precision: 12, scale: 3 }).notNull(),
    assignedDriverId: uuid("assigned_driver_id").references(() => deliveryPartners.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    isAvailable: boolean("is_available").notNull().default(true),
    operatingStatus: text("operating_status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_delivery_vehicles_org_reg").on(
      table.organizationId,
      table.registrationRef
    ),
  ]
);

export const shipments = manufacturingSchema.table(
  "shipments",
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
    providerId: uuid("provider_id").references(() => shippingProviders.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    assignedPartnerId: uuid("assigned_partner_id").references(() => deliveryPartners.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    assignedVehicleId: uuid("assigned_vehicle_id").references(() => deliveryVehicles.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    shipmentNumber: text("shipment_number").notNull(),
    trackingNumber: text("tracking_number").notNull(),
    trackingToken: text("tracking_token").notNull(),
    externalTrackingNumber: text("external_tracking_number"),
    sourceOrderNumber: text("source_order_number").notNull(),
    recipientName: text("recipient_name").notNull(),
    recipientPhone: text("recipient_phone").notNull(),
    destinationAddress: text("destination_address").notNull(),
    destinationPinCode: text("destination_pin_code").notNull(),
    deliveryInstructions: text("delivery_instructions"),
    packageCount: integer("package_count").notNull().default(1),
    actualWeightKg: numeric("actual_weight_kg", { precision: 12, scale: 3 }).notNull().default("0"),
    volumetricWeightKg: numeric("volumetric_weight_kg", { precision: 12, scale: 3 })
      .notNull()
      .default("0"),
    chargeableWeightKg: numeric("chargeable_weight_kg", { precision: 12, scale: 3 })
      .notNull()
      .default("0"),
    customerShippingCharge: numeric("customer_shipping_charge", { precision: 14, scale: 2 })
      .notNull()
      .default("0"),
    actualDeliveryCost: numeric("actual_delivery_cost", { precision: 14, scale: 2 })
      .notNull()
      .default("0"),
    paymentMethod: text("payment_method").notNull().default("prepaid"),
    codAmount: numeric("cod_amount", { precision: 14, scale: 2 }).notNull().default("0"),
    estimatedDeliveryDate: text("estimated_delivery_date"),
    maxDeliveryAttempts: integer("max_delivery_attempts").notNull().default(3),
    attemptCount: integer("attempt_count").notNull().default(0),
    status: text("status").$type<ShipmentStatus>().notNull().default("ready_for_pickup"),
    idempotencyKey: text("idempotency_key").notNull(),
    pickedUpAt: timestamp("picked_up_at", { withTimezone: true, mode: "date" }),
    deliveredAt: timestamp("delivered_at", { withTimezone: true, mode: "date" }),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_shipments_org_num").on(
      table.organizationId,
      table.shipmentNumber
    ),
    uniqueIndex("uq_manufacturing_shipments_tracking").on(table.trackingNumber),
    uniqueIndex("uq_manufacturing_shipments_org_idemp").on(
      table.organizationId,
      table.idempotencyKey
    ),
    index("idx_manufacturing_shipments_org_status").on(table.organizationId, table.status),
    index("idx_manufacturing_shipments_partner").on(table.assignedPartnerId, table.status),
  ]
);

export const shipmentPackages = manufacturingSchema.table(
  "shipment_packages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    shipmentId: uuid("shipment_id")
      .notNull()
      .references(() => shipments.id, { onDelete: "cascade", onUpdate: "cascade" }),
    packageId: uuid("package_id")
      .notNull()
      .references(() => fulfillmentPackages.id, { onDelete: "restrict", onUpdate: "cascade" }),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_shipment_packages_pkg").on(table.shipmentId, table.packageId),
  ]
);

export const shipmentEvents = manufacturingSchema.table(
  "shipment_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    shipmentId: uuid("shipment_id")
      .notNull()
      .references(() => shipments.id, { onDelete: "cascade", onUpdate: "cascade" }),
    previousStatus: text("previous_status"),
    newStatus: text("new_status").$type<ShipmentStatus>().notNull(),
    actorUserId: uuid("actor_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    source: text("source").notNull().default("internal"),
    reason: text("reason"),
    eventTimestamp: timestamp("event_timestamp", { withTimezone: true, mode: "date" })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("idx_manufacturing_shipment_events_ship").on(table.shipmentId)]
);

export const deliveryAssignments = manufacturingSchema.table(
  "delivery_assignments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    shipmentId: uuid("shipment_id")
      .notNull()
      .references(() => shipments.id, { onDelete: "cascade", onUpdate: "cascade" }),
    partnerId: uuid("partner_id")
      .notNull()
      .references(() => deliveryPartners.id, { onDelete: "restrict", onUpdate: "cascade" }),
    vehicleId: uuid("vehicle_id").references(() => deliveryVehicles.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    status: text("status").notNull().default("assigned"),
    assignedBy: uuid("assigned_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    assignedAt: timestamp("assigned_at", { withTimezone: true, mode: "date" })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("idx_manufacturing_delivery_assignments_ship").on(table.shipmentId)]
);

export const deliveryRuns = manufacturingSchema.table(
  "delivery_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    warehouseId: uuid("warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict", onUpdate: "cascade" }),
    partnerId: uuid("partner_id")
      .notNull()
      .references(() => deliveryPartners.id, { onDelete: "restrict", onUpdate: "cascade" }),
    vehicleId: uuid("vehicle_id").references(() => deliveryVehicles.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    runNumber: text("run_number").notNull(),
    plannedDate: text("planned_date").notNull(),
    status: text("status").notNull().default("planned"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_delivery_runs_org_num").on(table.organizationId, table.runNumber),
  ]
);

export const deliveryStops = manufacturingSchema.table(
  "delivery_stops",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    runId: uuid("run_id")
      .notNull()
      .references(() => deliveryRuns.id, { onDelete: "cascade", onUpdate: "cascade" }),
    shipmentId: uuid("shipment_id")
      .notNull()
      .references(() => shipments.id, { onDelete: "cascade", onUpdate: "cascade" }),
    stopSequence: integer("stop_sequence").notNull(),
    status: text("status").notNull().default("pending"),
  },
  (table) => [index("idx_manufacturing_delivery_stops_run").on(table.runId)]
);

export const deliveryAttempts = manufacturingSchema.table(
  "delivery_attempts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    shipmentId: uuid("shipment_id")
      .notNull()
      .references(() => shipments.id, { onDelete: "cascade", onUpdate: "cascade" }),
    partnerId: uuid("partner_id").references(() => deliveryPartners.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    attemptNumber: integer("attempt_number").notNull(),
    outcome: text("outcome").notNull(),
    failureReason: text("failure_reason").$type<DeliveryFailureReason>(),
    notes: text("notes"),
    nextScheduledDate: text("next_scheduled_date"),
    attemptedAt: timestamp("attempted_at", { withTimezone: true, mode: "date" })
      .defaultNow()
      .notNull(),
  },
  (table) => [index("idx_manufacturing_delivery_attempts_ship").on(table.shipmentId)]
);

export const deliveryVerifications = manufacturingSchema.table(
  "delivery_verifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    shipmentId: uuid("shipment_id")
      .notNull()
      .references(() => shipments.id, { onDelete: "cascade", onUpdate: "cascade" }),
    otpHash: text("otp_hash").notNull(),
    otpSalt: text("otp_salt").notNull(),
    expiresAt: timestamp("expires_at", { withTimezone: true, mode: "date" }).notNull(),
    attemptsUsed: integer("attempts_used").notNull().default(0),
    maxAttempts: integer("max_attempts").notNull().default(5),
    resendCount: integer("resend_count").notNull().default(0),
    isUsed: boolean("is_used").notNull().default(false),
    verifiedAt: timestamp("verified_at", { withTimezone: true, mode: "date" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [index("idx_manufacturing_delivery_verif_ship").on(table.shipmentId)]
);

export const proofOfDelivery = manufacturingSchema.table(
  "proof_of_delivery",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    shipmentId: uuid("shipment_id")
      .notNull()
      .references(() => shipments.id, { onDelete: "cascade", onUpdate: "cascade" }),
    recipientName: text("recipient_name").notNull(),
    verificationMethod: text("verification_method").notNull().default("otp"),
    signatureRef: text("signature_ref"),
    photoUrl: text("photo_url"),
    notes: text("notes"),
    idempotencyKey: text("idempotency_key").notNull(),
    deliveredByUserId: uuid("delivered_by_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    capturedAt: timestamp("captured_at", { withTimezone: true, mode: "date" })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_pod_shipment").on(table.shipmentId),
    uniqueIndex("uq_manufacturing_pod_idemp").on(table.organizationId, table.idempotencyKey),
  ]
);

export const codCollections = manufacturingSchema.table(
  "cod_collections",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    shipmentId: uuid("shipment_id")
      .notNull()
      .references(() => shipments.id, { onDelete: "restrict", onUpdate: "cascade" }),
    partnerId: uuid("partner_id").references(() => deliveryPartners.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    collectionNumber: text("collection_number").notNull(),
    expectedAmount: numeric("expected_amount", { precision: 14, scale: 2 }).notNull(),
    collectedAmount: numeric("collected_amount", { precision: 14, scale: 2 }).notNull(),
    discrepancyAmount: numeric("discrepancy_amount", { precision: 14, scale: 2 })
      .notNull()
      .default("0"),
    collectionMethod: text("collection_method").notNull().default("cash"),
    settlementStatus: text("settlement_status").notNull().default("pending_settlement"),
    idempotencyKey: text("idempotency_key").notNull(),
    collectedAt: timestamp("collected_at", { withTimezone: true, mode: "date" })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_cod_collections_ship").on(table.shipmentId),
    uniqueIndex("uq_manufacturing_cod_collections_idemp").on(
      table.organizationId,
      table.idempotencyKey
    ),
    check("chk_manufacturing_cod_collected_nonneg", sql`${table.collectedAmount} >= 0`),
  ]
);

export const codReconciliations = manufacturingSchema.table(
  "cod_reconciliations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    codCollectionId: uuid("cod_collection_id")
      .notNull()
      .references(() => codCollections.id, { onDelete: "cascade", onUpdate: "cascade" }),
    reconciledAmount: numeric("reconciled_amount", { precision: 14, scale: 2 }).notNull(),
    reconciledBy: uuid("reconciled_by")
      .notNull()
      .references(() => users.id, { onDelete: "restrict", onUpdate: "cascade" }),
    notes: text("notes"),
    reconciledAt: timestamp("reconciled_at", { withTimezone: true, mode: "date" })
      .defaultNow()
      .notNull(),
  },
  (table) => [uniqueIndex("uq_manufacturing_cod_recon_col").on(table.codCollectionId)]
);

export const rtoShipments = manufacturingSchema.table(
  "rto_shipments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    originalShipmentId: uuid("original_shipment_id")
      .notNull()
      .references(() => shipments.id, { onDelete: "restrict", onUpdate: "cascade" }),
    destinationWarehouseId: uuid("destination_warehouse_id")
      .notNull()
      .references(() => warehouses.id, { onDelete: "restrict", onUpdate: "cascade" }),
    returnReceiptId: uuid("return_receipt_id").references(() => returnReceipts.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    rtoNumber: text("rto_number").notNull(),
    rtoReason: text("rto_reason").notNull(),
    returnShippingCost: numeric("return_shipping_cost", { precision: 14, scale: 2 })
      .notNull()
      .default("0"),
    status: text("status").$type<RtoStatus>().notNull().default("rto_requested"),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_rto_org_num").on(table.organizationId, table.rtoNumber),
    uniqueIndex("uq_manufacturing_rto_orig_ship").on(table.originalShipmentId),
  ]
);

export const shipmentExceptions = manufacturingSchema.table(
  "shipment_exceptions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    shipmentId: uuid("shipment_id")
      .notNull()
      .references(() => shipments.id, { onDelete: "cascade", onUpdate: "cascade" }),
    exceptionType: text("exception_type").notNull(),
    reason: text("reason").notNull(),
    reportedBy: uuid("reported_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    resolutionStatus: text("resolution_status").notNull().default("open"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [index("idx_manufacturing_shipment_exceptions_ship").on(table.shipmentId)]
);
