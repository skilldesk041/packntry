import { z } from "zod";
import {
  DISCREPANCY_STATUSES,
  DISCREPANCY_TYPES,
  PURCHASE_ORDER_STATUSES,
  PURCHASE_RETURN_STATUSES,
  QUOTATION_STATUSES,
  REQUISITION_PRIORITIES,
  REQUISITION_STATUSES,
  RFQ_STATUSES,
  SUPPLIER_ADDRESS_TYPES,
  SUPPLIER_CATEGORIES,
  SUPPLIER_GST_TYPES,
  SUPPLIER_PAYMENT_TERMS,
  SUPPLIER_STATUSES,
} from "@/server/db/schema";

const decimalStringSchema = z
  .union([z.string(), z.number()])
  .transform((v) => String(v).trim())
  .refine((v) => /^\d+(?:\.\d{1,6})?$/.test(v), "Must be a valid non-negative decimal.");

const positiveDecimalSchema = z
  .union([z.string(), z.number()])
  .transform((v) => String(v).trim())
  .refine(
    (v) => /^\d+(?:\.\d{1,6})?$/.test(v) && Number(v) > 0,
    "Must be a valid positive number."
  );

const isoDateSchema = z
  .string()
  .trim()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must use YYYY-MM-DD format.");

export const createSupplierSchema = z.object({
  legalName: z.string().trim().min(2).max(200),
  tradeName: z.string().trim().max(200).optional().nullable(),
  supplierCategory: z.enum(SUPPLIER_CATEGORIES),
  gstType: z.enum(SUPPLIER_GST_TYPES).default("registered_regular"),
  gstin: z.string().trim().max(15).optional().nullable(),
  pan: z.string().trim().max(10).optional().nullable(),
  msmeNumber: z.string().trim().max(30).optional().nullable(),
  paymentTerm: z.enum(SUPPLIER_PAYMENT_TERMS).default("net_30"),
  currency: z.string().trim().min(3).max(6).default("INR"),
  creditLimit: decimalStringSchema.optional().nullable(),
  defaultLeadTimeDays: z.coerce.number().int().min(0).max(365).default(7),
  primaryEmail: z.string().trim().email().optional().nullable().or(z.literal("")),
  primaryPhone: z.string().trim().max(20).optional().nullable(),
  websiteUrl: z.string().trim().max(255).optional().nullable(),
  bankAccountName: z.string().trim().max(160).optional().nullable(),
  bankName: z.string().trim().max(160).optional().nullable(),
  bankAccountLast4: z.string().trim().max(4).optional().nullable(),
  bankIfsc: z.string().trim().max(11).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
  primaryContact: z
    .object({
      fullName: z.string().trim().min(2).max(160),
      designation: z.string().trim().max(120).optional().nullable(),
      email: z.string().trim().email().optional().nullable().or(z.literal("")),
      phone: z.string().trim().max(20).optional().nullable(),
    })
    .optional(),
  registeredAddress: z
    .object({
      addressType: z.enum(SUPPLIER_ADDRESS_TYPES).default("registered"),
      label: z.string().trim().max(120).optional().nullable(),
      line1: z.string().trim().min(2).max(240),
      line2: z.string().trim().max(240).optional().nullable(),
      city: z.string().trim().min(2).max(120),
      state: z.string().trim().min(2).max(120),
      postalCode: z.string().trim().min(4).max(12),
      country: z.string().trim().min(2).max(80).default("India"),
    })
    .optional(),
});

export const updateSupplierSchema = z.object({
  supplierId: z.string().uuid(),
  legalName: z.string().trim().min(2).max(200).optional(),
  tradeName: z.string().trim().max(200).optional().nullable(),
  supplierCategory: z.enum(SUPPLIER_CATEGORIES).optional(),
  status: z.enum(SUPPLIER_STATUSES).optional(),
  gstType: z.enum(SUPPLIER_GST_TYPES).optional(),
  gstin: z.string().trim().max(15).optional().nullable(),
  pan: z.string().trim().max(10).optional().nullable(),
  msmeNumber: z.string().trim().max(30).optional().nullable(),
  paymentTerm: z.enum(SUPPLIER_PAYMENT_TERMS).optional(),
  creditLimit: decimalStringSchema.optional().nullable(),
  defaultLeadTimeDays: z.coerce.number().int().min(0).max(365).optional(),
  primaryEmail: z.string().trim().email().optional().nullable().or(z.literal("")),
  primaryPhone: z.string().trim().max(20).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
});

