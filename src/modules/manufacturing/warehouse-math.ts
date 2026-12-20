import { formatScaledDecimal, parseScaledDecimal } from "@/modules/manufacturing/purchase-math";
import type { FulfillmentStatus } from "@/server/db/schema";

export function reconcileInboundLine(params: {
  received: string | number;
  accepted: string | number;
  rejected: string | number;
  damaged: string | number;
}): boolean {
  const rec4 = parseScaledDecimal(params.received, 4);
  const acc4 = parseScaledDecimal(params.accepted, 4);
  const rej4 = parseScaledDecimal(params.rejected, 4);
  const dmg4 = parseScaledDecimal(params.damaged, 4);
  return rec4 >= BigInt(0) && acc4 + rej4 + dmg4 === rec4;
}

export function computeAllocationResult(params: {
  requestedQty: string | number;
  availableQty: string | number;
  alreadyReservedQty?: string | number;
  allowPartial: boolean;
}): {
  allocatedQty: string;
  shortageQty: string;
  newReservationDelta: string;
  status: "allocated" | "partial_fulfillment" | "stock_shortage";
} {
  const req4 = parseScaledDecimal(params.requestedQty, 4);
  const avail4 = parseScaledDecimal(params.availableQty, 4);
  const preRes4 = parseScaledDecimal(params.alreadyReservedQty ?? "0", 4);

  const effectivePool4 = avail4 + preRes4;
  if (effectivePool4 >= req4) {
    const delta4 = req4 > preRes4 ? req4 - preRes4 : BigInt(0);
    return {
      allocatedQty: formatScaledDecimal(req4, 4),
      shortageQty: "0.0000",
      newReservationDelta: formatScaledDecimal(delta4, 4),
      status: "allocated",
    };
  }

  if (!params.allowPartial || effectivePool4 <= BigInt(0)) {
    return {
      allocatedQty: "0.0000",
      shortageQty: formatScaledDecimal(req4, 4),
      newReservationDelta: "0.0000",
      status: "stock_shortage",
    };
  }

  const delta4 = effectivePool4 > preRes4 ? effectivePool4 - preRes4 : BigInt(0);
  return {
    allocatedQty: formatScaledDecimal(effectivePool4, 4),
    shortageQty: formatScaledDecimal(req4 - effectivePool4, 4),
    newReservationDelta: formatScaledDecimal(delta4, 4),
    status: "partial_fulfillment",
  };
}

export function validateBarcodeScan(scannedCode: string, expectedSku: string): boolean {
  return scannedCode.trim().toUpperCase() === expectedSku.trim().toUpperCase();
}

export function canPickQuantity(params: {
  requiredQty: string | number;
  alreadyPickedQty: string | number;
  pickQty: string | number;
}): boolean {
  const req4 = parseScaledDecimal(params.requiredQty, 4);
  const picked4 = parseScaledDecimal(params.alreadyPickedQty, 4);
  const next4 = parseScaledDecimal(params.pickQty, 4);
  return next4 > BigInt(0) && picked4 + next4 <= req4;
}

export function canPackQuantity(params: {
  pickedQty: string | number;
  alreadyPackedQty: string | number;
  packQty: string | number;
}): boolean {
  const picked4 = parseScaledDecimal(params.pickedQty, 4);
  const packed4 = parseScaledDecimal(params.alreadyPackedQty, 4);
  const next4 = parseScaledDecimal(params.packQty, 4);
  return next4 > BigInt(0) && packed4 + next4 <= picked4;
}

export function reconcileReturnInspection(params: {
  returnedQty: string | number;
  approvedRestockQty: string | number;
  quarantinedQty: string | number;
  damagedQty: string | number;
  rejectedQty: string | number;
}): boolean {
  const ret4 = parseScaledDecimal(params.returnedQty, 4);
  const res4 = parseScaledDecimal(params.approvedRestockQty, 4);
  const q4 = parseScaledDecimal(params.quarantinedQty, 4);
  const dmg4 = parseScaledDecimal(params.damagedQty, 4);
  const rej4 = parseScaledDecimal(params.rejectedQty, 4);
  return ret4 > BigInt(0) && res4 + q4 + dmg4 + rej4 === ret4;
}

export function deriveOrderFulfillmentProgress(
  lines: ReadonlyArray<{
    orderedQuantity: string | number;
    handedOverQuantity: string | number;
    cancelledQuantity?: string | number;
  }>
): {
  totalOrdered: string;
  totalHandedOver: string;
  totalRemaining: string;
  isFullyFulfilled: boolean;
} {
  let ordered4 = BigInt(0);
  let handed4 = BigInt(0);
  let cancelled4 = BigInt(0);
  for (const line of lines) {
    ordered4 += parseScaledDecimal(line.orderedQuantity, 4);
    handed4 += parseScaledDecimal(line.handedOverQuantity, 4);
    cancelled4 += parseScaledDecimal(line.cancelledQuantity ?? "0", 4);
  }
  const activeOrdered4 = ordered4 > cancelled4 ? ordered4 - cancelled4 : BigInt(0);
  const remaining4 = activeOrdered4 > handed4 ? activeOrdered4 - handed4 : BigInt(0);
  return {
    totalOrdered: formatScaledDecimal(ordered4, 4),
    totalHandedOver: formatScaledDecimal(handed4, 4),
    totalRemaining: formatScaledDecimal(remaining4, 4),
    isFullyFulfilled: activeOrdered4 > BigInt(0) && remaining4 === BigInt(0),
  };
}

const VALID_FULFILLMENT_TRANSITIONS: Record<FulfillmentStatus, readonly FulfillmentStatus[]> = {
  awaiting_allocation: [
    "allocated",
    "partial_fulfillment",
    "stock_shortage",
    "on_hold",
    "cancelled",
  ],
  stock_shortage: ["allocated", "partial_fulfillment", "on_hold", "cancelled"],
  allocated: ["picking_pending", "picking_in_progress", "on_hold", "cancelled"],
  partial_fulfillment: [
    "allocated",
    "picking_pending",
    "picking_in_progress",
    "handed_over",
    "cancelled",
  ],
  picking_pending: ["picking_in_progress", "picked", "picking_discrepancy", "on_hold", "cancelled"],
  picking_in_progress: [
    "picked",
    "picking_discrepancy",
    "on_hold",
    "returned_to_stock",
    "cancelled",
  ],
  picking_discrepancy: ["picking_in_progress", "picked", "on_hold", "cancelled"],
  picked: ["packing_pending", "packing_in_progress", "returned_to_stock", "cancelled"],
  packing_pending: [
    "packing_in_progress",
    "packed",
    "packing_discrepancy",
    "returned_to_stock",
    "cancelled",
  ],
  packing_in_progress: ["packed", "packing_discrepancy", "returned_to_stock", "cancelled"],
  packing_discrepancy: ["packing_in_progress", "packed", "returned_to_stock", "cancelled"],
  packed: ["verification_pending", "dispatch_ready", "packing_discrepancy", "returned_to_stock"],
  verification_pending: [
    "dispatch_ready",
    "packing_in_progress",
    "picking_in_progress",
    "packing_discrepancy",
  ],
  dispatch_ready: ["handed_over", "packing_in_progress"],
  on_hold: ["awaiting_allocation", "allocated", "picking_pending", "packing_pending", "cancelled"],
  handed_over: [],
  cancelled: [],
  returned_to_stock: [],
};

export function isFulfillmentTransitionValid(
  from: FulfillmentStatus,
  to: FulfillmentStatus
): boolean {
  return VALID_FULFILLMENT_TRANSITIONS[from]?.includes(to) ?? false;
}
