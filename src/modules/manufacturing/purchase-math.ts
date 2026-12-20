import { validateGstinFormat, validateIndianPinCode } from "@/modules/manufacturing/crm-math";

export { validateGstinFormat, validateIndianPinCode };

export function validateGstin(rawGstin: string): {
  valid: boolean;
  error?: string;
  normalized: string;
  stateCode: string | null;
} {
  const res = validateGstinFormat(rawGstin);
  if (!res.validFormat) {
    return { ...res, valid: false, error: "GSTIN must match the 15-character Indian GST format." };
  }
  if (!res.checksumValid) {
    return { ...res, valid: false, error: "GSTIN checksum digit is invalid." };
  }
  return { ...res, valid: true };
}

const TEN_THOUSAND = BigInt(10000);
const ONE_HUNDRED = BigInt(100);
const FIVE_THOUSAND = BigInt(5000);

function roundHalfUpDiv(numerator: bigint, denominator: bigint): bigint {
  if (denominator <= BigInt(0)) {
    throw new Error("Denominator must be positive.");
  }
  if (numerator >= BigInt(0)) {
    return (numerator + denominator / BigInt(2)) / denominator;
  }
  return -((-numerator + denominator / BigInt(2)) / denominator);
}

export function parseScaledDecimal(input: string | number, scale: number): bigint {
  const raw = typeof input === "number" ? input.toString() : input.trim();
  if (!/^-?\d+(?:\.\d+)?$/.test(raw)) {
    throw new Error(`Invalid decimal value: "${raw}"`);
  }
  const negative = raw.startsWith("-");
  const unsigned = negative ? raw.slice(1) : raw;
  const [intPart = "0", fracPart = ""] = unsigned.split(".");
  const paddedFrac = fracPart.padEnd(scale, "0").slice(0, scale);
  const combined = BigInt(intPart + paddedFrac);
  return negative ? -combined : combined;
}

export function formatScaledDecimal(value: bigint, scale: number): string {
  const negative = value < BigInt(0);
  const abs = negative ? -value : value;
  const factor = BigInt(10) ** BigInt(scale);
  const intPart = abs / factor;
  const fracPart = (abs % factor).toString().padStart(scale, "0");
  return `${negative ? "-" : ""}${intPart.toString()}.${fracPart}`;
}

export interface PoLineInput {
  quantity: string | number;
  unitPrice: string | number;
  discountPercent?: string | number;
  taxRatePercent?: string | number;
}

export interface PoLineComputed {
  lineSubtotal: string;
  lineDiscountAmount: string;
  lineTaxAmount: string;
  lineTotal: string;
}

export function computePoLineAmounts(input: PoLineInput): PoLineComputed {
  const qty4 = parseScaledDecimal(input.quantity, 4);
  const price4 = parseScaledDecimal(input.unitPrice, 4);
  const disc3 = parseScaledDecimal(input.discountPercent ?? "0", 3);
  const tax3 = parseScaledDecimal(input.taxRatePercent ?? "0", 3);

  // gross in scale 8 -> convert to paise (scale 2)
  const gross8 = qty4 * price4;
  const grossPaise = roundHalfUpDiv(gross8, BigInt(1000000));

  // discount = grossPaise * disc3 / (100 * 1000)
  const discountPaise = roundHalfUpDiv(grossPaise * disc3, BigInt(100000));
  const taxablePaise = grossPaise - discountPaise;
  const taxPaise = roundHalfUpDiv(taxablePaise * tax3, BigInt(100000));
  const totalPaise = taxablePaise + taxPaise;

  return {
    lineSubtotal: formatScaledDecimal(grossPaise, 2),
    lineDiscountAmount: formatScaledDecimal(discountPaise, 2),
    lineTaxAmount: formatScaledDecimal(taxPaise, 2),
    lineTotal: formatScaledDecimal(totalPaise, 2),
  };
}

export interface PoTotalsComputed {
  subtotalAmount: string;
  discountTotal: string;
  taxTotal: string;
  grandTotal: string;
}

export function computePoTotals(
  lines: readonly PoLineComputed[],
  freightCharges: string | number = "0",
  otherCharges: string | number = "0"
): PoTotalsComputed {
  let sub = BigInt(0);
  let disc = BigInt(0);
  let tax = BigInt(0);

  for (const line of lines) {
    sub += parseScaledDecimal(line.lineSubtotal, 2);
    disc += parseScaledDecimal(line.lineDiscountAmount, 2);
    tax += parseScaledDecimal(line.lineTaxAmount, 2);
  }

  const freight = parseScaledDecimal(freightCharges, 2);
  const other = parseScaledDecimal(otherCharges, 2);
  const grand = sub - disc + tax + freight + other;

  return {
    subtotalAmount: formatScaledDecimal(sub, 2),
    discountTotal: formatScaledDecimal(disc, 2),
    taxTotal: formatScaledDecimal(tax, 2),
    grandTotal: formatScaledDecimal(grand, 2),
  };
}

export function computeNormalizedBaseUnitCost(params: {
  unitPrice: string | number;
  discountPercent?: string | number;
  conversionToBase: string | number;
}): string {
  const price4 = parseScaledDecimal(params.unitPrice, 4);
  const disc3 = parseScaledDecimal(params.discountPercent ?? "0", 3);
  const conv6 = parseScaledDecimal(params.conversionToBase, 6);

  if (conv6 <= BigInt(0)) {
    throw new Error("Conversion factor to base unit must be greater than 0.");
  }

  // netPrice4 = price4 * (100000 - disc3) / 100000
  const netPrice4 = roundHalfUpDiv(price4 * (BigInt(100000) - disc3), BigInt(100000));
  // baseUnitCost4 = netPrice4 * 10^6 / conv6
  const baseUnitCost4 = roundHalfUpDiv(netPrice4 * BigInt(1000000), conv6);
  return formatScaledDecimal(baseUnitCost4, 4);
}

