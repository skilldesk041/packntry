import { describe, expect, it } from "vitest";
import { getOrderTabForStatusClient } from "@/components/customer/order-tab-utils";

describe("Customer Orders Tab Classification", () => {
  it("classifies payment pending and failed orders under pending_payment", () => {
    expect(getOrderTabForStatusClient("payment_pending", "pending")).toBe("pending_payment");
    expect(getOrderTabForStatusClient("placed", "failed")).toBe("pending_payment");
    expect(getOrderTabForStatusClient("confirmed", "pending")).toBe("pending_payment");
  });

  it("classifies active fulfillment stages correctly", () => {
    expect(getOrderTabForStatusClient("placed", "captured")).toBe("processing");
    expect(getOrderTabForStatusClient("confirmed", "captured")).toBe("processing");
    expect(getOrderTabForStatusClient("processing", "captured")).toBe("processing");
    expect(getOrderTabForStatusClient("packed", "captured")).toBe("processing");
    expect(getOrderTabForStatusClient("dispatched", "captured")).toBe("shipped");
    expect(getOrderTabForStatusClient("shipped", "captured")).toBe("shipped");
    expect(getOrderTabForStatusClient("out_for_delivery", "captured")).toBe("shipped");
  });

  it("classifies delivered, cancelled, and return/refund orders correctly", () => {
    expect(getOrderTabForStatusClient("delivered", "captured")).toBe("delivered");
    expect(getOrderTabForStatusClient("cancelled", "pending")).toBe("cancelled");
    expect(getOrderTabForStatusClient("return_requested", "captured")).toBe("returns");
    expect(getOrderTabForStatusClient("refund_processing", "captured")).toBe("returns");
    expect(getOrderTabForStatusClient("refunded", "refunded")).toBe("returns");
  });
});
