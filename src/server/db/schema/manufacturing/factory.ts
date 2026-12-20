import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { manufacturingSchema } from "@/server/db/schema/namespaces";
import { organizationMemberships } from "@/server/db/schema/platform/organization-memberships";
import { organizations } from "@/server/db/schema/platform/organizations";
import { users } from "@/server/db/schema/platform/users";

export const EMPLOYMENT_STATUSES = [
  "invited",
  "active",
  "on_leave",
  "suspended",
  "resigned",
  "terminated",
] as const;
export type EmploymentStatus = (typeof EMPLOYMENT_STATUSES)[number];

export const DEPARTMENT_STATUSES = ["active", "inactive", "archived"] as const;
export type DepartmentStatus = (typeof DEPARTMENT_STATUSES)[number];

export const APPROVAL_STATUSES = ["draft", "pending", "approved", "rejected", "cancelled"] as const;
export type ApprovalStatus = (typeof APPROVAL_STATUSES)[number];

export const factoryProfiles = manufacturingSchema.table(
  "factory_profiles",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    factoryName: text("factory_name").notNull(),
    legalBusinessName: text("legal_business_name"),
    contactEmail: text("contact_email"),
    contactPhone: text("contact_phone"),
    address: text("address"),
    gstin: text("gstin"),
    pan: text("pan"),
    employeeCodePrefix: text("employee_code_prefix").notNull().default("EMP"),
    nextEmployeeSeq: integer("next_employee_seq").notNull().default(1),
    nextSkuSeq: integer("next_sku_seq").notNull().default(1),
    customerCodePrefix: text("customer_code_prefix").notNull().default("CUST"),
    nextCustomerSeq: integer("next_customer_seq").notNull().default(1),
    nextLeadSeq: integer("next_lead_seq").notNull().default(1),
    supplierCodePrefix: text("supplier_code_prefix").notNull().default("SUP"),
    nextSupplierSeq: integer("next_supplier_seq").notNull().default(1),
    nextRequisitionSeq: integer("next_requisition_seq").notNull().default(1),
    nextRfqSeq: integer("next_rfq_seq").notNull().default(1),
    nextPoSeq: integer("next_po_seq").notNull().default(1),
    nextGrnSeq: integer("next_grn_seq").notNull().default(1),
    nextReturnSeq: integer("next_return_seq").notNull().default(1),
    nextWarehouseSeq: integer("next_warehouse_seq").notNull().default(1),
    nextBatchSeq: integer("next_batch_seq").notNull().default(1),
    nextMovementSeq: integer("next_movement_seq").notNull().default(1),
    nextTransferSeq: integer("next_transfer_seq").notNull().default(1),
    nextAdjustmentSeq: integer("next_adjustment_seq").notNull().default(1),
    nextCountSeq: integer("next_count_seq").notNull().default(1),
    nextDamageSeq: integer("next_damage_seq").notNull().default(1),
    nextBomSeq: integer("next_bom_seq").notNull().default(1),
    nextPlanSeq: integer("next_plan_seq").notNull().default(1),
    nextMoSeq: integer("next_mo_seq").notNull().default(1),
    nextProdBatchSeq: integer("next_prod_batch_seq").notNull().default(1),
    nextInspectionSeq: integer("next_inspection_seq").notNull().default(1),
    nextWastageSeq: integer("next_wastage_seq").notNull().default(1),
    nextFgReceiptSeq: integer("next_fg_receipt_seq").notNull().default(1),
    nextReworkSeq: integer("next_rework_seq").notNull().default(1),
    nextInboundSeq: integer("next_inbound_seq").notNull().default(1),
    nextPutawaySeq: integer("next_putaway_seq").notNull().default(1),
    nextFulfillmentSeq: integer("next_fulfillment_seq").notNull().default(1),
    nextPickSeq: integer("next_pick_seq").notNull().default(1),
    nextPackSeq: integer("next_pack_seq").notNull().default(1),
    nextPackageSeq: integer("next_package_seq").notNull().default(1),
    nextManifestSeq: integer("next_manifest_seq").notNull().default(1),
    nextHandoverSeq: integer("next_handover_seq").notNull().default(1),
    nextShipmentSeq: integer("next_shipment_seq").notNull().default(1),
    nextDeliveryRunSeq: integer("next_delivery_run_seq").notNull().default(1),
    nextCodCollectionSeq: integer("next_cod_collection_seq").notNull().default(1),
    nextRtoSeq: integer("next_rto_seq").notNull().default(1),
    nextJournalSeq: integer("next_journal_seq").notNull().default(1),
    nextInvoiceSeq: integer("next_invoice_seq").notNull().default(1),
    nextCreditNoteSeq: integer("next_credit_note_seq").notNull().default(1),
    nextExpenseSeq: integer("next_expense_seq").notNull().default(1),
    nextSettlementSeq: integer("next_settlement_seq").notNull().default(1),
    nextPaymentSeq: integer("next_payment_seq").notNull().default(1),
    nextRefundSeq: integer("next_refund_seq").notNull().default(1),
    currency: text("currency").notNull().default("INR"),
    timezone: text("timezone").notNull().default("Asia/Kolkata"),
    locale: text("locale").notNull().default("en-IN"),
    status: text("status").notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_factory_profiles_org").on(table.organizationId),
    check(
      "chk_manufacturing_factory_profiles_status",
      sql`${table.status} IN ('active', 'suspended')`
    ),
    check("chk_manufacturing_factory_profiles_seq", sql`${table.nextEmployeeSeq} >= 1`),
  ]
);

