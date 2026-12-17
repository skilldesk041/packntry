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
import { factoryEmployees } from "@/server/db/schema/manufacturing/factory";
import { products, productVariants } from "@/server/db/schema/manufacturing/products";
import { publicEnquiries } from "@/server/db/schema/manufacturing/public-catalogue";
import { manufacturingSchema } from "@/server/db/schema/namespaces";
import { organizations } from "@/server/db/schema/platform/organizations";
import { users } from "@/server/db/schema/platform/users";

export const CUSTOMER_TYPES = [
  "individual_retail",
  "retail_shopkeeper",
  "wholesale_buyer",
  "distributor",
  "restaurant_cafe",
  "caterer",
  "event_business",
  "corporate",
  "institutional",
  "other_business",
] as const;
export type CustomerType = (typeof CUSTOMER_TYPES)[number];

export const CUSTOMER_STATUSES = [
  "draft",
  "active",
  "inactive",
  "on_hold",
  "blocked",
  "archived",
] as const;
export type CustomerStatus = (typeof CUSTOMER_STATUSES)[number];

export const GST_STATUSES = ["unregistered", "registered", "composition", "exempt"] as const;
export type GstStatus = (typeof GST_STATUSES)[number];

export const GST_VERIFICATION_STATUSES = ["unverified", "format_valid", "verified"] as const;
export type GstVerificationStatus = (typeof GST_VERIFICATION_STATUSES)[number];

export const PAYMENT_TERMS = [
  "advance",
  "on_delivery",
  "net_7",
  "net_15",
  "net_30",
  "custom",
] as const;
export type PaymentTerm = (typeof PAYMENT_TERMS)[number];

export const CREDIT_STATUSES = [
  "not_enabled",
  "pending_approval",
  "approved",
  "suspended",
] as const;
export type CreditStatus = (typeof CREDIT_STATUSES)[number];

export const ADDRESS_TYPES = [
  "billing",
  "shipping",
  "office",
  "warehouse",
  "retail_store",
  "other",
] as const;
export type AddressType = (typeof ADDRESS_TYPES)[number];

export const LEAD_SOURCES = [
  "website",
  "whatsapp",
  "phone_call",
  "walk_in",
  "referral",
  "distributor_application",
  "social_media",
  "email",
  "field_sales",
  "exhibition_event",
  "manual",
] as const;
export type LeadSource = (typeof LEAD_SOURCES)[number];

export const LEAD_STAGES = [
  "new",
  "contacted",
  "qualified",
  "requirement_confirmed",
  "pricing_discussion",
  "negotiation",
  "converted",
  "lost",
] as const;
export type LeadStage = (typeof LEAD_STAGES)[number];

export const CRM_PRIORITIES = ["low", "medium", "high", "urgent"] as const;
export type CrmPriority = (typeof CRM_PRIORITIES)[number];

export const FOLLOWUP_TYPES = [
  "phone_call",
  "whatsapp",
  "email",
  "business_meeting",
  "product_discussion",
  "pricing_discussion",
  "document_collection",
  "other",
] as const;
export type FollowUpType = (typeof FOLLOWUP_TYPES)[number];

export const FOLLOWUP_STATUSES = [
  "pending",
  "in_progress",
  "completed",
  "rescheduled",
  "cancelled",
] as const;
export type FollowUpStatus = (typeof FOLLOWUP_STATUSES)[number];

export const PRICING_MODES = ["fixed_price", "percentage_discount", "fixed_discount"] as const;
export type PricingMode = (typeof PRICING_MODES)[number];

export const customers = manufacturingSchema.table(
  "customers",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    customerCode: text("customer_code").notNull(),
    name: text("name").notNull(),
    businessName: text("business_name"),
    legalBusinessName: text("legal_business_name"),
    customerType: text("customer_type")
      .$type<CustomerType>()
      .notNull()
      .default("retail_shopkeeper"),
    segment: text("segment").notNull().default("b2b"),
    status: text("status").$type<CustomerStatus>().notNull().default("active"),
    source: text("source").$type<LeadSource>().notNull().default("manual"),
    primaryContactName: text("primary_contact_name"),
    mobile: text("mobile"),
    alternateMobile: text("alternate_mobile"),
    email: text("email"),
    whatsapp: text("whatsapp"),
    preferredContactMethod: text("preferred_contact_method").default("phone"),
    gstStatus: text("gst_status").$type<GstStatus>().notNull().default("unregistered"),
    gstin: text("gstin"),
    gstVerificationStatus: text("gst_verification_status")
      .$type<GstVerificationStatus>()
      .notNull()
      .default("unverified"),
    website: text("website"),
    paymentTerms: text("payment_terms").$type<PaymentTerm>().notNull().default("advance"),
    customPaymentDays: integer("custom_payment_days"),
    pricingCategory: text("pricing_category").notNull().default("standard"),
    creditEligible: boolean("credit_eligible").notNull().default(false),
    approvedCreditLimit: numeric("approved_credit_limit", { precision: 14, scale: 2 })
      .notNull()
      .default("0.00"),
    creditStatus: text("credit_status").$type<CreditStatus>().notNull().default("not_enabled"),
    assignedEmployeeId: uuid("assigned_employee_id").references(() => factoryEmployees.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    tags: jsonb("tags").$type<string[]>().notNull().default([]),
    notes: text("notes"),
    sourceLeadId: uuid("source_lead_id"),
    createdByUserId: uuid("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_customers_org_code").on(table.organizationId, table.customerCode),
    index("idx_manufacturing_customers_org_status").on(table.organizationId, table.status),
    index("idx_manufacturing_customers_org_mobile").on(table.organizationId, table.mobile),
    index("idx_manufacturing_customers_org_gstin").on(table.organizationId, table.gstin),
    check(
      "chk_manufacturing_customers_credit_non_negative",
      sql`${table.approvedCreditLimit} >= 0`
    ),
    check("chk_manufacturing_customers_segment", sql`${table.segment} IN ('b2b', 'b2c')`),
  ]
);