export const supplierMaterialLinkSchema = z.object({
  supplierId: z.string().uuid(),
  productId: z.string().uuid(),
  variantId: z.string().uuid().optional().nullable(),
  supplierSku: z.string().trim().max(80).optional().nullable(),
  supplierProductName: z.string().trim().max(200).optional().nullable(),
  purchaseUnitId: z.string().uuid(),
  conversionToBase: positiveDecimalSchema.default("1"),
  minOrderQuantity: positiveDecimalSchema.default("1"),
  leadTimeDays: z.coerce.number().int().min(0).max(365).default(7),
  lastQuotedPrice: decimalStringSchema.optional().nullable(),
  isPreferred: z.boolean().default(false),
  notes: z.string().trim().max(1000).optional().nullable(),
});

export const createRequisitionSchema = z.object({
  departmentId: z.string().uuid().optional().nullable(),
  priority: z.enum(REQUISITION_PRIORITIES).default("normal"),
  requiredByDate: isoDateSchema,
  purpose: z.string().trim().min(3).max(500),
  notes: z.string().trim().max(2000).optional().nullable(),
  submitImmediately: z.boolean().default(false),
  lines: z
    .array(
      z.object({
        productId: z.string().uuid(),
        variantId: z.string().uuid().optional().nullable(),
        unitId: z.string().uuid(),
        requestedQuantity: positiveDecimalSchema,
        estimatedUnitCost: decimalStringSchema.optional().nullable(),
        preferredSupplierId: z.string().uuid().optional().nullable(),
        specificationNotes: z.string().trim().max(500).optional().nullable(),
      })
    )
    .min(1),
});

export const updateRequisitionStatusSchema = z.object({
  requisitionId: z.string().uuid(),
  status: z.enum(REQUISITION_STATUSES),
  rejectionReason: z.string().trim().max(500).optional().nullable(),
});

export const createRfqSchema = z.object({
  title: z.string().trim().min(3).max(200),
  requisitionId: z.string().uuid().optional().nullable(),
  issueDate: isoDateSchema,
  responseDeadline: isoDateSchema,
  termsAndConditions: z.string().trim().max(2000).optional().nullable(),
  supplierIds: z.array(z.string().uuid()).min(1),
  status: z.enum(RFQ_STATUSES).default("sent"),
});

export const createQuotationSchema = z.object({
  rfqId: z.string().uuid().optional().nullable(),
  supplierId: z.string().uuid(),
  quotationReference: z.string().trim().min(1).max(120),
  quotationDate: isoDateSchema,
  validUntil: isoDateSchema,
  paymentTerm: z.enum(SUPPLIER_PAYMENT_TERMS).default("net_30"),
  freightCharges: decimalStringSchema.default("0"),
  deliveryLeadTimeDays: z.coerce.number().int().min(0).max(365).default(7),
  notes: z.string().trim().max(2000).optional().nullable(),
  lines: z
    .array(
      z.object({
        productId: z.string().uuid(),
        variantId: z.string().uuid().optional().nullable(),
        unitId: z.string().uuid(),
        conversionToBase: positiveDecimalSchema.default("1"),
        quantity: positiveDecimalSchema,
        unitPrice: decimalStringSchema,
        discountPercent: decimalStringSchema.default("0"),
        taxId: z.string().uuid().optional().nullable(),
        taxRatePercent: decimalStringSchema.default("0"),
        remarks: z.string().trim().max(500).optional().nullable(),
      })
    )
    .min(1),
});

export const selectQuotationSchema = z.object({
  quotationId: z.string().uuid(),
  status: z.enum(QUOTATION_STATUSES).default("selected"),
  selectionJustification: z.string().trim().min(3).max(1000),
});

