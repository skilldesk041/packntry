/**
 * Exact decimal arithmetic helpers for Packntry Product Master (quantities, pricing, GST).
 * Avoids IEEE-754 floating-point drift by scaling decimal strings into BigInt integer units.
 */

const ZERO = BigInt(0);
const ONE = BigInt(1);
const TWO = BigInt(2);
const TEN = BigInt(10);
const SCALE_6 = BigInt(1_000_000);
const PCT_SCALE_4 = BigInt(10_000);
const RATE_SCALE_5 = BigInt(100_000);

function parseScaledBigInt(decimalStr: string, scaleDecimals: number): bigint {
  const trimmed = decimalStr.trim();
  const negative = trimmed.startsWith("-");
  const unsigned = negative ? trimmed.slice(1) : trimmed;
  const [intPart = "0", fracPart = ""] = unsigned.split(".");
  const paddedFrac = fracPart.padEnd(scaleDecimals, "0").slice(0, scaleDecimals);
  const combined = BigInt(`${intPart || "0"}${paddedFrac}`);
  return negative ? -combined : combined;
}

function formatScaledBigInt(value: bigint, scaleDecimals: number): string {
  const negative = value < ZERO;
  const abs = negative ? -value : value;
  const str = abs.toString().padStart(scaleDecimals + 1, "0");
  if (scaleDecimals === 0) {
    return `${negative ? "-" : ""}${str}`;
  }
  const intPart = str.slice(0, str.length - scaleDecimals);
  const fracPart = str.slice(str.length - scaleDecimals);
  return `${negative ? "-" : ""}${intPart}.${fracPart}`;
}

function divideRoundHalfUp(numerator: bigint, denominator: bigint): bigint {
  if (denominator === ZERO) return ZERO;
  const negative = numerator < ZERO !== denominator < ZERO;
  const num = numerator < ZERO ? -numerator : numerator;
  const den = denominator < ZERO ? -denominator : denominator;
  const quotient = num / den;
  const remainder = num % den;
  const rounded = remainder * TWO >= den ? quotient + ONE : quotient;
  return negative ? -rounded : rounded;
}

export function convertToBaseQuantity(params: {
  quantity: string;
  conversionFactor: string;
  allowFractional: boolean;
  decimalPlaces?: number;
}): string {
  const qty6 = parseScaledBigInt(params.quantity, 6);
  const factor6 = parseScaledBigInt(params.conversionFactor, 6);
  if (qty6 <= ZERO || factor6 <= ZERO) {
    throw new Error("Quantity and conversion factor must be positive.");
  }

  const product12 = qty6 * factor6;
  const decimals = params.allowFractional ? Math.min(6, Math.max(0, params.decimalPlaces ?? 2)) : 0;
  const divisor = TEN ** BigInt(12 - decimals);
  const remainder = product12 % divisor;

  if (!params.allowFractional && remainder !== ZERO) {
    throw new Error("Quantity conversion produces fractional base units for an indivisible item.");
  }

  const rounded = divideRoundHalfUp(product12, divisor);
  return formatScaledBigInt(rounded, decimals);
}

export function calculatePricingPreview(params: {
  sellingPrice: string | null | undefined;
  referenceCost: string | null | undefined;
}): {
  grossProfitPerUnit: string | null;
  grossMarginPercent: string | null;
  markupPercent: string | null;
} {
  if (!params.sellingPrice || !params.referenceCost) {
    return { grossProfitPerUnit: null, grossMarginPercent: null, markupPercent: null };
  }

  const sell2 = parseScaledBigInt(params.sellingPrice, 2);
  const cost2 = parseScaledBigInt(params.referenceCost, 2);
  const profit2 = sell2 - cost2;

  const grossMarginPercent =
    sell2 > ZERO ? formatScaledBigInt(divideRoundHalfUp(profit2 * PCT_SCALE_4, sell2), 2) : null;

  const markupPercent =
    cost2 > ZERO ? formatScaledBigInt(divideRoundHalfUp(profit2 * PCT_SCALE_4, cost2), 2) : null;

  return {
    grossProfitPerUnit: formatScaledBigInt(profit2, 2),
    grossMarginPercent,
    markupPercent,
  };
}

export function calculateTaxBreakdown(params: {
  unitPrice: string;
  quantity: string;
  taxRatePercent: string;
  taxInclusive: boolean;
}): {
  taxableValue: string;
  taxAmount: string;
  totalAmount: string;
} {
  const unitPrice2 = parseScaledBigInt(params.unitPrice, 2);
  const qty6 = parseScaledBigInt(params.quantity, 6);
  const rate3 = parseScaledBigInt(params.taxRatePercent, 3);

  const grossLine2 = divideRoundHalfUp(unitPrice2 * qty6, SCALE_6);

  if (params.taxInclusive) {
    const divisor = RATE_SCALE_5 + rate3;
    const taxable2 = divideRoundHalfUp(grossLine2 * RATE_SCALE_5, divisor);
    const tax2 = grossLine2 - taxable2;
    return {
      taxableValue: formatScaledBigInt(taxable2, 2),
      taxAmount: formatScaledBigInt(tax2, 2),
      totalAmount: formatScaledBigInt(grossLine2, 2),
    };
  }

  const tax2 = divideRoundHalfUp(grossLine2 * rate3, RATE_SCALE_5);
  const total2 = grossLine2 + tax2;
  return {
    taxableValue: formatScaledBigInt(grossLine2, 2),
    taxAmount: formatScaledBigInt(tax2, 2),
    totalAmount: formatScaledBigInt(total2, 2),
  };
}

/**
 * Neutralizes spreadsheet formula injection (=, +, -, @, tab, CR) on CSV export.
 */
export function sanitizeCsvCell(value: string | number | boolean | null | undefined): string {
  if (value === null || value === undefined) return "";
  const str = String(value);
  const needsPrefix = /^[=+\-@\t\r]/.test(str);
  const safe = needsPrefix ? `'${str}` : str;
  if (/[",\n\r]/.test(safe)) {
    return `"${safe.replace(/"/g, '""')}"`;
  }
  return safe;
}
