import { z } from "zod";
import { ENQUIRY_TYPES } from "@/server/db/schema";

export const publicEnquirySchema = z.object({
  enquiryType: z.enum(ENQUIRY_TYPES),
  contactName: z.string().trim().min(2, "Contact name is required").max(120),
  businessName: z.string().trim().max(160).optional(),
  email: z.string().trim().email("Valid email address is required").max(200),
  phone: z.string().trim().max(30).optional(),
  businessType: z.string().trim().max(100).optional(),
  city: z.string().trim().max(100).optional(),
  state: z.string().trim().max(100).optional(),
  productSlug: z.string().trim().max(160).optional(),
  interestedCategory: z.string().trim().max(120).optional(),
  estimatedQuantity: z.string().trim().max(60).optional(),
  quantityUnit: z.string().trim().max(40).optional(),
  preferredContactMethod: z.enum(["email", "phone", "whatsapp"]).optional(),
  subject: z.string().trim().max(200).optional(),
  message: z.string().trim().min(10, "Please provide at least 10 characters").max(3000),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
});

export type PublicEnquiryInput = z.infer<typeof publicEnquirySchema>;

export const distributorApplicationSchema = z.object({
  applicantName: z.string().trim().min(2, "Applicant name is required").max(120),
  businessName: z.string().trim().min(2, "Business name is required").max(160),
  email: z.string().trim().email("Valid email address is required").max(200),
  phone: z.string().trim().min(7, "Phone number is required").max(30),
  city: z.string().trim().min(2, "City is required").max(100),
  district: z.string().trim().max(100).optional(),
  state: z.string().trim().min(2, "State is required").max(100),
  existingBusinessType: z.string().trim().min(2, "Existing business type is required").max(120),
  distributionExperience: z.string().trim().max(500).optional(),
  intendedServiceArea: z.string().trim().min(2, "Intended service area is required").max(200),
  interestedCategories: z.array(z.string().trim().max(80)).max(20).default([]),
  additionalInfo: z.string().trim().max(2000).optional(),
  idempotencyKey: z.string().trim().min(8).max(128).optional(),
});

export type DistributorApplicationInput = z.infer<typeof distributorApplicationSchema>;

export const PRODUCT_SORT_OPTIONS = [
  "recommended",
  "newest",
  "name_asc",
  "name_desc",
  "price_asc",
  "price_desc",
] as const;
export type ProductSortOption = (typeof PRODUCT_SORT_OPTIONS)[number];

export const productCatalogueQuerySchema = z.object({
  category: z.string().trim().max(100).optional(),
  search: z.string().trim().max(100).optional(),
  material: z.string().trim().max(100).optional(),
  sort: z.enum(PRODUCT_SORT_OPTIONS).default("recommended"),
  page: z.coerce.number().int().min(1).max(1000).default(1),
  pageSize: z.coerce.number().int().min(1).max(24).default(12),
});