export const customerContacts = manufacturingSchema.table(
  "customer_contacts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade", onUpdate: "cascade" }),
    name: text("name").notNull(),
    designation: text("designation"),
    department: text("department"),
    roleLabel: text("role_label"),
    mobile: text("mobile"),
    email: text("email"),
    preferredContactMethod: text("preferred_contact_method").default("phone"),
    isPrimary: boolean("is_primary").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [index("idx_manufacturing_customer_contacts_customer").on(table.customerId)]
);

export const customerAddresses = manufacturingSchema.table(
  "customer_addresses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade", onUpdate: "cascade" }),
    addressType: text("address_type").$type<AddressType>().notNull().default("billing"),
    label: text("label"),
    contactPerson: text("contact_person"),
    line1: text("line1").notNull(),
    line2: text("line2"),
    city: text("city").notNull(),
    district: text("district"),
    state: text("state").notNull(),
    pinCode: text("pin_code").notNull(),
    country: text("country").notNull().default("India"),
    isDefaultBilling: boolean("is_default_billing").notNull().default(false),
    isDefaultShipping: boolean("is_default_shipping").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [index("idx_manufacturing_customer_addresses_customer").on(table.customerId)]
);

export const crmLeads = manufacturingSchema.table(
  "crm_leads",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    leadCode: text("lead_code").notNull(),
    contactName: text("contact_name").notNull(),
    businessName: text("business_name"),
    customerType: text("customer_type").$type<CustomerType>().notNull().default("wholesale_buyer"),
    mobile: text("mobile"),
    email: text("email"),
    source: text("source").$type<LeadSource>().notNull().default("manual"),
    stage: text("stage").$type<LeadStage>().notNull().default("new"),
    priority: text("priority").$type<CrmPriority>().notNull().default("medium"),
    productId: uuid("product_id").references(() => products.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    variantId: uuid("variant_id").references(() => productVariants.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    productInterestSummary: text("product_interest_summary"),
    requestedQuantity: numeric("requested_quantity", { precision: 14, scale: 4 }),
    requestedUnitCode: text("requested_unit_code"),
    estimatedValueInr: numeric("estimated_value_inr", { precision: 14, scale: 2 }),
    lostReason: text("lost_reason"),
    sourceEnquiryId: uuid("source_enquiry_id").references(() => publicEnquiries.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    convertedCustomerId: uuid("converted_customer_id").references(() => customers.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    convertedAt: timestamp("converted_at", { withTimezone: true, mode: "date" }),
    assignedEmployeeId: uuid("assigned_employee_id").references(() => factoryEmployees.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    nextFollowUpAt: timestamp("next_follow_up_at", { withTimezone: true, mode: "date" }),
    notes: text("notes"),
    version: integer("version").notNull().default(1),
    createdByUserId: uuid("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_crm_leads_org_code").on(table.organizationId, table.leadCode),
    uniqueIndex("uq_manufacturing_crm_leads_source_enquiry").on(table.sourceEnquiryId),
    index("idx_manufacturing_crm_leads_org_stage").on(table.organizationId, table.stage),
    index("idx_manufacturing_crm_leads_org_assigned").on(
      table.organizationId,
      table.assignedEmployeeId
    ),
  ]
);

export const crmLeadStageHistory = manufacturingSchema.table(
  "crm_lead_stage_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    leadId: uuid("lead_id")
      .notNull()
      .references(() => crmLeads.id, { onDelete: "cascade", onUpdate: "cascade" }),
    fromStage: text("from_stage").$type<LeadStage>(),
    toStage: text("to_stage").$type<LeadStage>().notNull(),
    reason: text("reason"),
    changedByUserId: uuid("changed_by_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [index("idx_manufacturing_crm_lead_stage_history_lead").on(table.leadId)]
);

export const crmFollowUps = manufacturingSchema.table(
  "crm_follow_ups",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    customerId: uuid("customer_id").references(() => customers.id, {
      onDelete: "cascade",
      onUpdate: "cascade",
    }),
    leadId: uuid("lead_id").references(() => crmLeads.id, {
      onDelete: "cascade",
      onUpdate: "cascade",
    }),
    title: text("title").notNull(),
    followUpType: text("follow_up_type").$type<FollowUpType>().notNull().default("phone_call"),
    assignedEmployeeId: uuid("assigned_employee_id").references(() => factoryEmployees.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    scheduledAt: timestamp("scheduled_at", { withTimezone: true, mode: "date" }).notNull(),
    priority: text("priority").$type<CrmPriority>().notNull().default("medium"),
    description: text("description"),
    status: text("status").$type<FollowUpStatus>().notNull().default("pending"),
    completedAt: timestamp("completed_at", { withTimezone: true, mode: "date" }),
    completionNotes: text("completion_notes"),
    nextFollowUpAt: timestamp("next_follow_up_at", { withTimezone: true, mode: "date" }),
    createdByUserId: uuid("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_manufacturing_crm_followups_org_status_scheduled").on(
      table.organizationId,
      table.status,
      table.scheduledAt
    ),
    check(
      "chk_manufacturing_crm_followups_target",
      sql`${table.customerId} IS NOT NULL OR ${table.leadId} IS NOT NULL`
    ),
  ]
);

export const crmCommunications = manufacturingSchema.table(
  "crm_communications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    customerId: uuid("customer_id").references(() => customers.id, {
      onDelete: "cascade",
      onUpdate: "cascade",
    }),
    leadId: uuid("lead_id").references(() => crmLeads.id, {
      onDelete: "cascade",
      onUpdate: "cascade",
    }),
    channel: text("channel").notNull().default("phone_call"),
    direction: text("direction").notNull().default("outbound"),
    summary: text("summary").notNull(),
    isProviderConfirmed: boolean("is_provider_confirmed").notNull().default(false),
    actorUserId: uuid("actor_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_manufacturing_crm_comms_customer").on(table.customerId),
    index("idx_manufacturing_crm_comms_lead").on(table.leadId),
  ]
);

export const customerPricingAgreements = manufacturingSchema.table(
  "customer_pricing_agreements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade", onUpdate: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict", onUpdate: "cascade" }),
    variantId: uuid("variant_id").references(() => productVariants.id, {
      onDelete: "restrict",
      onUpdate: "cascade",
    }),
    pricingMode: text("pricing_mode").$type<PricingMode>().notNull().default("fixed_price"),
    unitPriceInr: numeric("unit_price_inr", { precision: 14, scale: 4 }),
    discountValue: numeric("discount_value", { precision: 10, scale: 4 }),
    unitCode: text("unit_code").notNull().default("PCS"),
    minQuantity: numeric("min_quantity", { precision: 14, scale: 4 }).notNull().default("1"),
    effectiveFrom: timestamp("effective_from", { withTimezone: true, mode: "date" }).notNull(),
    effectiveTo: timestamp("effective_to", { withTimezone: true, mode: "date" }),
    isActive: boolean("is_active").notNull().default(true),
    approvedByUserId: uuid("approved_by_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    notes: text("notes"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_manufacturing_cust_pricing_customer_product").on(
      table.organizationId,
      table.customerId,
      table.productId
    ),
    check("chk_manufacturing_cust_pricing_min_qty", sql`${table.minQuantity} > 0`),
  ]
);

export const customerPricingHistory = manufacturingSchema.table(
  "customer_pricing_history",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    agreementId: uuid("agreement_id")
      .notNull()
      .references(() => customerPricingAgreements.id, { onDelete: "cascade", onUpdate: "cascade" }),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade", onUpdate: "cascade" }),
    productId: uuid("product_id")
      .notNull()
      .references(() => products.id, { onDelete: "restrict", onUpdate: "cascade" }),
    previousSummary: text("previous_summary"),
    newSummary: text("new_summary").notNull(),
    reason: text("reason"),
    changedByUserId: uuid("changed_by_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [index("idx_manufacturing_cust_pricing_history_customer").on(table.customerId)]
);

export const customerCreditRequests = manufacturingSchema.table(
  "customer_credit_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    customerId: uuid("customer_id")
      .notNull()
      .references(() => customers.id, { onDelete: "cascade", onUpdate: "cascade" }),
    requestedLimitInr: numeric("requested_limit_inr", { precision: 14, scale: 2 }).notNull(),
    previousLimitInr: numeric("previous_limit_inr", { precision: 14, scale: 2 }).notNull(),
    paymentTerms: text("payment_terms").$type<PaymentTerm>().notNull().default("net_15"),
    reason: text("reason").notNull(),
    status: text("status").notNull().default("pending"),
    requestedByUserId: uuid("requested_by_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    reviewedByUserId: uuid("reviewed_by_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true, mode: "date" }),
    reviewNote: text("review_note"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_manufacturing_cust_credit_req_org_status").on(table.organizationId, table.status),
    check("chk_manufacturing_cust_credit_req_non_neg", sql`${table.requestedLimitInr} >= 0`),
    check(
      "chk_manufacturing_cust_credit_req_status",
      sql`${table.status} IN ('pending', 'approved', 'rejected')`
    ),
  ]
);
