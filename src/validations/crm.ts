import { z } from "zod";
import {
  ADDRESS_TYPES,
  CRM_PRIORITIES,
  CUSTOMER_STATUSES,
  CUSTOMER_TYPES,
  FOLLOWUP_STATUSES,
  FOLLOWUP_TYPES,
  GST_STATUSES,
  LEAD_SOURCES,
  LEAD_STAGES,
  PAYMENT_TERMS,
  PRICING_MODES,
} from "@/server/db/schema";

export const createCustomerSchema = z.object({
  name: z.string().trim().min(2, "Customer name is required").max(160),
  customerCode: z.string().trim().max(40).optional(),
  businessName: z.string().trim().max(180).optional(),
  legalBusinessName: z.string().trim().max(180).optional(),
  customerType: z.enum(CUSTOMER_TYPES).default("retail_shopkeeper"),
  segment: z.enum(["b2b", "b2c"]).default("b2b"),
  status: z.enum(CUSTOMER_STATUSES).default("active"),
  source: z.enum(LEAD_SOURCES).default("manual"),
  primaryContactName: z.string().trim().max(120).optional(),
  mobile: z.string().trim().max(20).optional(),
  alternateMobile: z.string().trim().max(20).optional(),
  email: z.string().trim().email("Valid email required").max(200).optional().or(z.literal("")),
  whatsapp: z.string().trim().max(20).optional(),
  preferredContactMethod: z.enum(["phone", "whatsapp", "email"]).default("phone"),
  gstStatus: z.enum(GST_STATUSES).default("unregistered"),
  gstin: z.string().trim().max(15).optional(),
  website: z.string().trim().max(200).optional(),
  paymentTerms: z.enum(PAYMENT_TERMS).default("advance"),
  customPaymentDays: z.coerce.number().int().min(1).max(365).optional(),
  pricingCategory: z.string().trim().max(60).default("standard"),
  assignedEmployeeId: z.string().uuid().optional().or(z.literal("")),
  tags: z.array(z.string().trim().max(40)).max(20).default([]),
  notes: z.string().trim().max(2000).optional(),
  // Optional initial billing address
  addressLine1: z.string().trim().max(200).optional(),
  city: z.string().trim().max(100).optional(),
  district: z.string().trim().max(100).optional(),
  state: z.string().trim().max(100).optional(),
  pinCode: z.string().trim().max(10).optional(),
});

export const updateCustomerSchema = createCustomerSchema.partial().extend({
  id: z.string().uuid(),
});

export const customerContactSchema = z.object({
  customerId: z.string().uuid(),
  name: z.string().trim().min(2).max(120),
  designation: z.string().trim().max(100).optional(),
  department: z.string().trim().max(100).optional(),
  roleLabel: z.string().trim().max(80).optional(),
  mobile: z.string().trim().max(20).optional(),
  email: z.string().trim().email().max(200).optional().or(z.literal("")),
  preferredContactMethod: z.enum(["phone", "whatsapp", "email"]).default("phone"),
  isPrimary: z.boolean().default(false),
});

export const customerAddressSchema = z.object({
  customerId: z.string().uuid(),
  addressType: z.enum(ADDRESS_TYPES).default("billing"),
  label: z.string().trim().max(80).optional(),
  contactPerson: z.string().trim().max(120).optional(),
  line1: z.string().trim().min(3, "Address line 1 is required").max(200),
  line2: z.string().trim().max(200).optional(),
  city: z.string().trim().min(2).max(100),
  district: z.string().trim().max(100).optional(),
  state: z.string().trim().min(2).max(100),
  pinCode: z
    .string()
    .trim()
    .regex(/^[1-9][0-9]{5}$/, "Valid 6-digit Indian PIN code required"),
  country: z.string().trim().max(80).default("India"),
  isDefaultBilling: z.boolean().default(false),
  isDefaultShipping: z.boolean().default(false),
});

export const createLeadSchema = z.object({
  contactName: z.string().trim().min(2).max(120),
  businessName: z.string().trim().max(180).optional(),
  customerType: z.enum(CUSTOMER_TYPES).default("wholesale_buyer"),
  mobile: z.string().trim().max(20).optional(),
  email: z.string().trim().email().max(200).optional().or(z.literal("")),
  source: z.enum(LEAD_SOURCES).default("manual"),
  priority: z.enum(CRM_PRIORITIES).default("medium"),
  productId: z.string().uuid().optional().or(z.literal("")),
  variantId: z.string().uuid().optional().or(z.literal("")),
  productInterestSummary: z.string().trim().max(300).optional(),
  requestedQuantity: z.string().trim().max(20).optional(),
  requestedUnitCode: z.string().trim().max(20).optional(),
  estimatedValueInr: z.string().trim().max(20).optional(),
  assignedEmployeeId: z.string().uuid().optional().or(z.literal("")),
  nextFollowUpAt: z.string().trim().optional(),
  notes: z.string().trim().max(2000).optional(),
});

