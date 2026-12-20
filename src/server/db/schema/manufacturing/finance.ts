import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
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
import { suppliers } from "@/server/db/schema/manufacturing/purchase";
import { codCollections } from "@/server/db/schema/manufacturing/logistics";

export const ACCOUNT_CATEGORIES = [
  "asset",
  "liability",
  "equity",
  "revenue",
  "cogs",
  "operating_expense",
  "other_income",
  "other_expense",
] as const;
export type AccountCategory = (typeof ACCOUNT_CATEGORIES)[number];

export const INVOICE_TYPES = [
  "tax_invoice",
  "commercial_invoice",
  "bill_of_supply",
  "proforma_invoice",
] as const;
export type InvoiceType = (typeof INVOICE_TYPES)[number];

export const SETTLEMENT_STATUSES = [
  "pending",
  "eligible",
  "draft_statement",
  "under_review",
  "approved",
  "payment_pending",
  "paid",
  "reconciled",
  "closed",
  "on_hold",
  "disputed",
  "failed_payment",
  "cancelled_draft",
  "reversed",
] as const;
export type SettlementStatus = (typeof SETTLEMENT_STATUSES)[number];

export const REFUND_STATUSES = [
  "requested",
  "under_review",
  "approved",
  "processing",
  "completed",
  "reconciled",
  "rejected",
  "failed",
  "cancelled",
] as const;
export type RefundStatus = (typeof REFUND_STATUSES)[number];

export const EXPENSE_CATEGORIES = [
  "rent",
  "salary",
  "electricity",
  "water",
  "internet",
  "raw_materials",
  "packaging",
  "transportation",
  "machine_maintenance",
  "marketing",
  "office",
  "software",
  "payment_gateway_fees",
  "miscellaneous",
] as const;
export type ExpenseCategory = (typeof EXPENSE_CATEGORIES)[number];

export const financialAccounts = manufacturingSchema.table(
  "financial_accounts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    accountCode: text("account_code").notNull(),
    name: text("name").notNull(),
    category: text("category").$type<AccountCategory>().notNull(),
    subType: text("sub_type").notNull().default("general"),
    currentBalance: numeric("current_balance", { precision: 16, scale: 2 }).notNull().default("0"),
    isSystem: boolean("is_system").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_fin_accounts_org_code").on(
      table.organizationId,
      table.accountCode
    ),
  ]
);

export const financialPeriods = manufacturingSchema.table(
  "financial_periods",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    periodCode: text("period_code").notNull(),
    fiscalYear: text("fiscal_year").notNull(),
    startDate: text("start_date").notNull(),
    endDate: text("end_date").notNull(),
    status: text("status").notNull().default("open"),
    closedBy: uuid("closed_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    reopenReason: text("reopen_reason"),
    closedAt: timestamp("closed_at", { withTimezone: true, mode: "date" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_fin_periods_org_code").on(table.organizationId, table.periodCode),
  ]
);

export const journalEntries = manufacturingSchema.table(
  "journal_entries",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    periodId: uuid("period_id").references(() => financialPeriods.id, {
      onDelete: "restrict",
      onUpdate: "cascade",
    }),
    entryNumber: text("entry_number").notNull(),
    postingDate: text("posting_date").notNull(),
    sourceModule: text("source_module").notNull().default("manual"),
    sourceRecordId: text("source_record_id"),
    narration: text("narration").notNull(),
    totalDebit: numeric("total_debit", { precision: 16, scale: 2 }).notNull(),
    totalCredit: numeric("total_credit", { precision: 16, scale: 2 }).notNull(),
    reversedEntryId: uuid("reversed_entry_id"),
    status: text("status").notNull().default("posted"),
    idempotencyKey: text("idempotency_key").notNull(),
    createdBy: uuid("created_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_journal_entries_org_num").on(
      table.organizationId,
      table.entryNumber
    ),
    uniqueIndex("uq_manufacturing_journal_entries_org_idemp").on(
      table.organizationId,
      table.idempotencyKey
    ),
    check("chk_manufacturing_journal_balanced", sql`${table.totalDebit} = ${table.totalCredit}`),
  ]
);

export const journalEntryLines = manufacturingSchema.table(
  "journal_entry_lines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    journalEntryId: uuid("journal_entry_id")
      .notNull()
      .references(() => journalEntries.id, { onDelete: "cascade", onUpdate: "cascade" }),
    accountId: uuid("account_id")
      .notNull()
      .references(() => financialAccounts.id, { onDelete: "restrict", onUpdate: "cascade" }),
    debitAmount: numeric("debit_amount", { precision: 16, scale: 2 }).notNull().default("0"),
    creditAmount: numeric("credit_amount", { precision: 16, scale: 2 }).notNull().default("0"),
    description: text("description"),
  },
  (table) => [index("idx_manufacturing_journal_lines_entry").on(table.journalEntryId)]
);

