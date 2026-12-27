import { z } from "zod";

export const indianPhoneSchema = z
  .string()
  .trim()
  .regex(/^[6-9]\d{9}$|^\+91[6-9]\d{9}$/, "Enter a valid 10-digit Indian mobile number.");

export const indianPincodeSchema = z
  .string()
  .trim()
  .regex(/^[1-9]\d{5}$/, "Enter a valid 6-digit Indian PIN code.");

export const gstinSchema = z
  .string()
  .trim()
  .toUpperCase()
  .regex(
    /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/,
    "Enter a valid 15-character GSTIN."
  )
  .or(z.literal(""));

export const updateProfileSchema = z.object({
  fullName: z.string().trim().min(2, "Full name must be at least 2 characters.").max(120),
  phone: indianPhoneSchema.or(z.literal("")).optional(),
  businessName: z.string().trim().max(160).optional(),
  gstin: gstinSchema.optional(),
  emailNotifications: z.boolean().optional(),
});

export const savedAddressSchema = z.object({
  label: z.string().trim().min(1).max(40).default("Home"),
  recipientName: z.string().trim().min(2, "Recipient name is required.").max(120),
  phone: indianPhoneSchema,
  addressLine1: z.string().trim().min(5, "Address line 1 is required.").max(200),
  addressLine2: z.string().trim().max(200).optional().nullable(),
  landmark: z.string().trim().max(120).optional().nullable(),
  city: z.string().trim().min(2, "City is required.").max(100),
  district: z.string().trim().max(100).optional().nullable(),
  state: z.string().trim().min(2, "State is required.").max(100),
  pincode: indianPincodeSchema,
  isDefault: z.boolean().optional().default(false),
});

export const wishlistToggleSchema = z.object({
  productId: z.string().uuid(),
  action: z.enum(["toggle", "add", "remove"]).optional().default("toggle"),
});

export const createSupportTicketSchema = z.object({
  orderId: z.string().uuid().optional().nullable(),
  category: z
    .enum(["order", "payment", "delivery", "return", "bulk_quote", "account", "other"])
    .default("order"),
  priority: z.enum(["low", "normal", "high"]).default("normal"),
  subject: z.string().trim().min(4, "Subject must be at least 4 characters.").max(160),
  description: z.string().trim().min(10, "Please describe your issue in detail.").max(3000),
});

export const ticketReplySchema = z.object({
  ticketId: z.string().uuid(),
  body: z.string().trim().min(2, "Message cannot be empty.").max(2000),
});

export const createReturnRequestSchema = z.object({
  orderId: z.string().uuid(),
  reason: z.enum([
    "damaged_in_transit",
    "wrong_item_delivered",
    "quantity_mismatch",
    "quality_issue",
    "other",
  ]),
  details: z.string().trim().max(1000).optional(),
});

export const markNotificationSchema = z.object({
  notificationId: z.string().uuid().optional(),
  markAll: z.boolean().optional(),
});

export const bulkOrderEnquirySchema = z.object({
  productPublicationId: z.string().uuid().optional().nullable(),
  productName: z.string().trim().min(2).max(200).optional(),
  estimatedQuantity: z.string().trim().min(1, "Required quantity is mandatory.").max(60),
  quantityUnit: z.string().trim().max(40).default("cartons"),
  city: z.string().trim().min(2, "Delivery city is required.").max(100),
  state: z.string().trim().min(2, "Delivery state is required.").max(100),
  phone: indianPhoneSchema,
  businessName: z.string().trim().max(160).optional(),
  message: z.string().trim().min(10, "Provide delivery timeline or requirements.").max(2000),
});

export const DASHBOARD_PERIODS = ["7d", "30d", "90d", "year", "all", "custom"] as const;
export type DashboardPeriod = (typeof DASHBOARD_PERIODS)[number];

export const dashboardQuerySchema = z.object({
  period: z.enum(DASHBOARD_PERIODS).default("30d"),
  from: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format.")
    .optional(),
  to: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format.")
    .optional(),
});

export const reorderVerifySchema = z.object({
  productId: z.string().uuid(),
  historicalUnitPriceInr: z.number().nonnegative().optional(),
  quantity: z.number().int().min(1).max(1000).default(1),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
export type SavedAddressInput = z.infer<typeof savedAddressSchema>;
export type CreateSupportTicketInput = z.infer<typeof createSupportTicketSchema>;
export type CreateReturnRequestInput = z.infer<typeof createReturnRequestSchema>;
export type BulkOrderEnquiryInput = z.infer<typeof bulkOrderEnquirySchema>;
export type DashboardQueryInput = z.infer<typeof dashboardQuerySchema>;
export type ReorderVerifyInput = z.infer<typeof reorderVerifySchema>;
