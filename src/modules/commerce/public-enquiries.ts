import "server-only";
import crypto from "node:crypto";
import { and, eq } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import { distributorApplications, publicEnquiries, publicProducts } from "@/server/db/schema";
import { ValidationError } from "@/server/errors";
import type { DistributorApplicationInput, PublicEnquiryInput } from "@/validations/public";

function generateReferenceNumber(prefix: "ENQ" | "DIST"): string {
  const datePart = new Date().toISOString().slice(0, 10).replace(/-/g, "");
  const randomPart = crypto.randomBytes(3).toString("hex").toUpperCase();
  return `${prefix}-${datePart}-${randomPart}`;
}

export async function submitPublicEnquiry(
  input: PublicEnquiryInput
): Promise<{ referenceNumber: string; deduplicated: boolean }> {
  const db = getDb();

  if (input.idempotencyKey) {
    const [existing] = await db
      .select({ referenceNumber: publicEnquiries.referenceNumber })
      .from(publicEnquiries)
      .where(eq(publicEnquiries.idempotencyKey, input.idempotencyKey))
      .limit(1);

    if (existing) {
      return { referenceNumber: existing.referenceNumber, deduplicated: true };
    }
  }

  let productPublicationId: string | null = null;
  if (input.productSlug) {
    const [product] = await db
      .select({ id: publicProducts.id })
      .from(publicProducts)
      .where(
        and(eq(publicProducts.slug, input.productSlug), eq(publicProducts.status, "published"))
      )
      .limit(1);

    if (!product) {
      throw new ValidationError("Referenced product is unavailable or not published.");
    }
    productPublicationId = product.id;
  }

  const referenceNumber = generateReferenceNumber("ENQ");
  await db.insert(publicEnquiries).values({
    referenceNumber,
    enquiryType: input.enquiryType,
    contactName: input.contactName,
    businessName: input.businessName ?? null,
    email: input.email.toLowerCase(),
    phone: input.phone ?? null,
    businessType: input.businessType ?? null,
    city: input.city ?? null,
    state: input.state ?? null,
    productPublicationId,
    interestedCategory: input.interestedCategory ?? null,
    estimatedQuantity: input.estimatedQuantity ?? null,
    quantityUnit: input.quantityUnit ?? null,
    preferredContactMethod: input.preferredContactMethod ?? null,
    subject: input.subject ?? null,
    message: input.message,
    idempotencyKey: input.idempotencyKey ?? null,
    status: "new",
  });

  return { referenceNumber, deduplicated: false };
}

export async function submitDistributorApplication(
  input: DistributorApplicationInput
): Promise<{ referenceNumber: string; deduplicated: boolean }> {
  const db = getDb();

  if (input.idempotencyKey) {
    const [existing] = await db
      .select({ referenceNumber: distributorApplications.referenceNumber })
      .from(distributorApplications)
      .where(eq(distributorApplications.idempotencyKey, input.idempotencyKey))
      .limit(1);

    if (existing) {
      return { referenceNumber: existing.referenceNumber, deduplicated: true };
    }
  }

  const referenceNumber = generateReferenceNumber("DIST");
  await db.insert(distributorApplications).values({
    referenceNumber,
    applicantName: input.applicantName,
    businessName: input.businessName,
    email: input.email.toLowerCase(),
    phone: input.phone,
    city: input.city,
    district: input.district ?? null,
    state: input.state,
    existingBusinessType: input.existingBusinessType,
    distributionExperience: input.distributionExperience ?? null,
    intendedServiceArea: input.intendedServiceArea,
    interestedCategories: input.interestedCategories,
    additionalInfo: input.additionalInfo ?? null,
    idempotencyKey: input.idempotencyKey ?? null,
    status: "pending_review",
  });

  return { referenceNumber, deduplicated: false };
}
