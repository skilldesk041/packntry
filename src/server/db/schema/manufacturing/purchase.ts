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
import { factoryDepartments, factoryEmployees } from "@/server/db/schema/manufacturing/factory";
import {
  measurementUnits,
  products,
  productVariants,
  taxMasters,
} from "@/server/db/schema/manufacturing/products";
import { organizations } from "@/server/db/schema/platform/organizations";
import { users } from "@/server/db/schema/platform/users";

export const SUPPLIER_CATEGORIES = [
  "raw_material",
  "paper_paperboard",
  "packaging_material",
  "printing_material",
  "machinery",
  "spare_parts",
  "maintenance_service",
  "transportation_service",
  "general_consumable",
  "other",
] as const;
export type SupplierCategory = (typeof SUPPLIER_CATEGORIES)[number];

export const SUPPLIER_STATUSES = [
  "pending_approval",
  "approved",
  "active",
  "inactive",
  "on_hold",
  "blacklisted",
  "archived",
] as const;
export type SupplierStatus = (typeof SUPPLIER_STATUSES)[number];

export const SUPPLIER_GST_TYPES = [
  "registered_regular",
  "registered_composition",
  "unregistered",
  "sez",
  "import",
] as const;
export type SupplierGstType = (typeof SUPPLIER_GST_TYPES)[number];

export const SUPPLIER_PAYMENT_TERMS = [
  "advance",
  "on_delivery",
  "net_7",
  "net_15",
  "net_30",
  "net_45",
  "net_60",
  "net_90",
] as const;
export type SupplierPaymentTerm = (typeof SUPPLIER_PAYMENT_TERMS)[number];

export const SUPPLIER_ADDRESS_TYPES = ["registered", "warehouse", "dispatch", "billing"] as const;
export type SupplierAddressType = (typeof SUPPLIER_ADDRESS_TYPES)[number];

export const REQUISITION_STATUSES = [
  "draft",
  "pending_approval",
  "approved",
  "rejected",
  "partially_converted",
  "converted_to_po",
  "cancelled",
] as const;
export type RequisitionStatus = (typeof REQUISITION_STATUSES)[number];

export const REQUISITION_PRIORITIES = ["low", "normal", "high", "urgent"] as const;
export type RequisitionPriority = (typeof REQUISITION_PRIORITIES)[number];

export const RFQ_STATUSES = ["draft", "sent", "responses_received", "closed", "cancelled"] as const;
export type RfqStatus = (typeof RFQ_STATUSES)[number];

export const QUOTATION_STATUSES = [
  "received",
  "under_review",
  "shortlisted",
  "selected",
  "rejected",
  "expired",
] as const;
export type QuotationStatus = (typeof QUOTATION_STATUSES)[number];

export const PURCHASE_ORDER_STATUSES = [
  "draft",
  "pending_approval",
  "approved",
  "sent",
  "acknowledged",
  "partially_received",
  "fully_received",
  "closed",
  "cancelled",
] as const;
export type PurchaseOrderStatus = (typeof PURCHASE_ORDER_STATUSES)[number];

export const GRN_STATUSES = [
  "draft",
  "received",
  "inspecting",
  "accepted",
  "partially_accepted",
  "rejected",
  "cancelled",
] as const;
export type GrnStatus = (typeof GRN_STATUSES)[number];

export const PURCHASE_RETURN_STATUSES = [
  "draft",
  "approved",
  "dispatched",
  "credit_noted",
  "closed",
  "cancelled",
] as const;
export type PurchaseReturnStatus = (typeof PURCHASE_RETURN_STATUSES)[number];

export const SUPPLIER_INVOICE_STATUSES = [
  "registered",
  "pending_match",
  "matched",
  "discrepancy_hold",
  "approved_for_ap",
  "cancelled",
] as const;
export type SupplierInvoiceStatus = (typeof SUPPLIER_INVOICE_STATUSES)[number];

export const THREE_WAY_MATCH_STATUSES = [
  "not_checked",
  "matched",
  "quantity_mismatch",
  "price_mismatch",
  "tax_mismatch",
  "over_billed",
] as const;
export type ThreeWayMatchStatus = (typeof THREE_WAY_MATCH_STATUSES)[number];