export const taxConfigurations = manufacturingSchema.table(
  "tax_configurations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    legalName: text("legal_name").notNull(),
    gstin: text("gstin").notNull(),
    stateCode: text("state_code").notNull(),
    registeredAddress: text("registered_address").notNull(),
    defaultGstRatePercent: numeric("default_gst_rate_percent", { precision: 5, scale: 2 })
      .notNull()
      .default("18.00"),
    effectiveFrom: text("effective_from").notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [index("idx_manufacturing_tax_configs_org").on(table.organizationId)]
);

export const invoices = manufacturingSchema.table(
  "invoices",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    customerId: uuid("customer_id").references(() => customers.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    invoiceNumber: text("invoice_number").notNull(),
    invoiceType: text("invoice_type").$type<InvoiceType>().notNull().default("tax_invoice"),
    invoiceDate: text("invoice_date").notNull(),
    sourceOrderNumber: text("source_order_number").notNull(),
    sellerLegalName: text("seller_legal_name").notNull(),
    sellerGstin: text("seller_gstin").notNull(),
    sellerStateCode: text("seller_state_code").notNull(),
    buyerName: text("buyer_name").notNull(),
    buyerGstin: text("buyer_gstin"),
    placeOfSupplyStateCode: text("place_of_supply_state_code").notNull(),
    isInterState: boolean("is_inter_state").notNull().default(false),
    taxableValue: numeric("taxable_value", { precision: 16, scale: 2 }).notNull(),
    cgstAmount: numeric("cgst_amount", { precision: 16, scale: 2 }).notNull().default("0"),
    sgstAmount: numeric("sgst_amount", { precision: 16, scale: 2 }).notNull().default("0"),
    igstAmount: numeric("igst_amount", { precision: 16, scale: 2 }).notNull().default("0"),
    shippingCharge: numeric("shipping_charge", { precision: 14, scale: 2 }).notNull().default("0"),
    totalAmount: numeric("total_amount", { precision: 16, scale: 2 }).notNull(),
    paidAmount: numeric("paid_amount", { precision: 16, scale: 2 }).notNull().default("0"),
    status: text("status").notNull().default("issued"),
    idempotencyKey: text("idempotency_key").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_invoices_org_num").on(table.organizationId, table.invoiceNumber),
    uniqueIndex("uq_manufacturing_invoices_org_idemp").on(
      table.organizationId,
      table.idempotencyKey
    ),
  ]
);

export const invoiceLines = manufacturingSchema.table(
  "invoice_lines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    invoiceId: uuid("invoice_id")
      .notNull()
      .references(() => invoices.id, { onDelete: "cascade", onUpdate: "cascade" }),
    description: text("description").notNull(),
    hsnSacCode: text("hsn_sac_code"),
    quantity: numeric("quantity", { precision: 18, scale: 4 }).notNull(),
    unitPrice: numeric("unit_price", { precision: 14, scale: 2 }).notNull(),
    discountAmount: numeric("discount_amount", { precision: 14, scale: 2 }).notNull().default("0"),
    taxableValue: numeric("taxable_value", { precision: 16, scale: 2 }).notNull(),
    gstRatePercent: numeric("gst_rate_percent", { precision: 5, scale: 2 }).notNull(),
    cgstAmount: numeric("cgst_amount", { precision: 14, scale: 2 }).notNull().default("0"),
    sgstAmount: numeric("sgst_amount", { precision: 14, scale: 2 }).notNull().default("0"),
    igstAmount: numeric("igst_amount", { precision: 14, scale: 2 }).notNull().default("0"),
    lineTotal: numeric("line_total", { precision: 16, scale: 2 }).notNull(),
  },
  (table) => [index("idx_manufacturing_invoice_lines_inv").on(table.invoiceId)]
);

export const creditNotes = manufacturingSchema.table(
  "credit_notes",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    invoiceId: uuid("invoice_id").references(() => invoices.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    creditNoteNumber: text("credit_note_number").notNull(),
    amount: numeric("amount", { precision: 16, scale: 2 }).notNull(),
    reason: text("reason").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_credit_notes_org_num").on(
      table.organizationId,
      table.creditNoteNumber
    ),
  ]
);

export const debitNotes = manufacturingSchema.table("debit_notes", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
  debitNoteNumber: text("debit_note_number").notNull(),
  amount: numeric("amount", { precision: 16, scale: 2 }).notNull(),
  reason: text("reason").notNull(),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
});

