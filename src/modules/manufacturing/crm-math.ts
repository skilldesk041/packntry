import { calculateTaxBreakdown } from "@/modules/manufacturing/product-math";
import type { FollowUpStatus, LeadStage, PricingMode } from "@/server/db/schema";

const GSTIN_CHARS = "0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZ";
const GSTIN_REGEX = /^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z]{1}[1-9A-Z]{1}Z[0-9A-Z]{1}$/;
const PIN_REGEX = /^[1-9][0-9]{5}$/;

export function validateGstinFormat(rawGstin: string): {
  normalized: string;
  validFormat: boolean;
  checksumValid: boolean;
  stateCode: string | null;
} {
  const normalized = rawGstin.trim().toUpperCase();
  if (!GSTIN_REGEX.test(normalized)) {
    return { normalized, validFormat: false, checksumValid: false, stateCode: null };
  }

  let sum = 0;
  for (let i = 0; i < 14; i++) {
    const codePoint = GSTIN_CHARS.indexOf(normalized[i] ?? "");
    if (codePoint < 0) {
      return { normalized, validFormat: false, checksumValid: false, stateCode: null };
    }
    const factor = i % 2 === 0 ? 1 : 2;
    const product = codePoint * factor;
    const quotient = Math.floor(product / 36);
    const remainder = product % 36;
    sum += quotient + remainder;
  }

  const checkCodePoint = (36 - (sum % 36)) % 36;
  const expectedChar = GSTIN_CHARS[checkCodePoint];
  const checksumValid = normalized[14] === expectedChar;

  return {
    normalized,
    validFormat: true,
    checksumValid,
    stateCode: normalized.slice(0, 2),
  };
}

export function validateIndianPinCode(rawPin: string): boolean {
  return PIN_REGEX.test(rawPin.trim());
}

export function isFollowUpOverdue(
  status: FollowUpStatus,
  scheduledAt: Date,
  now: Date = new Date()
): boolean {
  if (status !== "pending" && status !== "in_progress") {
    return false;
  }
  return scheduledAt.getTime() < now.getTime();
}

export function isValidLeadStageTransition(
  from: LeadStage,
  to: LeadStage,
  lostReason?: string | null
): { allowed: boolean; error?: string } {
  if (from === to) {
    return { allowed: true };
  }
  if (from === "converted") {
    return { allowed: false, error: "Converted leads cannot move back to an open pipeline stage." };
  }
  if (to === "lost" && (!lostReason || lostReason.trim().length < 3)) {
    return { allowed: false, error: "A lost reason (at least 3 characters) is required." };
  }
  return { allowed: true };
}

export interface CustomerPricingRuleCandidate {
  id: string;
  variantId: string | null;
  pricingMode: PricingMode;
  unitPriceInr: string | null;
  discountValue: string | null;
  minQuantity: string;
  effectiveFrom: Date;
  effectiveTo: Date | null;
  isActive: boolean;
}

function toScaled(value: string | number, decimals = 4): bigint {
  const str = String(value).trim();
  if (!/^-?\d+(\.\d+)?$/.test(str)) {
    throw new Error(`Invalid numeric value: ${str}`);
  }
  const neg = str.startsWith("-");
  const unsigned = neg ? str.slice(1) : str;
  const [intPart = "0", fracPart = ""] = unsigned.split(".");
  const paddedFrac = (fracPart + "0".repeat(decimals)).slice(0, decimals);
  const combined = BigInt(intPart + paddedFrac);
  return neg ? -combined : combined;
}

function formatScaled2(scaled2: bigint): string {
  const neg = scaled2 < BigInt(0);
  const abs = neg ? -scaled2 : scaled2;
  const str = abs.toString().padStart(3, "0");
  const intPart = str.slice(0, -2);
  const fracPart = str.slice(-2);
  return `${neg ? "-" : ""}${intPart}.${fracPart}`;
}

export function calculateCustomerPricingPreview(params: {
  quantity: string;
  baseSellingPriceInr: string;
  gstRatePercent?: string;
  agreements: CustomerPricingRuleCandidate[];
  variantId?: string | null;
  pricingDate?: Date;
}): {
  appliedRuleSource: "customer_variant_agreement" | "customer_product_agreement" | "standard_price";
  appliedAgreementId: string | null;
  effectiveUnitPriceInr: string;
  taxableAmountInr: string;
  taxAmountInr: string;
  estimatedTotalInr: string;
} {
  const now = params.pricingDate ?? new Date();
  const qtyScaled = toScaled(params.quantity, 4);
  const basePriceScaled = toScaled(params.baseSellingPriceInr, 4);

  const eligible = params.agreements.filter((a) => {
    if (!a.isActive) return false;
    if (a.effectiveFrom.getTime() > now.getTime()) return false;
    if (a.effectiveTo && a.effectiveTo.getTime() < now.getTime()) return false;
    return toScaled(a.minQuantity, 4) <= qtyScaled;
  });

  const variantMatch = params.variantId
    ? eligible.find((a) => a.variantId === params.variantId)
    : undefined;
  const productMatch = eligible.find((a) => a.variantId === null);
  const chosen = variantMatch ?? productMatch ?? null;

  let appliedRuleSource:
    "customer_variant_agreement" | "customer_product_agreement" | "standard_price" =
    "standard_price";
  let effectiveUnitScaled = basePriceScaled;

  if (chosen) {
    appliedRuleSource = variantMatch ? "customer_variant_agreement" : "customer_product_agreement";

    if (chosen.pricingMode === "fixed_price" && chosen.unitPriceInr) {
      effectiveUnitScaled = toScaled(chosen.unitPriceInr, 4);
    } else if (chosen.pricingMode === "percentage_discount" && chosen.discountValue) {
      const pctScaled = toScaled(chosen.discountValue, 4); // 10% = 100000
      const discount = (basePriceScaled * pctScaled) / BigInt(1_000_000);
      effectiveUnitScaled = basePriceScaled - discount;
    } else if (chosen.pricingMode === "fixed_discount" && chosen.discountValue) {
      effectiveUnitScaled = basePriceScaled - toScaled(chosen.discountValue, 4);
    }
    if (effectiveUnitScaled < BigInt(0)) {
      effectiveUnitScaled = BigInt(0);
    }
  }

  // unitPrice (4dp) -> 2dp paise string for calculateTaxBreakdown
  const unitPrice2 = formatScaled2(effectiveUnitScaled / BigInt(100));

  const taxBreakdown = calculateTaxBreakdown({
    unitPrice: unitPrice2,
    quantity: params.quantity,
    taxRatePercent: params.gstRatePercent ?? "18.00",
    taxInclusive: false,
  });

  return {
    appliedRuleSource,
    appliedAgreementId: chosen?.id ?? null,
    effectiveUnitPriceInr: unitPrice2,
    taxableAmountInr: taxBreakdown.taxableValue,
    taxAmountInr: taxBreakdown.taxAmount,
    estimatedTotalInr: taxBreakdown.totalAmount,
  };
}