export const DISCREPANCY_TYPES = [
  "short_receipt",
  "excess_receipt",
  "quality_rejection",
  "price_variance",
  "tax_variance",
  "damaged_in_transit",
] as const;
export type DiscrepancyType = (typeof DISCREPANCY_TYPES)[number];

export const DISCREPANCY_STATUSES = [
  "open",
  "acknowledged_by_supplier",
  "debit_note_pending",
  "resolved",
  "waived",
] as const;
export type DiscrepancyStatus = (typeof DISCREPANCY_STATUSES)[number];

export const suppliers = manufacturingSchema.table(
  "suppliers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    supplierCode: text("supplier_code").notNull(),
    legalName: text("legal_name").notNull(),
    tradeName: text("trade_name"),
    supplierCategory: text("supplier_category").$type<SupplierCategory>().notNull(),
    status: text("status").$type<SupplierStatus>().notNull().default("pending_approval"),
    gstType: text("gst_type").$type<SupplierGstType>().notNull().default("registered_regular"),
    gstin: text("gstin"),
    pan: text("pan"),
    msmeNumber: text("msme_number"),
    paymentTerm: text("payment_term").$type<SupplierPaymentTerm>().notNull().default("net_30"),
    currency: text("currency").notNull().default("INR"),
    creditLimit: numeric("credit_limit", { precision: 14, scale: 2 }),
    defaultLeadTimeDays: integer("default_lead_time_days").notNull().default(7),
    primaryEmail: text("primary_email"),
    primaryPhone: text("primary_phone"),
    websiteUrl: text("website_url"),
    bankAccountName: text("bank_account_name"),
    bankName: text("bank_name"),
    bankAccountLast4: text("bank_account_last4"),
    bankIfsc: text("bank_ifsc"),
    approvedBy: uuid("approved_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    approvedAt: timestamp("approved_at", { withTimezone: true, mode: "date" }),
    notes: text("notes"),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_suppliers_org_code").on(table.organizationId, table.supplierCode),
    index("idx_manufacturing_suppliers_org_status").on(table.organizationId, table.status),
    index("idx_manufacturing_suppliers_org_gstin").on(table.organizationId, table.gstin),
    check(
      "chk_manufacturing_suppliers_status",
      sql`${table.status} IN ('pending_approval', 'approved', 'active', 'inactive', 'on_hold', 'blacklisted', 'archived')`
    ),
    check("chk_manufacturing_suppliers_lead_time", sql`${table.defaultLeadTimeDays} >= 0`),
  ]
);

export const supplierContacts = manufacturingSchema.table(
  "supplier_contacts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    supplierId: uuid("supplier_id")
      .notNull()
      .references(() => suppliers.id, { onDelete: "cascade", onUpdate: "cascade" }),
    fullName: text("full_name").notNull(),
    designation: text("designation"),
    email: text("email"),
    phone: text("phone"),
    isPrimary: boolean("is_primary").notNull().default(false),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [index("idx_manufacturing_supplier_contacts_supplier").on(table.supplierId)]
);

export const supplierAddresses = manufacturingSchema.table(
  "supplier_addresses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    supplierId: uuid("supplier_id")
      .notNull()
      .references(() => suppliers.id, { onDelete: "cascade", onUpdate: "cascade" }),
    addressType: text("address_type").$type<SupplierAddressType>().notNull().default("registered"),
    label: text("label"),
    line1: text("line1").notNull(),
    line2: text("line2"),
    city: text("city").notNull(),
    state: text("state").notNull(),
    postalCode: text("postal_code").notNull(),
    country: text("country").notNull().default("India"),
    isDefault: boolean("is_default").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [index("idx_manufacturing_supplier_addresses_supplier").on(table.supplierId)]
);