export const paymentTransactions = manufacturingSchema.table(
  "payment_transactions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    paymentNumber: text("payment_number").notNull(),
    gateway: text("gateway").notNull().default("razorpay"),
    gatewayPaymentId: text("gateway_payment_id"),
    gatewayOrderId: text("gateway_order_id"),
    sourceOrderNumber: text("source_order_number").notNull(),
    amount: numeric("amount", { precision: 16, scale: 2 }).notNull(),
    gatewayFee: numeric("gateway_fee", { precision: 14, scale: 2 }).notNull().default("0"),
    gatewayTax: numeric("gateway_tax", { precision: 14, scale: 2 }).notNull().default("0"),
    status: text("status").notNull().default("captured"),
    settlementStatus: text("settlement_status").notNull().default("pending_settlement"),
    idempotencyKey: text("idempotency_key").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_payments_org_idemp").on(
      table.organizationId,
      table.idempotencyKey
    ),
  ]
);

export const gatewaySettlements = manufacturingSchema.table("gateway_settlements", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
  paymentTransactionId: uuid("payment_transaction_id")
    .notNull()
    .references(() => paymentTransactions.id, { onDelete: "cascade", onUpdate: "cascade" }),
  gatewaySettlementRef: text("gateway_settlement_ref").notNull(),
  grossAmount: numeric("gross_amount", { precision: 16, scale: 2 }).notNull(),
  deductionsAmount: numeric("deductions_amount", { precision: 14, scale: 2 })
    .notNull()
    .default("0"),
  netSettledAmount: numeric("net_settled_amount", { precision: 16, scale: 2 }).notNull(),
  settledAt: timestamp("settled_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
});

export const codRemittances = manufacturingSchema.table(
  "cod_remittances",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    codCollectionId: uuid("cod_collection_id")
      .notNull()
      .references(() => codCollections.id, { onDelete: "restrict", onUpdate: "cascade" }),
    remittedAmount: numeric("remitted_amount", { precision: 16, scale: 2 }).notNull(),
    bankReference: text("bank_reference").notNull(),
    idempotencyKey: text("idempotency_key").notNull(),
    remittedAt: timestamp("remitted_at", { withTimezone: true, mode: "date" })
      .defaultNow()
      .notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_cod_remittances_col").on(table.codCollectionId),
    uniqueIndex("uq_manufacturing_cod_remittances_idemp").on(
      table.organizationId,
      table.idempotencyKey
    ),
  ]
);

export const commissionRules = manufacturingSchema.table("commission_rules", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
  name: text("name").notNull(),
  commissionType: text("commission_type").notNull().default("percentage"),
  rateValue: numeric("rate_value", { precision: 10, scale: 2 }).notNull(),
  calculationBasis: text("calculation_basis").notNull().default("tax_exclusive_product_value"),
  effectiveFrom: text("effective_from").notNull(),
  isActive: boolean("is_active").notNull().default(true),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
});

export const commissionRecords = manufacturingSchema.table("commission_records", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
  sourceOrderNumber: text("source_order_number").notNull(),
  eligibleBaseAmount: numeric("eligible_base_amount", { precision: 16, scale: 2 }).notNull(),
  commissionRatePercent: numeric("commission_rate_percent", { precision: 5, scale: 2 }).notNull(),
  commissionAmount: numeric("commission_amount", { precision: 16, scale: 2 }).notNull(),
  sellerOfRecord: text("seller_of_record").notNull().default("manufacturer"),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
});

export const manufacturerSettlements = manufacturingSchema.table(
  "manufacturer_settlements",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    settlementNumber: text("settlement_number").notNull(),
    cycleType: text("cycle_type").notNull().default("weekly"),
    periodStartDate: text("period_start_date").notNull(),
    periodEndDate: text("period_end_date").notNull(),
    grossEligibleAmount: numeric("gross_eligible_amount", { precision: 16, scale: 2 }).notNull(),
    commissionDeduction: numeric("commission_deduction", { precision: 16, scale: 2 })
      .notNull()
      .default("0"),
    refundDeduction: numeric("refund_deduction", { precision: 16, scale: 2 })
      .notNull()
      .default("0"),
    expenseAdjustment: numeric("expense_adjustment", { precision: 16, scale: 2 })
      .notNull()
      .default("0"),
    netPayableAmount: numeric("net_payable_amount", { precision: 16, scale: 2 }).notNull(),
    status: text("status").$type<SettlementStatus>().notNull().default("draft_statement"),
    payoutReference: text("payout_reference"),
    approvedBy: uuid("approved_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    idempotencyKey: text("idempotency_key").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_settlements_org_num").on(
      table.organizationId,
      table.settlementNumber
    ),
    uniqueIndex("uq_manufacturing_settlements_org_idemp").on(
      table.organizationId,
      table.idempotencyKey
    ),
  ]
);

