import { z } from "zod";
import {
  ACCOUNT_CATEGORIES,
  EXPENSE_CATEGORIES,
  INVOICE_TYPES,
  REFUND_STATUSES,
  SETTLEMENT_STATUSES,
} from "@/server/db/schema";

const moneyStringSchema = z
  .string()
  .trim()
  .regex(/^-?\d+(\.\d{1,2})?$/, "Must be a valid monetary amount with up to 2 decimal places");

const positiveMoneyStringSchema = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,2})?$/, "Must be a valid non-negative monetary amount");

const quantityStringSchema = z
  .string()
  .trim()
  .regex(/^\d+(\.\d{1,4})?$/, "Must be a valid quantity with up to 4 decimal places");

const dateStringSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Must be YYYY-MM-DD");

export const createFinancialAccountSchema = z.object({
  code: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(160),
  category: z.enum(ACCOUNT_CATEGORIES),
  subCategory: z.string().trim().max(80).optional(),
  normalBalance: z.enum(["debit", "credit"]),
  parentAccountId: z.string().uuid().optional().nullable(),
  currency: z.string().trim().length(3).default("INR"),
  description: z.string().trim().max(500).optional(),
  openingBalance: moneyStringSchema.default("0.00"),
});

export const createFinancialPeriodSchema = z.object({
  code: z.string().trim().min(2).max(32),
  name: z.string().trim().min(2).max(100),
  fiscalYear: z.string().trim().min(4).max(20),
  startDate: dateStringSchema,
  endDate: dateStringSchema,
});

export const closeReopenPeriodSchema = z.object({
  action: z.enum(["close", "reopen"]),
  notes: z.string().trim().max(500).optional(),
});

export const journalLinePayloadSchema = z.object({
  accountId: z.string().uuid(),
  debitAmount: positiveMoneyStringSchema.default("0.00"),
  creditAmount: positiveMoneyStringSchema.default("0.00"),
  description: z.string().trim().max(300).optional(),
  costCenter: z.string().trim().max(80).optional(),
});

export const createJournalEntrySchema = z.object({
  entryDate: dateStringSchema,
  referenceType: z.string().trim().min(2).max(60).default("manual_journal"),
  referenceId: z.string().trim().max(120).optional(),
  referenceCode: z.string().trim().max(80).optional(),
  description: z.string().trim().min(3).max(500),
  idempotencyKey: z.string().trim().max(120).optional(),
  lines: z.array(journalLinePayloadSchema).min(2),
});

export const reverseJournalEntrySchema = z.object({
  reversalDate: dateStringSchema,
  reason: z.string().trim().min(3).max(500),
});

export const createTaxConfigSchema = z.object({
  code: z.string().trim().min(2).max(40),
  name: z.string().trim().min(2).max(120),
  hsnSacCode: z.string().trim().max(20).optional(),
  taxTreatment: z.enum(["taxable", "exempt", "zero_rated"]).default("taxable"),
  gstRatePercent: positiveMoneyStringSchema,
  effectiveFrom: dateStringSchema,
  effectiveTo: dateStringSchema.optional().nullable(),
});

export const invoiceLineInputSchema = z.object({
  productId: z.string().uuid().optional().nullable(),
  description: z.string().trim().min(1).max(300),
  hsnSacCode: z.string().trim().max(20).optional(),
  quantity: quantityStringSchema,
  unitPrice: positiveMoneyStringSchema,
  discountAmount: positiveMoneyStringSchema.default("0.00"),
  gstRatePercent: positiveMoneyStringSchema.default("18.00"),
  taxTreatment: z.enum(["taxable", "exempt", "zero_rated"]).default("taxable"),
});

export const createInvoiceSchema = z.object({
  invoiceType: z.enum(INVOICE_TYPES).default("tax_invoice"),
  orderId: z.string().uuid().optional().nullable(),
  customerId: z.string().uuid().optional().nullable(),
  buyerName: z.string().trim().min(2).max(200),
  buyerGstin: z.string().trim().max(20).optional(),
  buyerStateCode: z.string().trim().min(2).max(10),
  sellerStateCode: z.string().trim().min(2).max(10),
  sellerOfRecord: z
    .enum(["packntry_own", "third_party_manufacturer"])
    .default("third_party_manufacturer"),
  issueDate: dateStringSchema,
  dueDate: dateStringSchema.optional().nullable(),
  notes: z.string().trim().max(1000).optional(),
  issueImmediately: z.boolean().default(true),
  lines: z.array(invoiceLineInputSchema).min(1),
});

export const createCreditOrDebitNoteSchema = z.object({
  noteType: z.enum(["credit_note", "debit_note"]),
  invoiceId: z.string().uuid().optional().nullable(),
  partyName: z.string().trim().min(2).max(200),
  partyGstin: z.string().trim().max(20).optional(),
  reason: z.string().trim().min(3).max(500),
  noteDate: dateStringSchema,
  taxableAmount: positiveMoneyStringSchema,
  gstRatePercent: positiveMoneyStringSchema.default("18.00"),
  sellerStateCode: z.string().trim().min(2).max(10).default("27"),
  buyerStateCode: z.string().trim().min(2).max(10).default("27"),
});

export const recordPaymentTransactionSchema = z.object({
  paymentMethod: z.enum(["razorpay", "cod", "bank_transfer", "upi", "cash"]),
  direction: z.enum(["inbound", "outbound"]).default("inbound"),
  orderId: z.string().uuid().optional().nullable(),
  invoiceId: z.string().uuid().optional().nullable(),
  gatewayOrderId: z.string().trim().max(120).optional(),
  gatewayPaymentId: z.string().trim().max(120).optional(),
  idempotencyKey: z.string().trim().min(3).max(160),
  amount: positiveMoneyStringSchema,
  gatewayFeeAmount: positiveMoneyStringSchema.default("0.00"),
  gatewayGstAmount: positiveMoneyStringSchema.default("0.00"),
  status: z.enum(["pending", "captured", "failed", "refunded"]).default("captured"),
  paidAt: z.string().optional(),
  bankAccountId: z.string().uuid().optional().nullable(),
  notes: z.string().trim().max(500).optional(),
});

