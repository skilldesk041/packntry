import { formatScaledDecimal, parseScaledDecimal } from "@/modules/manufacturing/purchase-math";

const SCALE_4_FACTOR = BigInt(10000);
const SCALE_6_FACTOR = BigInt(1000000);

function roundHalfUpDiv(numerator: bigint, denominator: bigint): bigint {
  if (denominator <= BigInt(0)) {
    throw new Error("Denominator must be positive.");
  }
  if (numerator >= BigInt(0)) {
    return (numerator + denominator / BigInt(2)) / denominator;
  }
  return -((-numerator + denominator / BigInt(2)) / denominator);
}

export function resolveConversionChain(factors: readonly (string | number)[]): string {
  if (factors.length === 0) {
    return "1.000000";
  }
  let acc6 = SCALE_6_FACTOR;
  for (const raw of factors) {
    const f6 = parseScaledDecimal(raw, 6);
    if (f6 <= BigInt(0)) {
      throw new Error("Conversion factor must be strictly positive.");
    }
    acc6 = roundHalfUpDiv(acc6 * f6, SCALE_6_FACTOR);
  }
  return formatScaledDecimal(acc6, 6);
}

export function convertQuantityToBase(
  quantity: string | number,
  conversionFactorToBase: string | number
): string {
  const qty4 = parseScaledDecimal(quantity, 4);
  const factor6 = parseScaledDecimal(conversionFactorToBase, 6);
  if (factor6 <= BigInt(0)) {
    throw new Error("Conversion factor to base unit must be positive.");
  }
  const base4 = roundHalfUpDiv(qty4 * factor6, SCALE_6_FACTOR);
  return formatScaledDecimal(base4, 4);
}

export interface WeightedAverageInput {
  existingQty: string | number;
  existingAvgCost: string | number;
  incomingQty: string | number;
  incomingUnitCost: string | number;
}

export interface WeightedAverageResult {
  resultingQty: string;
  newAverageUnitCost: string;
  totalValuation: string;
}

export function computeMovingWeightedAverageCost(
  input: WeightedAverageInput
): WeightedAverageResult {
  const oldQty4 = parseScaledDecimal(input.existingQty, 4);
  const oldCost4 = parseScaledDecimal(input.existingAvgCost, 4);
  const inQty4 = parseScaledDecimal(input.incomingQty, 4);
  const inCost4 = parseScaledDecimal(input.incomingUnitCost, 4);

  if (inQty4 < BigInt(0) || inCost4 < BigInt(0)) {
    throw new Error("Incoming quantity and cost must be non-negative.");
  }

  const totalQty4 = oldQty4 + inQty4;
  if (totalQty4 <= BigInt(0)) {
    return {
      resultingQty: "0.0000",
      newAverageUnitCost: formatScaledDecimal(oldCost4, 4),
      totalValuation: "0.00",
    };
  }

  // totalValue8 = oldQty4 * oldCost4 + inQty4 * inCost4
  const totalValue8 = oldQty4 * oldCost4 + inQty4 * inCost4;
  const newAvgCost4 = roundHalfUpDiv(totalValue8, totalQty4);
  const valuationPaise = roundHalfUpDiv(totalQty4 * newAvgCost4, SCALE_6_FACTOR);

  return {
    resultingQty: formatScaledDecimal(totalQty4, 4),
    newAverageUnitCost: formatScaledDecimal(newAvgCost4, 4),
    totalValuation: formatScaledDecimal(valuationPaise, 2),
  };
}

export function computeInventoryValue(
  quantity: string | number,
  unitCost: string | number
): string {
  const qty4 = parseScaledDecimal(quantity, 4);
  const cost4 = parseScaledDecimal(unitCost, 4);
  const valuePaise = roundHalfUpDiv(qty4 * cost4, SCALE_6_FACTOR);
  return formatScaledDecimal(valuePaise, 2);
}

export interface StockBuckets {
  available: string | number;
  reserved: string | number;
  committed: string | number;
  quarantined: string | number;
  damaged: string | number;
}

export function computePhysicalOnHand(buckets: StockBuckets): string {
  const total4 =
    parseScaledDecimal(buckets.available, 4) +
    parseScaledDecimal(buckets.reserved, 4) +
    parseScaledDecimal(buckets.committed, 4) +
    parseScaledDecimal(buckets.quarantined, 4) +
    parseScaledDecimal(buckets.damaged, 4);
  return formatScaledDecimal(total4, 4);
}

export function computeSuggestedReorderQty(params: {
  available: string | number;
  reorderLevel: string | number;
  minStockLevel: string | number;
  maxStockLevel?: string | number | null;
}): string {
  const avail4 = parseScaledDecimal(params.available, 4);
  const reorder4 = parseScaledDecimal(params.reorderLevel, 4);
  const min4 = parseScaledDecimal(params.minStockLevel, 4);
  const max4 = params.maxStockLevel ? parseScaledDecimal(params.maxStockLevel, 4) : BigInt(0);

  if (avail4 > reorder4 && avail4 > min4) {
    return "0.0000";
  }

  const target4 = max4 > avail4 ? max4 : reorder4 > BigInt(0) ? reorder4 * BigInt(2) : min4;
  const suggested4 = target4 > avail4 ? target4 - avail4 : BigInt(0);
  return formatScaledDecimal(suggested4, 4);
}

export interface BatchCandidate {
  id: string;
  receivingDate: string;
  expiryDate: string | null;
  remainingQuantity: string;
  qualityStatus: string;
}

export interface BatchAllocation {
  batchId: string;
  allocatedQuantity: string;
}

export function selectBatchesFefoOrFifo(
  batches: readonly BatchCandidate[],
  requiredQty: string | number,
  useFefo: boolean
): BatchAllocation[] {
  let remainingNeeded4 = parseScaledDecimal(requiredQty, 4);
  if (remainingNeeded4 <= BigInt(0)) {
    return [];
  }

  const eligible = batches
    .filter(
      (b) =>
        b.qualityStatus === "available" && parseScaledDecimal(b.remainingQuantity, 4) > BigInt(0)
    )
    .slice()
    .sort((a, b) => {
      if (useFefo) {
        if (a.expiryDate && b.expiryDate && a.expiryDate !== b.expiryDate) {
          return a.expiryDate.localeCompare(b.expiryDate);
        }
        if (a.expiryDate && !b.expiryDate) return -1;
        if (!a.expiryDate && b.expiryDate) return 1;
      }
      return a.receivingDate.localeCompare(b.receivingDate);
    });

  const allocations: BatchAllocation[] = [];
  for (const batch of eligible) {
    if (remainingNeeded4 <= BigInt(0)) break;
    const avail4 = parseScaledDecimal(batch.remainingQuantity, 4);
    const take4 = avail4 >= remainingNeeded4 ? remainingNeeded4 : avail4;
    allocations.push({
      batchId: batch.id,
      allocatedQuantity: formatScaledDecimal(take4, 4),
    });
    remainingNeeded4 -= take4;
  }

  if (remainingNeeded4 > BigInt(0)) {
    throw new Error("Insufficient batch stock to fulfill requested quantity.");
  }

  return allocations;
}

export { SCALE_4_FACTOR, SCALE_6_FACTOR };
