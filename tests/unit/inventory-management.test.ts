import { describe, expect, it } from "vitest";
import {
  computeInventoryValue,
  computeMovingWeightedAverageCost,
  computePhysicalOnHand,
  computeSuggestedReorderQty,
  convertQuantityToBase,
  resolveConversionChain,
  selectBatchesFefoOrFifo,
} from "@/modules/manufacturing/inventory-math";
import { PERMISSION_CODES, ROLE_CODES, ROLE_PERMISSION_MATRIX } from "@/server/auth/constants";

describe("Phase 11 — Inventory & Stock Management Math, Costing & RBAC", () => {
  it("Scenario I: converts multi-level packaging units accurately (2 cartons -> 2,000 pieces)", () => {
    // 1 carton = 20 packets, 1 packet = 50 pieces => 1000 pieces/carton
    const factor = resolveConversionChain([20, 50]);
    expect(factor).toBe("1000.000000");

    const basePieces = convertQuantityToBase("2", factor);
    expect(basePieces).toBe("2000.0000");
  });

  it("Scenario L: computes moving weighted-average cost and valuation accurately", () => {
    // 100 units @ Rs.10 + 100 units @ Rs.14 => 200 units @ Rs.12, total = Rs.2400
    const res = computeMovingWeightedAverageCost({
      existingQty: "100.0000",
      existingAvgCost: "10.0000",
      incomingQty: "100.0000",
      incomingUnitCost: "14.0000",
    });

    expect(res.resultingQty).toBe("200.0000");
    expect(res.newAverageUnitCost).toBe("12.0000");
    expect(res.totalValuation).toBe("2400.00");
    expect(computeInventoryValue("200.0000", "12.0000")).toBe("2400.00");
  });

  it("computes mutually exclusive physical on-hand stock excluding in-transit", () => {
    const physical = computePhysicalOnHand({
      available: "700.0000",
      reserved: "300.0000",
      committed: "0.0000",
      quarantined: "10.0000",
      damaged: "50.0000",
    });
    expect(physical).toBe("1060.0000");
  });

  it("supports FEFO and FIFO batch selection and reorder suggestions", () => {
    const batches = [
      {
        id: "b1",
        receivingDate: "2026-01-01",
        expiryDate: "2026-12-31",
        remainingQuantity: "50.0000",
        qualityStatus: "available",
      },
      {
        id: "b2",
        receivingDate: "2026-02-01",
        expiryDate: "2026-06-30",
        remainingQuantity: "40.0000",
        qualityStatus: "available",
      },
    ];

    const fefo = selectBatchesFefoOrFifo(batches, "60", true);
    expect(fefo[0]).toEqual({ batchId: "b2", allocatedQuantity: "40.0000" });
    expect(fefo[1]).toEqual({ batchId: "b1", allocatedQuantity: "20.0000" });

    const fifo = selectBatchesFefoOrFifo(batches, "60", false);
    expect(fifo[0]).toEqual({ batchId: "b1", allocatedQuantity: "50.0000" });
    expect(fifo[1]).toEqual({ batchId: "b2", allocatedQuantity: "10.0000" });

    expect(
      computeSuggestedReorderQty({
        available: "40.0000",
        reorderLevel: "50.0000",
        minStockLevel: "20.0000",
        maxStockLevel: "200.0000",
      })
    ).toBe("160.0000");
  });

  it("Scenario O: restricts adjustment approval, write-off approval, and settings from factory_employee", () => {
    expect(ROLE_PERMISSION_MATRIX[ROLE_CODES.FACTORY_EMPLOYEE]).not.toContain(
      PERMISSION_CODES.FACTORY_INVENTORY_ADJUSTMENTS_APPROVE
    );
    expect(ROLE_PERMISSION_MATRIX[ROLE_CODES.FACTORY_EMPLOYEE]).not.toContain(
      PERMISSION_CODES.FACTORY_INVENTORY_WRITEOFF_APPROVE
    );
    expect(ROLE_PERMISSION_MATRIX[ROLE_CODES.FACTORY_EMPLOYEE]).not.toContain(
      PERMISSION_CODES.FACTORY_INVENTORY_SETTINGS_MANAGE
    );
    expect(ROLE_PERMISSION_MATRIX[ROLE_CODES.FACTORY_OWNER]).toContain(
      PERMISSION_CODES.FACTORY_INVENTORY_ADJUSTMENTS_APPROVE
    );
  });
});