export const recordGatewaySettlementSchema = z.object({
  gatewaySettlementId: z.string().trim().min(2).max(120),
  settlementDate: dateStringSchema,
  grossAmount: positiveMoneyStringSchema,
  gatewayFeeAmount: positiveMoneyStringSchema.default("0.00"),
  gatewayGstAmount: positiveMoneyStringSchema.default("0.00"),
  tdsAmount: positiveMoneyStringSchema.default("0.00"),
  utrNumber: z.string().trim().max(100).optional(),
  bankAccountId: z.string().uuid().optional().nullable(),
  reconciledTransactionIds: z.array(z.string().uuid()).optional(),
});

export const recordCodRemittanceSchema = z.object({
  shipmentId: z.string().uuid().optional().nullable(),
  orderId: z.string().uuid().optional().nullable(),
  deliveryPartnerName: z.string().trim().min(2).max(160),
  collectedAmount: positiveMoneyStringSchema,
  remittedAmount: positiveMoneyStringSchema,
  collectionDate: dateStringSchema,
  remittanceDate: dateStringSchema.optional().nullable(),
  bankAccountId: z.string().uuid().optional().nullable(),
  utrReference: z.string().trim().max(120).optional(),
  status: z.enum(["collected_pending_remittance", "remitted", "reconciled"]).default("remitted"),
});

export const createCommissionRuleSchema = z.object({
  name: z.string().trim().min(2).max(160),
  categoryId: z.string().uuid().optional().nullable(),
  commissionType: z.enum(["percentage", "fixed_per_order"]).default("percentage"),
  commissionBase: z.enum(["gross", "net_of_tax"]).default("net_of_tax"),
  ratePercent: positiveMoneyStringSchema.default("10.00"),
  fixedAmount: positiveMoneyStringSchema.default("0.00"),
  effectiveFrom: dateStringSchema,
  effectiveTo: dateStringSchema.optional().nullable(),
});

export const createSettlementSchema = z.object({
  periodStart: dateStringSchema,
  periodEnd: dateStringSchema,
  grossSalesAmount: positiveMoneyStringSchema,
  commissionAmount: positiveMoneyStringSchema.default("0.00"),
  shippingDeduction: positiveMoneyStringSchema.default("0.00"),
  refundDeduction: positiveMoneyStringSchema.default("0.00"),
  tdsDeduction: positiveMoneyStringSchema.default("0.00"),
  adjustmentAmount: moneyStringSchema.default("0.00"),
  notes: z.string().trim().max(1000).optional(),
  orderIds: z.array(z.string().uuid()).optional(),
});

export const updateSettlementStatusSchema = z.object({
  status: z.enum(SETTLEMENT_STATUSES),
  bankAccountId: z.string().uuid().optional().nullable(),
  payoutReference: z.string().trim().max(120).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const createExpenseSchema = z.object({
  category: z.enum(EXPENSE_CATEGORIES),
  vendorName: z.string().trim().min(2).max(200),
  expenseDate: dateStringSchema,
  description: z.string().trim().min(3).max(500),
  taxableAmount: positiveMoneyStringSchema,
  gstAmount: positiveMoneyStringSchema.default("0.00"),
  expenseAccountId: z.string().uuid().optional().nullable(),
  paymentAccountId: z.string().uuid().optional().nullable(),
  referenceNumber: z.string().trim().max(100).optional(),
  autoApproveAndPost: z.boolean().default(false),
});

export const createRefundRequestSchema = z.object({
  orderId: z.string().uuid().optional().nullable(),
  paymentTransactionId: z.string().uuid().optional().nullable(),
  invoiceId: z.string().uuid().optional().nullable(),
  refundType: z.enum(["full", "partial", "return_refund"]).default("partial"),
  refundMethod: z.enum(["razorpay", "bank_transfer", "cod_reversal", "wallet_credit"]),
  amount: positiveMoneyStringSchema,
  reason: z.string().trim().min(3).max(500),
  autoApproveAndProcess: z.boolean().default(false),
});

export const updateRefundStatusSchema = z.object({
  status: z.enum(REFUND_STATUSES),
  gatewayRefundId: z.string().trim().max(120).optional(),
  bankAccountId: z.string().uuid().optional().nullable(),
  notes: z.string().trim().max(500).optional(),
});

export const internalBankTransferSchema = z.object({
  fromAccountId: z.string().uuid(),
  toAccountId: z.string().uuid(),
  amount: positiveMoneyStringSchema,
  transferDate: dateStringSchema,
  referenceNumber: z.string().trim().max(120).optional(),
  description: z.string().trim().min(3).max(400),
});

export const recordPayablePaymentSchema = z.object({
  payableId: z.string().uuid(),
  paidAmount: positiveMoneyStringSchema,
  paymentAccountId: z.string().uuid(),
  paymentDate: dateStringSchema,
  referenceNumber: z.string().trim().max(120).optional(),
});

export const recordReceivableReceiptSchema = z.object({
  receivableId: z.string().uuid(),
  receivedAmount: positiveMoneyStringSchema,
  depositAccountId: z.string().uuid(),
  receiptDate: dateStringSchema,
  referenceNumber: z.string().trim().max(120).optional(),
});
