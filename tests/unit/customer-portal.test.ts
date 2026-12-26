import { describe, expect, it } from "vitest";
import {
  bulkOrderEnquirySchema,
  createReturnRequestSchema,
  createSupportTicketSchema,
  gstinSchema,
  indianPhoneSchema,
  indianPincodeSchema,
  savedAddressSchema,
  updateProfileSchema,
} from "@/validations/customer";

describe("customer portal validations", () => {
  it("accepts valid Indian phone numbers and rejects invalid ones", () => {
    expect(indianPhoneSchema.safeParse("9876543210").success).toBe(true);
    expect(indianPhoneSchema.safeParse("+919876543210").success).toBe(true);
    expect(indianPhoneSchema.safeParse("12345").success).toBe(false);
    expect(indianPhoneSchema.safeParse("5876543210").success).toBe(false);
  });

  it("accepts valid 6-digit Indian PIN codes and rejects invalid ones", () => {
    expect(indianPincodeSchema.safeParse("302001").success).toBe(true);
    expect(indianPincodeSchema.safeParse("012345").success).toBe(false);
    expect(indianPincodeSchema.safeParse("3020").success).toBe(false);
  });

  it("validates optional GSTIN properly", () => {
    expect(gstinSchema.safeParse("").success).toBe(true);
    expect(gstinSchema.safeParse("27AAPFU0939F1ZV").success).toBe(true);
    expect(gstinSchema.safeParse("INVALID").success).toBe(false);
  });

  it("validates customer profile updates", () => {
    expect(
      updateProfileSchema.safeParse({
        fullName: "Aarav Sharma",
        phone: "9876543210",
        businessName: "Sharma Foods",
        gstin: "",
        emailNotifications: true,
      }).success
    ).toBe(true);
    expect(updateProfileSchema.safeParse({ fullName: "A" }).success).toBe(false);
  });

  it("validates saved addresses with Indian delivery fields", () => {
    expect(
      savedAddressSchema.safeParse({
        label: "Warehouse",
        recipientName: "Aarav Sharma",
        phone: "9876543210",
        addressLine1: "Plot 12, Industrial Area Phase 2",
        city: "Jaipur",
        state: "Rajasthan",
        pincode: "302001",
        isDefault: true,
      }).success
    ).toBe(true);
  });

  it("validates support tickets, return requests, and bulk quotes", () => {
    expect(
      createSupportTicketSchema.safeParse({
        category: "order",
        priority: "normal",
        subject: "Delay in dispatch",
        description: "My order ORD-123 has not been dispatched yet.",
      }).success
    ).toBe(true);

    expect(
      createReturnRequestSchema.safeParse({
        orderId: "00000000-0000-4000-8000-000000000001",
        reason: "damaged_in_transit",
        details: "Two cartons arrived damaged.",
      }).success
    ).toBe(true);

    expect(
      bulkOrderEnquirySchema.safeParse({
        estimatedQuantity: "50",
        quantityUnit: "cartons",
        city: "Jaipur",
        state: "Rajasthan",
        phone: "9876543210",
        message: "Need delivery within 10 business days.",
      }).success
    ).toBe(true);
  });
});