export const updateLeadStageSchema = z.object({
  leadId: z.string().uuid(),
  toStage: z.enum(LEAD_STAGES),
  expectedVersion: z.coerce.number().int().min(1),
  reason: z.string().trim().max(500).optional(),
});

export const convertEnquiryToLeadSchema = z.object({
  enquiryId: z.string().uuid(),
  assignedEmployeeId: z.string().uuid().optional().or(z.literal("")),
  priority: z.enum(CRM_PRIORITIES).default("medium"),
  notes: z.string().trim().max(1000).optional(),
});

export const convertLeadToCustomerSchema = z.object({
  leadId: z.string().uuid(),
  existingCustomerId: z.string().uuid().optional().or(z.literal("")),
  customerType: z.enum(CUSTOMER_TYPES).optional(),
});

export const createFollowUpSchema = z.object({
  customerId: z.string().uuid().optional().or(z.literal("")),
  leadId: z.string().uuid().optional().or(z.literal("")),
  title: z.string().trim().min(3).max(180),
  followUpType: z.enum(FOLLOWUP_TYPES).default("phone_call"),
  assignedEmployeeId: z.string().uuid().optional().or(z.literal("")),
  scheduledAt: z.string().trim().min(4),
  priority: z.enum(CRM_PRIORITIES).default("medium"),
  description: z.string().trim().max(1000).optional(),
});

export const updateFollowUpStatusSchema = z.object({
  followUpId: z.string().uuid(),
  status: z.enum(FOLLOWUP_STATUSES),
  completionNotes: z.string().trim().max(1000).optional(),
  rescheduledAt: z.string().trim().optional(),
});

export const createCommunicationSchema = z.object({
  customerId: z.string().uuid().optional().or(z.literal("")),
  leadId: z.string().uuid().optional().or(z.literal("")),
  channel: z.enum(["phone_call", "whatsapp", "email", "meeting", "note"]).default("phone_call"),
  direction: z.enum(["outbound", "inbound", "internal"]).default("outbound"),
  summary: z.string().trim().min(3).max(2000),
});

export const createCustomerPricingSchema = z.object({
  customerId: z.string().uuid(),
  productId: z.string().uuid(),
  variantId: z.string().uuid().optional().or(z.literal("")),
  pricingMode: z.enum(PRICING_MODES).default("fixed_price"),
  unitPriceInr: z.string().trim().max(20).optional(),
  discountValue: z.string().trim().max(20).optional(),
  unitCode: z.string().trim().min(1).max(20).default("PCS"),
  minQuantity: z.string().trim().default("1"),
  effectiveFrom: z.string().trim().min(4),
  effectiveTo: z.string().trim().optional(),
  reason: z.string().trim().max(300).optional(),
  notes: z.string().trim().max(500).optional(),
});

export const creditRequestSchema = z.object({
  customerId: z.string().uuid(),
  requestedLimitInr: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, "Valid non-negative amount required"),
  paymentTerms: z.enum(PAYMENT_TERMS).default("net_15"),
  reason: z.string().trim().min(5, "Reason is required").max(500),
});

export const decideCreditRequestSchema = z.object({
  requestId: z.string().uuid(),
  decision: z.enum(["approved", "rejected"]),
  reviewNote: z.string().trim().max(500).optional(),
});

export const importCustomersBatchSchema = z.object({
  rows: z
    .array(
      z.object({
        name: z.string().trim().min(2).max(160),
        businessName: z.string().trim().max(180).optional(),
        customerType: z.enum(CUSTOMER_TYPES).default("retail_shopkeeper"),
        mobile: z.string().trim().max(20).optional(),
        email: z.string().trim().email().max(200).optional().or(z.literal("")),
        gstin: z.string().trim().max(15).optional(),
        city: z.string().trim().max(100).optional(),
        state: z.string().trim().max(100).optional(),
      })
    )
    .min(1)
    .max(200),
});
