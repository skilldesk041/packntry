import crypto from "node:crypto";
import { formatScaledDecimal, parseScaledDecimal } from "@/modules/manufacturing/purchase-math";
import type { ShipmentStatus } from "@/server/db/schema";

const SCALE_1000 = BigInt(1000);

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
 * Volumetric weight = (L * W * H) / divisor (kg, 3 decimal places).
 */
export function computeVolumetricWeightKg(params: {
  lengthCm: string | number;
  widthCm: string | number;
  heightCm: string | number;
  divisor?: number;
}): string {
  const divisor = params.divisor ?? 5000;
  if (divisor <= 0) throw new Error("Volumetric divisor must be positive.");
  const l2 = parseScaledDecimal(params.lengthCm, 2);
  const w2 = parseScaledDecimal(params.widthCm, 2);
  const h2 = parseScaledDecimal(params.heightCm, 2);
  // vol3 = (l2 * w2 * h2) / (divisor * 1000)
  const vol3 = roundHalfUpDiv(l2 * w2 * h2, BigInt(divisor) * SCALE_1000);
  return formatScaledDecimal(vol3, 3);
}

export function computeChargeableWeightKg(
  actualWeightKg: string | number,
  volumetricWeightKg: string | number
): string {
  const act3 = parseScaledDecimal(actualWeightKg, 3);
  const vol3 = parseScaledDecimal(volumetricWeightKg, 3);
  return formatScaledDecimal(act3 >= vol3 ? act3 : vol3, 3);
}

/**
 * Scenario C & Shipping Rate Engine:
 * Computes base charge, weight charge, COD fee, remote surcharge, and free-shipping threshold.
 */
export function calculateShippingQuote(params: {
  chargeableWeightKg: string | number;
  baseCharge: string | number;
  perKgRate: string | number;
  orderValue: string | number;
  freeShippingThreshold?: string | number | null;
  isCod: boolean;
  codHandlingFee: string | number;
  isRemoteArea: boolean;
  remoteSurcharge: string | number;
}): {
  baseShippingCharge: string;
  codFee: string;
  remoteSurcharge: string;
  totalCustomerCharge: string;
  freeShippingApplied: boolean;
} {
  const weight3 = parseScaledDecimal(params.chargeableWeightKg, 3);
  const base2 = parseScaledDecimal(params.baseCharge, 2);
  const perKg2 = parseScaledDecimal(params.perKgRate, 2);
  const orderVal2 = parseScaledDecimal(params.orderValue, 2);

  let shipping2 = base2 + roundHalfUpDiv(weight3 * perKg2, SCALE_1000);
  let freeApplied = false;

  if (
    params.freeShippingThreshold !== undefined &&
    params.freeShippingThreshold !== null &&
    String(params.freeShippingThreshold).trim() !== ""
  ) {
    const threshold2 = parseScaledDecimal(params.freeShippingThreshold, 2);
    if (orderVal2 >= threshold2) {
      shipping2 = BigInt(0);
      freeApplied = true;
    }
  }

  const cod2 = params.isCod ? parseScaledDecimal(params.codHandlingFee, 2) : BigInt(0);
  const remote2 = params.isRemoteArea ? parseScaledDecimal(params.remoteSurcharge, 2) : BigInt(0);
  const total2 = shipping2 + cod2 + remote2;

  return {
    baseShippingCharge: formatScaledDecimal(shipping2, 2),
    codFee: formatScaledDecimal(cod2, 2),
    remoteSurcharge: formatScaledDecimal(remote2, 2),
    totalCustomerCharge: formatScaledDecimal(total2, 2),
    freeShippingApplied: freeApplied,
  };
}

/**
 * Cryptographically secure 6-digit OTP generation and scrypt hash verification (Scenarios J & K).
 */
export function generateSecureOtp(): {
  otp: string;
  salt: string;
  hash: string;
} {
  const num = crypto.randomInt(100000, 1000000);
  const otp = String(num);
  const salt = crypto.randomBytes(16).toString("hex");
  const hash = crypto.scryptSync(otp, salt, 32).toString("hex");
  return { otp, salt, hash };
}

export function verifySecureOtp(otp: string, salt: string, expectedHash: string): boolean {
  const actualBuf = crypto.scryptSync(otp.trim(), salt, 32);
  const expectedBuf = Buffer.from(expectedHash, "hex");
  if (actualBuf.length !== expectedBuf.length) return false;
  return crypto.timingSafeEqual(actualBuf, expectedBuf);
}

