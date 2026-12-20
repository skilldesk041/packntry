import { formatScaledDecimal, parseScaledDecimal } from "@/modules/manufacturing/purchase-math";
import type { ManufacturingOrderStatus } from "@/server/db/schema";

const SCALE_6 = BigInt(1000000);
const SCALE_5_PCT = BigInt(100000);

function roundHalfUpDiv(numerator: bigint, denominator: bigint): bigint {
  if (denominator <= BigInt(0)) {
    throw new Error("Denominator must be positive.");
  }
  if (numerator >= BigInt(0)) {
    return (numerator + denominator / BigInt(2)) / denominator;
  }
  return -((-numerator + denominator / BigInt(2)) / denominator);
}

/**
 * Scenario A: Computes required component quantity in base units for a planned production qty.
 * Example: 5g (0.005 kg) per unit * 10,000 units = 50.0000 kg before process loss.
 */
export function computeBomRequiredQuantity(params: {
  plannedOutputQty: string | number;
  bomOutputQty: string | number;
  quantityPerOutput: string | number;
  conversionToBase: string | number;
  processLossPercent?: string | number;
}): string {
  const planned4 = parseScaledDecimal(params.plannedOutputQty, 4);
  const bomOut4 = parseScaledDecimal(params.bomOutputQty, 4);
  const qtyPer6 = parseScaledDecimal(params.quantityPerOutput, 6);
  const conv6 = parseScaledDecimal(params.conversionToBase, 6);
  const loss3 = parseScaledDecimal(params.processLossPercent ?? "0", 3);

  if (bomOut4 <= BigInt(0) || conv6 <= BigInt(0)) {
    throw new Error("BOM output quantity and conversion factor must be positive.");
  }

  // baseNeeded4 = (planned4 * qtyPer6 * conv6) / (bomOut4 * 10^8)
  const num = planned4 * qtyPer6 * conv6;
  const den = bomOut4 * BigInt(100000000);
  let req4 = roundHalfUpDiv(num, den);

  if (loss3 > BigInt(0)) {
    req4 = roundHalfUpDiv(req4 * (SCALE_5_PCT + loss3), SCALE_5_PCT);
  }
  return formatScaledDecimal(req4, 4);
}

/**
 * Scenario B: Computes material shortage (max(0, required - available)).
 */
export function computeMaterialShortage(
  requiredQty: string | number,
  availableQty: string | number
): string {
  const req4 = parseScaledDecimal(requiredQty, 4);
  const avail4 = parseScaledDecimal(availableQty, 4);
  if (avail4 >= req4) {
    return "0.0000";
  }
  return formatScaledDecimal(req4 - avail4, 4);
}

/**
 * Prevents circular dependencies in multi-level BOM structures.
 */
export function detectBomCycle(
  rootProductId: string,
  adjacency: ReadonlyMap<string, readonly string[]>
): boolean {
  const visited = new Set<string>();
  const stack = new Set<string>();

  function dfs(node: string): boolean {
    if (stack.has(node)) return true;
    if (visited.has(node)) return false;
    visited.add(node);
    stack.add(node);
    const neighbors = adjacency.get(node) ?? [];
    for (const next of neighbors) {
      if (dfs(next)) return true;
    }
    stack.delete(node);
    return false;
  }

  return dfs(rootProductId);
}

/**
 * Scenario D: Material reconciliation check (issued === consumed + wasted + returned).
 */
export function isMaterialReconciled(params: {
  issued: string | number;
  consumed: string | number;
  wasted: string | number;
  returned: string | number;
}): boolean {
  const issued4 = parseScaledDecimal(params.issued, 4);
  const consumed4 = parseScaledDecimal(params.consumed, 4);
  const wasted4 = parseScaledDecimal(params.wasted, 4);
  const returned4 = parseScaledDecimal(params.returned, 4);
  return issued4 === consumed4 + wasted4 + returned4;
}

/**
 * Scenario E: Quality inspection reconciliation (accepted + rejected + rework === inspected).
 */
export function isQualityInspectionReconciled(params: {
  inspected: string | number;
  accepted: string | number;
  rejected: string | number;
  rework: string | number;
}): boolean {
  const insp4 = parseScaledDecimal(params.inspected, 4);
  const acc4 = parseScaledDecimal(params.accepted, 4);
  const rej4 = parseScaledDecimal(params.rejected, 4);
  const rew4 = parseScaledDecimal(params.rework, 4);
  return insp4 > BigInt(0) && insp4 === acc4 + rej4 + rew4;
}

/**
 * Scenario G: Actual manufacturing cost per accepted unit & cost variance.
 */
export function computeUnitProductionCost(params: {
  totalAllocableCost: string | number;
  acceptedOutputQty: string | number;
  estimatedTotalCost?: string | number;
}): { unitCost: string; costVariance: string } {
  const total2 = parseScaledDecimal(params.totalAllocableCost, 2);
  const acc4 = parseScaledDecimal(params.acceptedOutputQty, 4);
  const est2 = parseScaledDecimal(params.estimatedTotalCost ?? "0", 2);

  if (acc4 <= BigInt(0)) {
    return {
      unitCost: "0.0000",
      costVariance: formatScaledDecimal(total2 - est2, 2),
    };
  }

  // unitCost4 = (total2 * 10^6) / acc4
  const unitCost4 = roundHalfUpDiv(total2 * SCALE_6, acc4);
  return {
    unitCost: formatScaledDecimal(unitCost4, 4),
    costVariance: formatScaledDecimal(total2 - est2, 2),
  };
}

/**
 * Scenario K: Checks whether two [startDate, endDate] inclusive schedules overlap.
 */
export function isMachineScheduleOverlapping(
  aStart: string,
  aEnd: string,
  bStart: string,
  bEnd: string
): boolean {
  return aStart <= bEnd && bStart <= aEnd;
}

const VALID_MO_TRANSITIONS: Record<ManufacturingOrderStatus, readonly ManufacturingOrderStatus[]> =
  {
    draft: ["submitted", "approved", "cancelled"],
    submitted: ["approved", "on_hold", "cancelled"],
    approved: ["material_reserved", "material_shortage", "on_hold", "cancelled"],
    material_shortage: ["material_reserved", "on_hold", "cancelled"],
    material_reserved: ["ready_for_production", "in_progress", "on_hold", "cancelled"],
    ready_for_production: ["in_progress", "on_hold", "cancelled"],
    in_progress: ["on_hold", "partially_completed", "production_completed", "cancelled"],
    on_hold: ["approved", "material_reserved", "ready_for_production", "in_progress", "cancelled"],
    partially_completed: ["in_progress", "quality_inspection", "production_completed"],
    production_completed: ["quality_inspection"],
    quality_inspection: ["rework_required", "finished_goods_received", "partially_completed"],
    rework_required: ["quality_inspection", "finished_goods_received"],
    finished_goods_received: ["closed", "partially_completed"],
    closed: [],
    cancelled: [],
  };

export function isValidMoTransition(
  from: ManufacturingOrderStatus,
  to: ManufacturingOrderStatus
): boolean {
  return VALID_MO_TRANSITIONS[from]?.includes(to) ?? false;
}
