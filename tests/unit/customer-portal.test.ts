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
  dashboardQuerySchema,
  reorderVerifySchema,
} from "@/validations/customer";
import {
  formatCustomerTier,
  getFulfillmentStageIndex,
  getInitials,
  getOrderStatusMeta,
  getPaymentStatusMeta,
  maskPhoneNumber,
} from "@/components/customer/order-status";
import { resolveDashboardDateRange } from "@/modules/commerce/customer-dashboard-dates";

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

  it("validates dashboard period filters and reorder verification inputs", () => {
    expect(dashboardQuerySchema.safeParse({ period: "30d" }).success).toBe(true);
    expect(
      dashboardQuerySchema.safeParse({ period: "custom", from: "2026-01-01", to: "2026-01-31" })
        .success
    ).toBe(true);
    expect(dashboardQuerySchema.safeParse({ period: "invalid" }).success).toBe(false);
    expect(dashboardQuerySchema.safeParse({ period: "custom", from: "01-01-2026" }).success).toBe(
      false
    );

    expect(
      reorderVerifySchema.safeParse({
        productId: "00000000-0000-4000-8000-000000000001",
        historicalUnitPriceInr: 200,
        quantity: 2,
      }).success
    ).toBe(true);
    expect(
      reorderVerifySchema.safeParse({
        productId: "not-a-uuid",
      }).success
    ).toBe(false);
  });

  it("resolves dashboard date ranges accurately including swapped custom dates", () => {
    const now = new Date("2026-06-15T12:00:00.000Z");
    expect(resolveDashboardDateRange("all", undefined, undefined, now).startDate).toBeNull();
    expect(resolveDashboardDateRange("7d", undefined, undefined, now).label).toBe("Last 7 Days");
    expect(
      resolveDashboardDateRange("year", undefined, undefined, now).startDate?.toISOString()
    ).toBe("2026-01-01T00:00:00.000Z");

    const swapped = resolveDashboardDateRange("custom", "2026-05-20", "2026-05-01", now);
    expect(swapped.startDate?.toISOString()).toBe("2026-05-01T23:59:59.999Z");
    expect(swapped.endDate?.toISOString()).toBe("2026-05-20T00:00:00.000Z");
  });

  it("maps order statuses, payment statuses, stages, initials, and masked phone numbers", () => {
    expect(getOrderStatusMeta("payment_pending").label).toBe("Payment Pending");
    expect(getOrderStatusMeta("delivered").variant).toBe("active");
    expect(getOrderStatusMeta("cancelled").variant).toBe("cancelled");
    expect(getPaymentStatusMeta("captured").label).toBe("Paid");
    expect(getPaymentStatusMeta("failed").variant).toBe("failed");

    expect(getFulfillmentStageIndex("payment_pending")).toBe(-1);
    expect(getFulfillmentStageIndex("confirmed")).toBe(0);
    expect(getFulfillmentStageIndex("packed")).toBe(2);
    expect(getFulfillmentStageIndex("delivered")).toBe(5);

    expect(getInitials("Skill Desk", "skill@packntry.com")).toBe("SD");
    expect(getInitials(null, "buyer@packntry.com")).toBe("BU");
    expect(maskPhoneNumber("9876543210")).toBe("••••••3210");
    expect(formatCustomerTier("customer_business")).toBe("Business Account");
    expect(formatCustomerTier(null)).toBe("Retail Customer");
  });
});