/**
 * Scenarios M & N: Validates COD collection amount and computes discrepancy.
 */
export function computeCodDiscrepancy(
  expectedAmount: string | number,
  collectedAmount: string | number
): { discrepancyAmount: string; isExact: boolean } {
  const exp2 = parseScaledDecimal(expectedAmount, 2);
  const col2 = parseScaledDecimal(collectedAmount, 2);
  const diff2 = exp2 - col2;
  return {
    discrepancyAmount: formatScaledDecimal(diff2, 2),
    isExact: diff2 === BigInt(0),
  };
}

const VALID_SHIPMENT_TRANSITIONS: Record<ShipmentStatus, readonly ShipmentStatus[]> = {
  draft: ["ready_for_pickup", "cancelled"],
  ready_for_pickup: ["assigned", "on_hold", "cancelled"],
  assigned: ["picked_up", "pickup_failed", "on_hold", "cancelled"],
  pickup_failed: ["assigned", "on_hold", "cancelled"],
  picked_up: [
    "in_transit",
    "out_for_delivery",
    "damaged_in_transit",
    "lost_shipment",
    "rto_initiated",
  ],
  in_transit: [
    "out_for_delivery",
    "on_hold",
    "damaged_in_transit",
    "lost_shipment",
    "rto_initiated",
  ],
  out_for_delivery: [
    "delivered",
    "delivery_attempt_failed",
    "delivery_rescheduled",
    "address_issue",
    "damaged_in_transit",
    "rto_initiated",
  ],
  delivery_attempt_failed: ["delivery_rescheduled", "out_for_delivery", "rto_initiated", "on_hold"],
  delivery_rescheduled: ["out_for_delivery", "assigned", "rto_initiated", "on_hold"],
  address_issue: ["delivery_rescheduled", "out_for_delivery", "rto_initiated", "on_hold"],
  on_hold: [
    "ready_for_pickup",
    "assigned",
    "in_transit",
    "out_for_delivery",
    "rto_initiated",
    "cancelled",
  ],
  delivered: ["closed"],
  closed: [],
  damaged_in_transit: ["rto_initiated", "closed"],
  lost_shipment: ["closed"],
  cancelled: [],
  rto_initiated: ["return_in_transit", "returned_to_origin"],
  return_in_transit: ["returned_to_origin"],
  returned_to_origin: ["closed"],
};

export function isShipmentTransitionValid(from: ShipmentStatus, to: ShipmentStatus): boolean {
  return VALID_SHIPMENT_TRANSITIONS[from]?.includes(to) ?? false;
}

const SHIPMENT_PROGRESSION_RANK: Partial<Record<ShipmentStatus, number>> = {
  draft: 0,
  ready_for_pickup: 1,
  assigned: 2,
  picked_up: 3,
  in_transit: 4,
  out_for_delivery: 5,
  delivered: 6,
  closed: 7,
};

/**
 * Scenario U: Prevents older out-of-order tracking events from reverting a delivered/closed shipment.
 */
export function shouldIgnoreOutOfOrderWebhook(
  currentStatus: ShipmentStatus,
  incomingStatus: ShipmentStatus
): boolean {
  if (currentStatus === "delivered" || currentStatus === "closed") {
    return true;
  }
  const currRank = SHIPMENT_PROGRESSION_RANK[currentStatus];
  const incRank = SHIPMENT_PROGRESSION_RANK[incomingStatus];
  if (currRank !== undefined && incRank !== undefined && incRank < currRank) {
    return true;
  }
  return false;
}

/**
 * Scenario Q: Derives overall order delivery progress across multi-shipment orders.
 */
export function deriveOrderDeliveryProgress(
  shipmentsList: ReadonlyArray<{ status: ShipmentStatus }>
): {
  totalShipments: number;
  deliveredCount: number;
  status: "pending" | "partially_delivered" | "delivered";
} {
  const active = shipmentsList.filter((s) => s.status !== "cancelled");
  const deliveredCount = active.filter(
    (s) => s.status === "delivered" || s.status === "closed"
  ).length;
  if (active.length === 0 || deliveredCount === 0) {
    return { totalShipments: active.length, deliveredCount, status: "pending" };
  }
  if (deliveredCount < active.length) {
    return { totalShipments: active.length, deliveredCount, status: "partially_delivered" };
  }
  return { totalShipments: active.length, deliveredCount, status: "delivered" };
}