export const settlementLines = manufacturingSchema.table(
  "settlement_lines",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    settlementId: uuid("settlement_id")
      .notNull()
      .references(() => manufacturerSettlements.id, { onDelete: "cascade", onUpdate: "cascade" }),
    sourceOrderNumber: text("source_order_number").notNull(),
    orderAmount: numeric("order_amount", { precision: 16, scale: 2 }).notNull(),
    commissionAmount: numeric("commission_amount", { precision: 16, scale: 2 }).notNull(),
    netAmount: numeric("net_amount", { precision: 16, scale: 2 }).notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_settlement_lines_order").on(
      table.organizationId,
      table.sourceOrderNumber
    ),
  ]
);

export const supplierPayables = manufacturingSchema.table("supplier_payables", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
  supplierId: uuid("supplier_id").references(() => suppliers.id, {
    onDelete: "set null",
    onUpdate: "cascade",
  }),
  billReference: text("bill_reference").notNull(),
  totalAmount: numeric("total_amount", { precision: 16, scale: 2 }).notNull(),
  paidAmount: numeric("paid_amount", { precision: 16, scale: 2 }).notNull().default("0"),
  outstandingAmount: numeric("outstanding_amount", { precision: 16, scale: 2 }).notNull(),
  dueDate: text("due_date"),
  status: text("status").notNull().default("open"),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
});

export const customerReceivables = manufacturingSchema.table("customer_receivables", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
  customerId: uuid("customer_id").references(() => customers.id, {
    onDelete: "set null",
    onUpdate: "cascade",
  }),
  invoiceId: uuid("invoice_id").references(() => invoices.id, {
    onDelete: "set null",
    onUpdate: "cascade",
  }),
  totalAmount: numeric("total_amount", { precision: 16, scale: 2 }).notNull(),
  receivedAmount: numeric("received_amount", { precision: 16, scale: 2 }).notNull().default("0"),
  outstandingAmount: numeric("outstanding_amount", { precision: 16, scale: 2 }).notNull(),
  dueDate: text("due_date"),
  status: text("status").notNull().default("open"),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
});

export const expenseRecords = manufacturingSchema.table(
  "expense_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    expenseNumber: text("expense_number").notNull(),
    category: text("category").$type<ExpenseCategory>().notNull(),
    amount: numeric("amount", { precision: 16, scale: 2 }).notNull(),
    expenseDate: text("expense_date").notNull(),
    paymentMethod: text("payment_method").notNull().default("bank"),
    description: text("description").notNull(),
    status: text("status").notNull().default("approved"),
    idempotencyKey: text("idempotency_key").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_expenses_org_idemp").on(
      table.organizationId,
      table.idempotencyKey
    ),
  ]
);

export const refundRequests = manufacturingSchema.table(
  "refund_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    paymentTransactionId: uuid("payment_transaction_id")
      .notNull()
      .references(() => paymentTransactions.id, { onDelete: "restrict", onUpdate: "cascade" }),
    refundNumber: text("refund_number").notNull(),
    refundAmount: numeric("refund_amount", { precision: 16, scale: 2 }).notNull(),
    reason: text("reason").notNull(),
    status: text("status").$type<RefundStatus>().notNull().default("completed"),
    approvedBy: uuid("approved_by").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    idempotencyKey: text("idempotency_key").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_manufacturing_refunds_org_idemp").on(
      table.organizationId,
      table.idempotencyKey
    ),
  ]
);

export const bankReconciliations = manufacturingSchema.table("bank_reconciliations", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
  accountId: uuid("account_id")
    .notNull()
    .references(() => financialAccounts.id, { onDelete: "restrict", onUpdate: "cascade" }),
  statementDate: text("statement_date").notNull(),
  statementBalance: numeric("statement_balance", { precision: 16, scale: 2 }).notNull(),
  reconciledBy: uuid("reconciled_by").references(() => users.id, {
    onDelete: "set null",
    onUpdate: "cascade",
  }),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
});

export const financialAuditEvents = manufacturingSchema.table("financial_audit_events", {
  id: uuid("id").defaultRandom().primaryKey(),
  organizationId: uuid("organization_id")
    .notNull()
    .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
  eventType: text("event_type").notNull(),
  entityId: text("entity_id").notNull(),
  actorUserId: uuid("actor_user_id").references(() => users.id, {
    onDelete: "set null",
    onUpdate: "cascade",
  }),
  metadata: jsonb("metadata").$type<Record<string, unknown>>().notNull().default({}),
  createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
});