export interface ThreeWayMatchInput {
  orderedQty: string | number;
  receivedAcceptedQty: string | number;
  returnedQty: string | number;
  alreadyBilledQty: string | number;
  invoiceBilledQty: string | number;
  poUnitPrice: string | number;
  invoiceUnitPrice: string | number;
  poLineTaxAmount: string | number;
  invoiceLineTaxAmount: string | number;
}

export interface ThreeWayMatchResult {
  matchStatus: "matched" | "quantity_mismatch" | "price_mismatch" | "tax_mismatch" | "over_billed";
  reasons: string[];
  priceVariancePaise: string;
  taxVariancePaise: string;
}

export function evaluateThreeWayMatch(input: ThreeWayMatchInput): ThreeWayMatchResult {
  const ordered4 = parseScaledDecimal(input.orderedQty, 4);
  const accepted4 = parseScaledDecimal(input.receivedAcceptedQty, 4);
  const returned4 = parseScaledDecimal(input.returnedQty, 4);
  const alreadyBilled4 = parseScaledDecimal(input.alreadyBilledQty, 4);
  const invBilled4 = parseScaledDecimal(input.invoiceBilledQty, 4);

  const poPrice4 = parseScaledDecimal(input.poUnitPrice, 4);
  const invPrice4 = parseScaledDecimal(input.invoiceUnitPrice, 4);
  const poTax2 = parseScaledDecimal(input.poLineTaxAmount, 2);
  const invTax2 = parseScaledDecimal(input.invoiceLineTaxAmount, 2);

  const netAccepted4 = accepted4 - returned4;
  const cumulativeBilled4 = alreadyBilled4 + invBilled4;
  const reasons: string[] = [];
  let matchStatus: ThreeWayMatchResult["matchStatus"] = "matched";

  if (cumulativeBilled4 > ordered4 || cumulativeBilled4 > netAccepted4) {
    matchStatus = "over_billed";
    reasons.push(
      `Cumulative billed quantity (${formatScaledDecimal(cumulativeBilled4, 4)}) exceeds net accepted GRN quantity (${formatScaledDecimal(netAccepted4, 4)}) or ordered quantity (${formatScaledDecimal(ordered4, 4)}).`
    );
  } else if (invBilled4 > netAccepted4) {
    matchStatus = "quantity_mismatch";
    reasons.push("Billed quantity does not match accepted receipt quantity.");
  }

  // Compare unit price tolerance (allow 0.01 difference = 100 in scale 4)
  const priceDiff4 = invPrice4 > poPrice4 ? invPrice4 - poPrice4 : poPrice4 - invPrice4;
  if (priceDiff4 > BigInt(100)) {
    if (matchStatus === "matched") {
      matchStatus = "price_mismatch";
    }
    reasons.push(
      `Invoice unit price (${formatScaledDecimal(invPrice4, 4)}) differs from PO unit price (${formatScaledDecimal(poPrice4, 4)}).`
    );
  }

  // Proportional expected tax based on billed ratio
  const expectedTax2 =
    ordered4 > BigInt(0) ? roundHalfUpDiv(poTax2 * invBilled4, ordered4) : BigInt(0);
  const taxDiff2 = invTax2 > expectedTax2 ? invTax2 - expectedTax2 : expectedTax2 - invTax2;
  if (taxDiff2 > BigInt(100)) {
    if (matchStatus === "matched") {
      matchStatus = "tax_mismatch";
    }
    reasons.push(
      `Invoice tax (${formatScaledDecimal(invTax2, 2)}) differs from expected proportional PO tax (${formatScaledDecimal(expectedTax2, 2)}).`
    );
  }

  const priceVariancePaise = roundHalfUpDiv((invPrice4 - poPrice4) * invBilled4, BigInt(1000000));
  const taxVariancePaise = invTax2 - expectedTax2;

  return {
    matchStatus,
    reasons,
    priceVariancePaise: formatScaledDecimal(priceVariancePaise, 2),
    taxVariancePaise: formatScaledDecimal(taxVariancePaise, 2),
  };
}

export function getIndianFiscalYearLabel(date: Date = new Date()): string {
  const year = date.getUTCFullYear();
  const month = date.getUTCMonth() + 1;
  const startYear = month >= 4 ? year : year - 1;
  const endShort = ((startYear + 1) % 100).toString().padStart(2, "0");
  return `${startYear}-${endShort}`;
}

export function buildSequenceCode(prefix: string, seq: number, width = 6): string {
  return `${prefix}-${seq.toString().padStart(width, "0")}`;
}

export function buildPoNumber(seq: number, date: Date = new Date()): string {
  return `PO-${getIndianFiscalYearLabel(date)}-${seq.toString().padStart(6, "0")}`;
}

export function isPoDeliveryOverdue(
  expectedDeliveryDate: string,
  status: string,
  now: Date = new Date()
): boolean {
  const openStatuses = new Set(["approved", "sent", "acknowledged", "partially_received"]);
  if (!openStatuses.has(status)) {
    return false;
  }
  const todayIso = now.toISOString().slice(0, 10);
  return expectedDeliveryDate < todayIso;
}

export { TEN_THOUSAND, ONE_HUNDRED, FIVE_THOUSAND };