export const supplierMaterials = manufacturingSchema.table(
  "supplier_materials",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    supplierId: uuid("supplier_id")
      .notNull()
      .references(() => suppliers.id, { onDelete: "cascade", onUpdate: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict", onUpdate: "cascade" }),
    variantId: uuid("variant_id").references(() => productVariants.id, {
      onDelete: "restrict",
      onUpdate: "cascade",
    }),
    supplierSku: text("supplier_sku"),
    supplierProductName: text("supplier_product_name"),
    purchaseUnitId: uuid("purchase_unit_id")
      .notNull()
      .references(() => measurementUnits.id, { onDelete: "restrict", onUpdate: "cascade" }),
    conversionToBase: numeric("conversion_to_base", { precision: 18, scale: 6 })
      .notNull()
      .default("1"),
    minOrderQuantity: numeric("min_order_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("1"),
    leadTimeDays: integer("lead_time_days").notNull().default(7),
    lastQuotedPrice: numeric("last_quoted_price", { precision: 14, scale: 4 }),
    isPreferred: boolean("is_preferred").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_manufacturing_supplier_materials_org_supplier").on(
      table.organizationId,
      table.supplierId
    ),
    index("idx_manufacturing_supplier_materials_org_product").on(
      table.organizationId,
      table.productId
    ),
    check("chk_manufacturing_supplier_materials_conv_pos", sql`${table.conversionToBase} > 0`),
    check("chk_manufacturing_supplier_materials_moq_pos", sql`${table.minOrderQuantity} > 0`),
  ]
);

export const supplierPricingAgreements = manufacturingSchema.table(
  "supplier_pricing_agreements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    supplierId: uuid("supplier_id")
      .notNull()
      .references(() => suppliers.id, { onDelete: "cascade", onUpdate: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict", onUpdate: "cascade" }),
    variantId: uuid("variant_id").references(() => productVariants.id, {
      onDelete: "restrict",
      onUpdate: "cascade",
    }),
    unitId: uuid("unit_id")
      .notNull()
      .references(() => measurementUnits.id, { onDelete: "restrict", onUpdate: "cascade" }),
    agreedUnitPrice: numeric("agreed_unit_price", { precision: 14, scale: 4 }).notNull(),
    currency: text("currency").notNull().default("INR"),
    minQuantity: numeric("min_quantity", { precision: 18, scale: 4 }).notNull().default("1"),
    effectiveFrom: date("effective_from").notNull(),
    effectiveTo: date("effective_to"),
    status: text("status").notNull().default("active"),
    approvedBy: uuid("approved_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_manufacturing_supplier_pricing_org_supplier").on(
      table.organizationId,
      table.supplierId
    ),
    check("chk_manufacturing_supplier_pricing_price_pos", sql`${table.agreedUnitPrice} >= 0`),
  ]
);

export const purchaseRequisitions = manufacturingSchema.table(
  "purchase_requisitions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    requisitionNumber: text("requisition_number").notNull(),
    departmentId: uuid("department_id").references(() => factoryDepartments.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    requestedByEmployeeId: uuid("requested_by_employee_id").references(() => factoryEmployees.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    requestedByUserId: uuid("requested_by_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    priority: text("priority").$type<RequisitionPriority>().notNull().default("normal"),
    requiredByDate: date("required_by_date").notNull(),
    purpose: text("purpose").notNull(),
    status: text("status").$type<RequisitionStatus>().notNull().default("draft"),
    approvedBy: uuid("approved_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    approvedAt: timestamp("approved_at", { withTimezone: true, mode: "date" }),
    rejectionReason: text("rejection_reason"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_purchase_requisitions_org_num").on(
      table.organizationId,
      table.requisitionNumber
    ),
    index("idx_manufacturing_purchase_requisitions_org_status").on(
      table.organizationId,
      table.status
    ),
  ]
);

export const purchaseRequisitionLines = manufacturingSchema.table(
  "purchase_requisition_lines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    requisitionId: uuid("requisition_id")
      .notNull()
      .references(() => purchaseRequisitions.id, { onDelete: "cascade", onUpdate: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict", onUpdate: "cascade" }),
    variantId: uuid("variant_id").references(() => productVariants.id, {
      onDelete: "restrict",
      onUpdate: "cascade",
    }),
    unitId: uuid("unit_id")
      .notNull()
      .references(() => measurementUnits.id, { onDelete: "restrict", onUpdate: "cascade" }),
    requestedQuantity: numeric("requested_quantity", { precision: 18, scale: 4 }).notNull(),
    convertedPoQuantity: numeric("converted_po_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    estimatedUnitCost: numeric("estimated_unit_cost", { precision: 14, scale: 4 }),
    preferredSupplierId: uuid("preferred_supplier_id").references(() => suppliers.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    specificationNotes: text("specification_notes"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_manufacturing_pr_lines_requisition").on(table.requisitionId),
    check("chk_manufacturing_pr_lines_qty_pos", sql`${table.requestedQuantity} > 0`),
    check("chk_manufacturing_pr_lines_conv_nonneg", sql`${table.convertedPoQuantity} >= 0`),
  ]
);

export const purchaseRfqs = manufacturingSchema.table(
  "purchase_rfqs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    rfqNumber: text("rfq_number").notNull(),
    title: text("title").notNull(),
    requisitionId: uuid("requisition_id").references(() => purchaseRequisitions.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    issueDate: date("issue_date").notNull(),
    responseDeadline: date("response_deadline").notNull(),
    status: text("status").$type<RfqStatus>().notNull().default("draft"),
    termsAndConditions: text("terms_and_conditions"),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_purchase_rfqs_org_num").on(table.organizationId, table.rfqNumber),
    index("idx_manufacturing_purchase_rfqs_org_status").on(table.organizationId, table.status),
  ]
);

export const purchaseRfqSuppliers = manufacturingSchema.table(
  "purchase_rfq_suppliers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    rfqId: uuid("rfq_id")
      .notNull()
      .references(() => purchaseRfqs.id, { onDelete: "cascade", onUpdate: "cascade" }),
    supplierId: uuid("supplier_id")
      .notNull()
      .references(() => suppliers.id, { onDelete: "restrict", onUpdate: "cascade" }),
    invitedAt: timestamp("invited_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    respondedAt: timestamp("responded_at", { withTimezone: true, mode: "date" }),
    responseStatus: text("response_status").notNull().default("invited"),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_rfq_suppliers_rfq_supplier").on(table.rfqId, table.supplierId),
  ]
);

export const supplierQuotations = manufacturingSchema.table(
  "supplier_quotations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    rfqId: uuid("rfq_id").references(() => purchaseRfqs.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    supplierId: uuid("supplier_id")
      .notNull()
      .references(() => suppliers.id, { onDelete: "restrict", onUpdate: "cascade" }),
    quotationReference: text("quotation_reference").notNull(),
    quotationDate: date("quotation_date").notNull(),
    validUntil: date("valid_until").notNull(),
    paymentTerm: text("payment_term").$type<SupplierPaymentTerm>().notNull().default("net_30"),
    freightCharges: numeric("freight_charges", { precision: 14, scale: 2 }).notNull().default("0"),
    subtotalAmount: numeric("subtotal_amount", { precision: 14, scale: 2 }).notNull().default("0"),
    taxAmount: numeric("tax_amount", { precision: 14, scale: 2 }).notNull().default("0"),
    totalAmount: numeric("total_amount", { precision: 14, scale: 2 }).notNull().default("0"),
    currency: text("currency").notNull().default("INR"),
    deliveryLeadTimeDays: integer("delivery_lead_time_days").notNull().default(7),
    status: text("status").$type<QuotationStatus>().notNull().default("received"),
    selectionJustification: text("selection_justification"),
    selectedBy: uuid("selected_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    selectedAt: timestamp("selected_at", { withTimezone: true, mode: "date" }),
    notes: text("notes"),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_manufacturing_supplier_quotations_org_supplier").on(
      table.organizationId,
      table.supplierId
    ),
    index("idx_manufacturing_supplier_quotations_rfq").on(table.rfqId),
  ]
);

export const supplierQuotationLines = manufacturingSchema.table(
  "supplier_quotation_lines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    quotationId: uuid("quotation_id")
      .notNull()
      .references(() => supplierQuotations.id, { onDelete: "cascade", onUpdate: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict", onUpdate: "cascade" }),
    variantId: uuid("variant_id").references(() => productVariants.id, {
      onDelete: "restrict",
      onUpdate: "cascade",
    }),
    unitId: uuid("unit_id")
      .notNull()
      .references(() => measurementUnits.id, { onDelete: "restrict", onUpdate: "cascade" }),
    conversionToBase: numeric("conversion_to_base", { precision: 18, scale: 6 })
      .notNull()
      .default("1"),
    quantity: numeric("quantity", { precision: 18, scale: 4 }).notNull(),
    unitPrice: numeric("unit_price", { precision: 14, scale: 4 }).notNull(),
    discountPercent: numeric("discount_percent", { precision: 6, scale: 3 }).notNull().default("0"),
    taxId: uuid("tax_id").references(() => taxMasters.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    taxRatePercent: numeric("tax_rate_percent", { precision: 6, scale: 3 }).notNull().default("0"),
    normalizedBaseUnitCost: numeric("normalized_base_unit_cost", {
      precision: 14,
      scale: 4,
    }).notNull(),
    lineTotal: numeric("line_total", { precision: 14, scale: 2 }).notNull(),
    remarks: text("remarks"),
  },
  (table) => [
    index("idx_manufacturing_quotation_lines_quotation").on(table.quotationId),
    check("chk_manufacturing_quotation_lines_qty_pos", sql`${table.quantity} > 0`),
    check("chk_manufacturing_quotation_lines_conv_pos", sql`${table.conversionToBase} > 0`),
  ]
);

export const purchaseOrders = manufacturingSchema.table(
  "purchase_orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    poNumber: text("po_number").notNull(),
    revisionNumber: integer("revision_number").notNull().default(1),
    supplierId: uuid("supplier_id")
      .notNull()
      .references(() => suppliers.id, { onDelete: "restrict", onUpdate: "cascade" }),
    requisitionId: uuid("requisition_id").references(() => purchaseRequisitions.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    quotationId: uuid("quotation_id").references(() => supplierQuotations.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    orderDate: date("order_date").notNull(),
    expectedDeliveryDate: date("expected_delivery_date").notNull(),
    paymentTerm: text("payment_term").$type<SupplierPaymentTerm>().notNull().default("net_30"),
    deliveryAddress: text("delivery_address"),
    currency: text("currency").notNull().default("INR"),
    subtotalAmount: numeric("subtotal_amount", { precision: 14, scale: 2 }).notNull().default("0"),
    discountTotal: numeric("discount_total", { precision: 14, scale: 2 }).notNull().default("0"),
    taxTotal: numeric("tax_total", { precision: 14, scale: 2 }).notNull().default("0"),
    freightCharges: numeric("freight_charges", { precision: 14, scale: 2 }).notNull().default("0"),
    otherCharges: numeric("other_charges", { precision: 14, scale: 2 }).notNull().default("0"),
    grandTotal: numeric("grand_total", { precision: 14, scale: 2 }).notNull().default("0"),
    status: text("status").$type<PurchaseOrderStatus>().notNull().default("draft"),
    approvedBy: uuid("approved_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    approvedAt: timestamp("approved_at", { withTimezone: true, mode: "date" }),
    sentAt: timestamp("sent_at", { withTimezone: true, mode: "date" }),
    cancellationReason: text("cancellation_reason"),
    termsAndConditions: text("terms_and_conditions"),
    notes: text("notes"),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_purchase_orders_org_num").on(
      table.organizationId,
      table.poNumber
    ),
    index("idx_manufacturing_purchase_orders_org_status").on(table.organizationId, table.status),
    index("idx_manufacturing_purchase_orders_org_supplier").on(
      table.organizationId,
      table.supplierId
    ),
    check("chk_manufacturing_purchase_orders_rev_pos", sql`${table.revisionNumber} >= 1`),
  ]
);

export const purchaseOrderLines = manufacturingSchema.table(
  "purchase_order_lines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    purchaseOrderId: uuid("purchase_order_id")
      .notNull()
      .references(() => purchaseOrders.id, { onDelete: "cascade", onUpdate: "cascade" }),
    requisitionLineId: uuid("requisition_line_id").references(() => purchaseRequisitionLines.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict", onUpdate: "cascade" }),
    variantId: uuid("variant_id").references(() => productVariants.id, {
      onDelete: "restrict",
      onUpdate: "cascade",
    }),
    unitId: uuid("unit_id")
      .notNull()
      .references(() => measurementUnits.id, { onDelete: "restrict", onUpdate: "cascade" }),
    conversionToBase: numeric("conversion_to_base", { precision: 18, scale: 6 })
      .notNull()
      .default("1"),
    orderedQuantity: numeric("ordered_quantity", { precision: 18, scale: 4 }).notNull(),
    receivedQuantity: numeric("received_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    rejectedQuantity: numeric("rejected_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    returnedQuantity: numeric("returned_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    billedQuantity: numeric("billed_quantity", { precision: 18, scale: 4 }).notNull().default("0"),
    unitPrice: numeric("unit_price", { precision: 14, scale: 4 }).notNull(),
    discountPercent: numeric("discount_percent", { precision: 6, scale: 3 }).notNull().default("0"),
    taxId: uuid("tax_id").references(() => taxMasters.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    taxRatePercent: numeric("tax_rate_percent", { precision: 6, scale: 3 }).notNull().default("0"),
    lineSubtotal: numeric("line_subtotal", { precision: 14, scale: 2 }).notNull(),
    lineDiscountAmount: numeric("line_discount_amount", { precision: 14, scale: 2 })
      .notNull()
      .default("0"),
    lineTaxAmount: numeric("line_tax_amount", { precision: 14, scale: 2 }).notNull().default("0"),
    lineTotal: numeric("line_total", { precision: 14, scale: 2 }).notNull(),
    remarks: text("remarks"),
  },
  (table) => [
    index("idx_manufacturing_po_lines_po").on(table.purchaseOrderId),
    check("chk_manufacturing_po_lines_ordered_pos", sql`${table.orderedQuantity} > 0`),
    check("chk_manufacturing_po_lines_received_nonneg", sql`${table.receivedQuantity} >= 0`),
    check("chk_manufacturing_po_lines_conv_pos", sql`${table.conversionToBase} > 0`),
  ]
);

export const purchaseOrderRevisions = manufacturingSchema.table(
  "purchase_order_revisions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    purchaseOrderId: uuid("purchase_order_id")
      .notNull()
      .references(() => purchaseOrders.id, { onDelete: "cascade", onUpdate: "cascade" }),
    revisionNumber: integer("revision_number").notNull(),
    reason: text("reason").notNull(),
    previousSnapshot: jsonb("previous_snapshot").$type<Record<string, unknown>>().notNull(),
    revisedBy: uuid("revised_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [index("idx_manufacturing_po_revisions_po").on(table.purchaseOrderId)]
);

export const goodsReceipts = manufacturingSchema.table(
  "goods_receipts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    grnNumber: text("grn_number").notNull(),
    purchaseOrderId: uuid("purchase_order_id")
      .notNull()
      .references(() => purchaseOrders.id, { onDelete: "restrict", onUpdate: "cascade" }),
    supplierId: uuid("supplier_id")
      .notNull()
      .references(() => suppliers.id, { onDelete: "restrict", onUpdate: "cascade" }),
    receiptDate: date("receipt_date").notNull(),
    supplierChallanNumber: text("supplier_challan_number"),
    vehicleNumber: text("vehicle_number"),
    transporterName: text("transporter_name"),
    receivedByUserId: uuid("received_by_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    status: text("status").$type<GrnStatus>().notNull().default("received"),
    inventoryPostingStatus: text("inventory_posting_status")
      .notNull()
      .default("pending_phase_11_inventory"),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_goods_receipts_org_num").on(
      table.organizationId,
      table.grnNumber
    ),
    index("idx_manufacturing_goods_receipts_po").on(table.purchaseOrderId),
  ]
);

export const goodsReceiptLines = manufacturingSchema.table(
  "goods_receipt_lines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    goodsReceiptId: uuid("goods_receipt_id")
      .notNull()
      .references(() => goodsReceipts.id, { onDelete: "cascade", onUpdate: "cascade" }),
    purchaseOrderLineId: uuid("purchase_order_line_id")
      .notNull()
      .references(() => purchaseOrderLines.id, { onDelete: "restrict", onUpdate: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict", onUpdate: "cascade" }),
    variantId: uuid("variant_id").references(() => productVariants.id, {
      onDelete: "restrict",
      onUpdate: "cascade",
    }),
    unitId: uuid("unit_id")
      .notNull()
      .references(() => measurementUnits.id, { onDelete: "restrict", onUpdate: "cascade" }),
    conversionToBase: numeric("conversion_to_base", { precision: 18, scale: 6 })
      .notNull()
      .default("1"),
    receivedQuantity: numeric("received_quantity", { precision: 18, scale: 4 }).notNull(),
    acceptedQuantity: numeric("accepted_quantity", { precision: 18, scale: 4 }).notNull(),
    rejectedQuantity: numeric("rejected_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    returnedQuantity: numeric("returned_quantity", { precision: 18, scale: 4 })
      .notNull()
      .default("0"),
    batchNumber: text("batch_number"),
    rejectionReason: text("rejection_reason"),
  },
  (table) => [
    index("idx_manufacturing_grn_lines_grn").on(table.goodsReceiptId),
    check("chk_manufacturing_grn_lines_received_pos", sql`${table.receivedQuantity} > 0`),
    check("chk_manufacturing_grn_lines_accepted_nonneg", sql`${table.acceptedQuantity} >= 0`),
    check("chk_manufacturing_grn_lines_rejected_nonneg", sql`${table.rejectedQuantity} >= 0`),
    check(
      "chk_manufacturing_grn_lines_split_sum",
      sql`${table.acceptedQuantity} + ${table.rejectedQuantity} = ${table.receivedQuantity}`
    ),
  ]
);

export const purchaseReturns = manufacturingSchema.table(
  "purchase_returns",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    returnNumber: text("return_number").notNull(),
    supplierId: uuid("supplier_id")
      .notNull()
      .references(() => suppliers.id, { onDelete: "restrict", onUpdate: "cascade" }),
    purchaseOrderId: uuid("purchase_order_id")
      .notNull()
      .references(() => purchaseOrders.id, { onDelete: "restrict", onUpdate: "cascade" }),
    goodsReceiptId: uuid("goods_receipt_id")
      .notNull()
      .references(() => goodsReceipts.id, { onDelete: "restrict", onUpdate: "cascade" }),
    returnDate: date("return_date").notNull(),
    reason: text("reason").notNull(),
    status: text("status").$type<PurchaseReturnStatus>().notNull().default("draft"),
    totalReturnAmount: numeric("total_return_amount", { precision: 14, scale: 2 })
      .notNull()
      .default("0"),
    approvedBy: uuid("approved_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    approvedAt: timestamp("approved_at", { withTimezone: true, mode: "date" }),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_purchase_returns_org_num").on(
      table.organizationId,
      table.returnNumber
    ),
    index("idx_manufacturing_purchase_returns_grn").on(table.goodsReceiptId),
  ]
);

export const purchaseReturnLines = manufacturingSchema.table(
  "purchase_return_lines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    purchaseReturnId: uuid("purchase_return_id")
      .notNull()
      .references(() => purchaseReturns.id, { onDelete: "cascade", onUpdate: "cascade" }),
    goodsReceiptLineId: uuid("goods_receipt_line_id")
      .notNull()
      .references(() => goodsReceiptLines.id, { onDelete: "restrict", onUpdate: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict", onUpdate: "cascade" }),
    returnQuantity: numeric("return_quantity", { precision: 18, scale: 4 }).notNull(),
    unitPrice: numeric("unit_price", { precision: 14, scale: 4 }).notNull(),
    lineTotal: numeric("line_total", { precision: 14, scale: 2 }).notNull(),
    reason: text("reason"),
  },
  (table) => [
    index("idx_manufacturing_purchase_return_lines_ret").on(table.purchaseReturnId),
    check("chk_manufacturing_purchase_return_lines_qty_pos", sql`${table.returnQuantity} > 0`),
  ]
);

export const supplierInvoices = manufacturingSchema.table(
  "supplier_invoices",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    supplierId: uuid("supplier_id")
      .notNull()
      .references(() => suppliers.id, { onDelete: "restrict", onUpdate: "cascade" }),
    purchaseOrderId: uuid("purchase_order_id")
      .notNull()
      .references(() => purchaseOrders.id, { onDelete: "restrict", onUpdate: "cascade" }),
    supplierInvoiceNumber: text("supplier_invoice_number").notNull(),
    invoiceDate: date("invoice_date").notNull(),
    dueDate: date("due_date").notNull(),
    currency: text("currency").notNull().default("INR"),
    subtotalAmount: numeric("subtotal_amount", { precision: 14, scale: 2 }).notNull(),
    taxAmount: numeric("tax_amount", { precision: 14, scale: 2 }).notNull().default("0"),
    otherCharges: numeric("other_charges", { precision: 14, scale: 2 }).notNull().default("0"),
    totalAmount: numeric("total_amount", { precision: 14, scale: 2 }).notNull(),
    matchStatus: text("match_status").$type<ThreeWayMatchStatus>().notNull().default("not_checked"),
    status: text("status").$type<SupplierInvoiceStatus>().notNull().default("registered"),
    apPostingStatus: text("ap_posting_status").notNull().default("pending_phase_15_accounts"),
    discrepancySummary: text("discrepancy_summary"),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_supplier_invoices_org_supplier_num").on(
      table.organizationId,
      table.supplierId,
      table.supplierInvoiceNumber
    ),
    index("idx_manufacturing_supplier_invoices_po").on(table.purchaseOrderId),
  ]
);

export const supplierInvoiceLines = manufacturingSchema.table(
  "supplier_invoice_lines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    supplierInvoiceId: uuid("supplier_invoice_id")
      .notNull()
      .references(() => supplierInvoices.id, { onDelete: "cascade", onUpdate: "cascade" }),
    purchaseOrderLineId: uuid("purchase_order_line_id")
      .notNull()
      .references(() => purchaseOrderLines.id, { onDelete: "restrict", onUpdate: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict", onUpdate: "cascade" }),
    billedQuantity: numeric("billed_quantity", { precision: 18, scale: 4 }).notNull(),
    billedUnitPrice: numeric("billed_unit_price", { precision: 14, scale: 4 }).notNull(),
    taxAmount: numeric("tax_amount", { precision: 14, scale: 2 }).notNull().default("0"),
    lineTotal: numeric("line_total", { precision: 14, scale: 2 }).notNull(),
  },
  (table) => [
    index("idx_manufacturing_supplier_invoice_lines_inv").on(table.supplierInvoiceId),
    check("chk_manufacturing_supplier_invoice_lines_qty_pos", sql`${table.billedQuantity} > 0`),
  ]
);

export const invoiceReceiptAllocations = manufacturingSchema.table(
  "invoice_receipt_allocations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    supplierInvoiceId: uuid("supplier_invoice_id")
      .notNull()
      .references(() => supplierInvoices.id, { onDelete: "cascade", onUpdate: "cascade" }),
    goodsReceiptId: uuid("goods_receipt_id")
      .notNull()
      .references(() => goodsReceipts.id, { onDelete: "restrict", onUpdate: "cascade" }),
    allocatedAmount: numeric("allocated_amount", { precision: 14, scale: 2 }).notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_invoice_receipt_alloc").on(
      table.supplierInvoiceId,
      table.goodsReceiptId
    ),
  ]
);

export const procurementDiscrepancies = manufacturingSchema.table(
  "procurement_discrepancies",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    supplierId: uuid("supplier_id")
      .notNull()
      .references(() => suppliers.id, { onDelete: "restrict", onUpdate: "cascade" }),
    purchaseOrderId: uuid("purchase_order_id").references(() => purchaseOrders.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    goodsReceiptId: uuid("goods_receipt_id").references(() => goodsReceipts.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    supplierInvoiceId: uuid("supplier_invoice_id").references(() => supplierInvoices.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    discrepancyType: text("discrepancy_type").$type<DiscrepancyType>().notNull(),
    description: text("description").notNull(),
    varianceAmount: numeric("variance_amount", { precision: 14, scale: 2 }),
    status: text("status").$type<DiscrepancyStatus>().notNull().default("open"),
    resolutionNotes: text("resolution_notes"),
    resolvedBy: uuid("resolved_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    resolvedAt: timestamp("resolved_at", { withTimezone: true, mode: "date" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_manufacturing_procurement_discrepancies_org_status").on(
      table.organizationId,
      table.status
    ),
  ]
);
