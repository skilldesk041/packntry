import { describe, expect, it } from "vitest";
import {
  canCustomerCancelOrder,
  canCustomerPayOrder,
  canCustomerReturnOrder,
  getCompactTrackingStepIndex,
  trackingQuerySchema,
} from "@/validations/tracking";

describe("customer order tracking validations and lifecycle helpers", () => {
  it("validates tracking query parameters with safe defaults", () => {
    const parsed = trackingQuerySchema.safeParse({});
    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.tab).toBe("all");
      expect(parsed.data.paymentStatus).toBe("all");
      expect(parsed.data.page).toBe(1);
      expect(parsed.data.pageSize).toBe(10);
    }

    expect(
      trackingQuerySchema.safeParse({
        q: "ORD-123",
        tab: "shipped",
        paymentStatus: "captured",
        from: "2026-01-01",
        to: "2026-12-31",
        page: "2",
        pageSize: "20",
      }).success
    ).toBe(true);

    expect(trackingQuerySchema.safeParse({ tab: "invalid_tab" }).success).toBe(false);
    expect(trackingQuerySchema.safeParse({ from: "2026/01/01" }).success).toBe(false);
    expect(trackingQuerySchema.safeParse({ pageSize: 500 }).success).toBe(false);
  });

  it("maps order statuses accurately to the 4-stage compact tracking stepper", () => {
    expect(getCompactTrackingStepIndex("payment_pending")).toBe(0);
    expect(getCompactTrackingStepIndex("placed")).toBe(0);
    expect(getCompactTrackingStepIndex("confirmed")).toBe(0);
    expect(getCompactTrackingStepIndex("processing")).toBe(1);
    expect(getCompactTrackingStepIndex("packed")).toBe(1);
    expect(getCompactTrackingStepIndex("dispatched")).toBe(2);
    expect(getCompactTrackingStepIndex("out_for_delivery")).toBe(2);
    expect(getCompactTrackingStepIndex("delivered")).toBe(3);
    expect(getCompactTrackingStepIndex("cancelled")).toBe(-1);
  });

  it("computes contextual payment, cancellation, and return eligibility accurately", () => {
    expect(canCustomerPayOrder("payment_pending", "pending")).toBe(true);
    expect(canCustomerPayOrder("placed", "failed")).toBe(true);
    expect(canCustomerPayOrder("confirmed", "captured")).toBe(false);
    expect(canCustomerPayOrder("cancelled", "pending")).toBe(false);

    expect(canCustomerCancelOrder("payment_pending")).toBe(true);
    expect(canCustomerCancelOrder("confirmed")).toBe(true);
    expect(canCustomerCancelOrder("packed")).toBe(true);
    expect(canCustomerCancelOrder("dispatched")).toBe(false);
    expect(canCustomerCancelOrder("delivered")).toBe(false);
    expect(canCustomerCancelOrder("cancelled")).toBe(false);

    expect(canCustomerReturnOrder("delivered")).toBe(true);
    expect(canCustomerReturnOrder("dispatched")).toBe(false);
    expect(canCustomerReturnOrder("payment_pending")).toBe(false);
  });
});