export const factoryDepartments = manufacturingSchema.table(
  "factory_departments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    description: text("description"),
    managerEmployeeId: uuid("manager_employee_id"),
    status: text("status").$type<DepartmentStatus>().notNull().default("active"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_factory_departments_org_code").on(
      table.organizationId,
      table.code
    ),
    check(
      "chk_manufacturing_factory_departments_status",
      sql`${table.status} IN ('active', 'inactive', 'archived')`
    ),
  ]
);

export const factoryEmployees = manufacturingSchema.table(
  "factory_employees",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict", onUpdate: "cascade" }),
    membershipId: uuid("membership_id")
      .notNull()
      .references(() => organizationMemberships.id, { onDelete: "restrict", onUpdate: "cascade" }),
    employeeCode: text("employee_code").notNull(),
    fullName: text("full_name").notNull(),
    workEmail: text("work_email").notNull(),
    contactNumber: text("contact_number"),
    designation: text("designation"),
    departmentId: uuid("department_id").references(() => factoryDepartments.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    reportingManagerId: uuid("reporting_manager_id"),
    joiningDate: date("joining_date"),
    employmentStatus: text("employment_status")
      .$type<EmploymentStatus>()
      .notNull()
      .default("active"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_factory_employees_org_code").on(
      table.organizationId,
      table.employeeCode
    ),
    uniqueIndex("uq_manufacturing_factory_employees_org_user").on(
      table.organizationId,
      table.userId
    ),
    uniqueIndex("uq_manufacturing_factory_employees_membership").on(table.membershipId),
    index("idx_manufacturing_factory_employees_dept").on(table.departmentId),
    check(
      "chk_manufacturing_factory_employees_status",
      sql`${table.employmentStatus} IN ('invited', 'active', 'on_leave', 'suspended', 'resigned', 'terminated')`
    ),
    check(
      "chk_manufacturing_factory_employees_no_self_manager",
      sql`${table.reportingManagerId} IS NULL OR ${table.reportingManagerId} <> ${table.id}`
    ),
  ]
);

export const approvalPolicies = manufacturingSchema.table(
  "approval_policies",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    requestType: text("request_type").notNull(),
    requiredPermission: text("required_permission").notNull(),
    requireIndependentReview: boolean("require_independent_review").notNull().default(true),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_approval_policies_org_type").on(
      table.organizationId,
      table.requestType
    ),
  ]
);

export const approvalRequests = manufacturingSchema.table(
  "approval_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    requestType: text("request_type").notNull(),
    entityType: text("entity_type").notNull(),
    entityId: uuid("entity_id"),
    requesterEmployeeId: uuid("requester_employee_id")
      .notNull()
      .references(() => factoryEmployees.id, { onDelete: "restrict", onUpdate: "cascade" }),
    summary: text("summary").notNull(),
    status: text("status").$type<ApprovalStatus>().notNull().default("pending"),
    version: integer("version").notNull().default(1),
    submittedAt: timestamp("submitted_at", { withTimezone: true, mode: "date" })
      .defaultNow()
      .notNull(),
    decidedAt: timestamp("decided_at", { withTimezone: true, mode: "date" }),
    decidedByEmployeeId: uuid("decided_by_employee_id").references(() => factoryEmployees.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    decisionReason: text("decision_reason"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_manufacturing_approval_requests_org_status").on(table.organizationId, table.status),
    check(
      "chk_manufacturing_approval_requests_status",
      sql`${table.status} IN ('draft', 'pending', 'approved', 'rejected', 'cancelled')`
    ),
  ]
);

export const approvalDecisions = manufacturingSchema.table("approval_decisions", {
  id: uuid("id").defaultRandom().primaryKey(),
  approvalRequestId: uuid("approval_request_id")
    .notNull()
    .references(() => approvalRequests.id, { onDelete: "cascade", onUpdate: "cascade" }),
  actorEmployeeId: uuid("actor_employee_id")
    .notNull()
    .references(() => factoryEmployees.id, { onDelete: "restrict", onUpdate: "cascade" }),
  decision: text("decision").notNull(),
  reason: text("reason"),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
});
