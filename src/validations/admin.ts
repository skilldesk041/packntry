import { z } from "zod";
import { PUBLICATION_STATUSES } from "@/server/db/schema";

export const userStatusMutationSchema = z.object({
  userId: z.string().uuid(),
  status: z.enum(["active", "suspended"]),
  reason: z.string().trim().max(300).optional(),
});

export const organizationStatusMutationSchema = z.object({
  organizationId: z.string().uuid(),
  status: z.enum(["active", "suspended", "archived"]),
});

export const cmsPageMutationSchema = z.object({
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/, "Slug must use lowercase letters, numbers, and hyphens"),
  title: z.string().trim().min(2).max(160),
  summary: z.string().trim().max(500).optional(),
  sections: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(60),
        heading: z.string().trim().min(1).max(160),
        body: z.string().trim().min(1).max(4000),
      })
    )
    .max(20)
    .default([]),
  seoTitle: z.string().trim().max(160).optional(),
  seoDescription: z.string().trim().max(320).optional(),
  status: z.enum(PUBLICATION_STATUSES),
});

export const categoryMutationSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).optional(),
  displayOrder: z.coerce.number().int().min(0).max(10000).default(0),
  status: z.enum(PUBLICATION_STATUSES),
});

export const productPublicationMutationSchema = z.object({
  id: z.string().uuid().optional(),
  categoryId: z.string().uuid(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(160),
  shortDescription: z.string().trim().min(5).max(300),
  description: z.string().trim().min(10).max(5000),
  materialInfo: z.string().trim().max(500).optional(),
  packagingInfo: z.string().trim().max(500).optional(),
  publicPriceInr: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, "Must be a valid INR decimal amount")
    .optional()
    .or(z.literal("")),
  displayOrder: z.coerce.number().int().min(0).max(10000).default(0),
  status: z.enum(PUBLICATION_STATUSES),
});

export const ENQUIRY_WORKFLOW_STATUSES = ["new", "in_review", "responded", "closed"] as const;

export const ALLOWED_ENQUIRY_TRANSITIONS: Record<string, readonly string[]> = {
  new: ["in_review", "responded", "closed"],
  in_review: ["responded", "closed"],
  responded: ["closed", "in_review"],
  closed: [],
};

export function isValidEnquiryTransition(fromStatus: string, toStatus: string): boolean {
  if (fromStatus === toStatus) return false;
  return ALLOWED_ENQUIRY_TRANSITIONS[fromStatus]?.includes(toStatus) ?? false;
}

export const enquiryStatusUpdateSchema = z.object({
  enquiryId: z.string().uuid(),
  toStatus: z.enum(ENQUIRY_WORKFLOW_STATUSES),
});

export const enquiryNoteSchema = z.object({
  enquiryId: z.string().uuid(),
  note: z.string().trim().min(2).max(2000),
});

export const DISTRIBUTOR_WORKFLOW_STATUSES = [
  "pending_review",
  "under_review",
  "approved",
  "rejected",
] as const;

export const ALLOWED_DISTRIBUTOR_TRANSITIONS: Record<string, readonly string[]> = {
  pending_review: ["under_review", "approved", "rejected"],
  under_review: ["approved", "rejected"],
  approved: [],
  rejected: [],
};

export function isValidDistributorTransition(fromStatus: string, toStatus: string): boolean {
  if (fromStatus === toStatus) return false;
  return ALLOWED_DISTRIBUTOR_TRANSITIONS[fromStatus]?.includes(toStatus) ?? false;
}

export const distributorReviewSchema = z.object({
  applicationId: z.string().uuid(),
  toStatus: z.enum(DISTRIBUTOR_WORKFLOW_STATUSES),
  notes: z.string().trim().max(2000).optional(),
});

export const softwareProductMutationSchema = z.object({
  id: z.string().uuid().optional(),
  slug: z
    .string()
    .trim()
    .min(2)
    .max(80)
    .regex(/^[a-z0-9-]+$/),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(10).max(3000),
  supportEmail: z.string().trim().email().optional().or(z.literal("")),
  availabilityStatus: z.enum(["planned", "beta", "available", "unavailable"]).default("planned"),
  publicationStatus: z.enum(PUBLICATION_STATUSES),
});

export const saasPlanMutationSchema = z.object({
  id: z.string().uuid().optional(),
  productId: z.string().uuid(),
  code: z
    .string()
    .trim()
    .min(2)
    .max(60)
    .regex(/^[a-z0-9_-]+$/),
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().max(500).optional(),
  billingInterval: z.enum(["monthly", "yearly", "one_time"]),
  priceInr: z
    .string()
    .trim()
    .regex(/^\d+(\.\d{1,2})?$/, "Must be a valid INR decimal amount")
    .optional()
    .or(z.literal("")),
  trialDays: z.coerce.number().int().min(0).max(365).default(0),
  status: z.enum(PUBLICATION_STATUSES),
});

export const saasCouponMutationSchema = z
  .object({
    id: z.string().uuid().optional(),
    code: z
      .string()
      .trim()
      .min(3)
      .max(40)
      .regex(/^[A-Za-z0-9_-]+$/, "Coupon code may only contain letters, numbers, _ and -"),
    productId: z.string().uuid().optional().or(z.literal("")),
    discountType: z.enum(["percentage", "fixed_inr"]),
    discountValue: z
      .string()
      .trim()
      .regex(/^\d+(\.\d{1,2})?$/, "Discount value must be positive decimal"),
    maxUses: z.coerce.number().int().min(1).max(1000000).optional(),
    status: z.enum(["active", "inactive", "expired"]),
  })
  .refine(
    (data) => {
      if (data.discountType === "percentage") {
        return Number(data.discountValue) > 0 && Number(data.discountValue) <= 100;
      }
      return Number(data.discountValue) > 0;
    },
    { message: "Percentage discount must be between 0.01 and 100" }
  );

export const integrationConfigMutationSchema = z.object({
  integrationKey: z.enum(["email", "payments", "whatsapp", "media_storage", "monitoring"]),
  displayName: z.string().trim().min(2).max(100),
  category: z.string().trim().min(2).max(60),
  status: z.enum([
    "not_configured",
    "configured",
    "verification_pending",
    "verified",
    "error",
    "disabled",
  ]),
});

export const platformSettingsMutationSchema = z.object({
  email: z.string().trim().email().optional().or(z.literal("")),
  phone: z.string().trim().max(30).optional(),
  address: z.string().trim().max(300).optional(),
  status: z.enum(PUBLICATION_STATUSES).default("draft"),
});

export const meraVyaparPromoMutationSchema = z.object({
  isVisible: z.boolean().default(true),
  showOnCustomerDashboard: z.boolean().default(true),
  placement: z
    .enum(["after_hero", "after_distributor", "before_footer"])
    .default("after_distributor"),
  badgeText: z.string().trim().min(2).max(80),
  headline: z.string().trim().min(4).max(160),
  description: z.string().trim().min(10).max(500),
  disclaimer: z.string().trim().min(10).max(500),
  imageUrl: z.string().trim().min(1).max(300),
  registerCtaLabel: z.string().trim().min(2).max(60),
  registerUrl: z
    .string()
    .trim()
    .url()
    .refine((u) => u.startsWith("https://"), "Destination URL must use HTTPS."),
  accessCtaLabel: z.string().trim().min(2).max(60),
  accessUrl: z
    .string()
    .trim()
    .url()
    .refine((u) => u.startsWith("https://"), "Destination URL must use HTTPS."),
  status: z.enum(PUBLICATION_STATUSES).default("published"),
});
