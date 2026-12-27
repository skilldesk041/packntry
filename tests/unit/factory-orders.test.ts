import { describe, expect, it } from "vitest";
import {
  canTransitionOrderStatus,
  computeOrderKpis,
  getNextAllowedStatuses,
} from "@/modules/manufacturing/order-state-machine";

describe("Factory Order State Machine & KPI Math", () => {
  it("enforces valid forward transitions and blocks illegal status jumps", () => {
    expect(canTransitionOrderStatus("pending", "confirmed")).toBe(true);
    expect(canTransitionOrderStatus("confirmed", "processing")).toBe(true);
    expect(canTransitionOrderStatus("processing", "packed")).toBe(true);
    expect(canTransitionOrderStatus("packed", "dispatched")).toBe(true);
    expect(canTransitionOrderStatus("dispatched", "delivered")).toBe(true);

    // Illegal jumps
    expect(canTransitionOrderStatus("delivered", "pending")).toBe(false);
    expect(canTransitionOrderStatus("cancelled", "processing")).toBe(false);
    expect(canTransitionOrderStatus("pending", "delivered")).toBe(false);
    expect(getNextAllowedStatuses("delivered")).toEqual([]);
    expect(getNextAllowedStatuses("cancelled")).toEqual([]);
  });

  it("computes real KPI counts and excludes cancelled orders from net sales", () => {
    const kpis = computeOrderKpis(
      [
        { lineTotal: "1000.00", fulfillmentStatus: "delivered", paymentStatus: "paid" },
        { lineTotal: "500.00", fulfillmentStatus: "processing", paymentStatus: "pending" },
        { lineTotal: "800.00", fulfillmentStatus: "cancelled", paymentStatus: "unpaid" },
      ],
      1
    );

    expect(kpis.totalOrders).toBe(3);
    expect(kpis.completed).toBe(1);
    expect(kpis.processing).toBe(1);
    expect(kpis.cancelled).toBe(1);
    expect(kpis.returns).toBe(1);
    expect(kpis.grossValue).toBe(2300);
    expect(kpis.netSales).toBe(1500); // cancelled excluded!
    expect(kpis.outstanding).toBe(500); // only unpaid non-cancelled
  });
});