export const createPurchaseOrderSchema = z.object({
  supplierId: z.string().uuid(),
  requisitionId: z.string().uuid().optional().nullable(),
  quotationId: z.string().uuid().optional().nullable(),
  orderDate: isoDateSchema,
  expectedDeliveryDate: isoDateSchema,
  paymentTerm: z.enum(SUPPLIER_PAYMENT_TERMS).default("net_30"),
  deliveryAddress: z.string().trim().max(500).optional().nullable(),
  freightCharges: decimalStringSchema.default("0"),
  otherCharges: decimalStringSchema.default("0"),
  termsAndConditions: z.string().trim().max(2000).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
  submitForApproval: z.boolean().default(false),
  lines: z
    .array(
      z.object({
        requisitionLineId: z.string().uuid().optional().nullable(),
        productId: z.string().uuid(),
        variantId: z.string().uuid().optional().nullable(),
        unitId: z.string().uuid(),
        conversionToBase: positiveDecimalSchema.default("1"),
        orderedQuantity: positiveDecimalSchema,
        unitPrice: decimalStringSchema,
        discountPercent: decimalStringSchema.default("0"),
        taxId: z.string().uuid().optional().nullable(),
        taxRatePercent: decimalStringSchema.default("0"),
        remarks: z.string().trim().max(500).optional().nullable(),
      })
    )
    .min(1),
});

export const updatePoStatusSchema = z.object({
  purchaseOrderId: z.string().uuid(),
  status: z.enum(PURCHASE_ORDER_STATUSES),
  reason: z.string().trim().max(500).optional().nullable(),
});

export const createGrnSchema = z.object({
  purchaseOrderId: z.string().uuid(),
  receiptDate: isoDateSchema,
  supplierChallanNumber: z.string().trim().max(120).optional().nullable(),
  vehicleNumber: z.string().trim().max(40).optional().nullable(),
  transporterName: z.string().trim().max(120).optional().nullable(),
  notes: z.string().trim().max(2000).optional().nullable(),
  lines: z
    .array(
      z.object({
        purchaseOrderLineId: z.string().uuid(),
        receivedQuantity: positiveDecimalSchema,
        acceptedQuantity: decimalStringSchema,
        rejectedQuantity: decimalStringSchema.default("0"),
        batchNumber: z.string().trim().max(80).optional().nullable(),
        rejectionReason: z.string().trim().max(500).optional().nullable(),
      })
    )
    .min(1),
});

export const createPurchaseReturnSchema = z.object({
  goodsReceiptId: z.string().uuid(),
  returnDate: isoDateSchema,
  reason: z.string().trim().min(3).max(500),
  status: z.enum(PURCHASE_RETURN_STATUSES).default("approved"),
  lines: z
    .array(
      z.object({
        goodsReceiptLineId: z.string().uuid(),
        returnQuantity: positiveDecimalSchema,
        reason: z.string().trim().max(500).optional().nullable(),
      })
    )
    .min(1),
});

export const createSupplierInvoiceSchema = z.object({
  purchaseOrderId: z.string().uuid(),
  supplierInvoiceNumber: z.string().trim().min(1).max(120),
  invoiceDate: isoDateSchema,
  dueDate: isoDateSchema,
  otherCharges: decimalStringSchema.default("0"),
  goodsReceiptIds: z.array(z.string().uuid()).optional().default([]),
  lines: z
    .array(
      z.object({
        purchaseOrderLineId: z.string().uuid(),
        billedQuantity: positiveDecimalSchema,
        billedUnitPrice: decimalStringSchema,
        taxAmount: decimalStringSchema.default("0"),
      })
    )
    .min(1),
});

export const resolveDiscrepancySchema = z.object({
  discrepancyId: z.string().uuid(),
  status: z.enum(DISCREPANCY_STATUSES),
  resolutionNotes: z.string().trim().min(3).max(1000),
});

export const createDiscrepancySchema = z.object({
  supplierId: z.string().uuid(),
  purchaseOrderId: z.string().uuid().optional().nullable(),
  goodsReceiptId: z.string().uuid().optional().nullable(),
  supplierInvoiceId: z.string().uuid().optional().nullable(),
  discrepancyType: z.enum(DISCREPANCY_TYPES),
  description: z.string().trim().min(3).max(1000),
  varianceAmount: decimalStringSchema.optional().nullable(),
});
