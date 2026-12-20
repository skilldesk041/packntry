import crypto from "node:crypto";
import { formatScaledDecimal, parseScaledDecimal } from "./purchase-math";

export interface JournalLineInput {
  accountId: string;
  debitAmount: string;
  creditAmount: string;
  description?: string | null;
}

export interface BalancedJournalResult {
  balanced: boolean;
  totalDebit: string;
  totalCredit: string;
  difference: string;
  lineCount: number;
  error?: string;
}

/**
 * Validates double-entry journal lines using exact 2-decimal BigInt arithmetic.
 */
export function validateBalancedJournalLines(lines: JournalLineInput[]): BalancedJournalResult {
  if (lines.length < 2) {
    return {
      balanced: false,
      totalDebit: "0.00",
      totalCredit: "0.00",
      difference: "0.00",
      lineCount: lines.length,
      error: "A journal entry requires at least 2 balanced lines.",
    };
  }

  let totalDebit = BigInt(0);
  let totalCredit = BigInt(0);

  for (const line of lines) {
    const debit = parseScaledDecimal(line.debitAmount || "0", 2);
    const credit = parseScaledDecimal(line.creditAmount || "0", 2);

    if (debit < BigInt(0) || credit < BigInt(0)) {
      return {
        balanced: false,
        totalDebit: formatScaledDecimal(totalDebit, 2),
        totalCredit: formatScaledDecimal(totalCredit, 2),
        difference: "0.00",
        lineCount: lines.length,
        error: "Journal line amounts cannot be negative.",
      };
    }

    if (debit > BigInt(0) && credit > BigInt(0)) {
      return {
        balanced: false,
        totalDebit: formatScaledDecimal(totalDebit, 2),
        totalCredit: formatScaledDecimal(totalCredit, 2),
        difference: "0.00",
        lineCount: lines.length,
        error: "A single journal line cannot have both debit and credit amounts.",
      };
    }

    if (debit === BigInt(0) && credit === BigInt(0)) {
      return {
        balanced: false,
        totalDebit: formatScaledDecimal(totalDebit, 2),
        totalCredit: formatScaledDecimal(totalCredit, 2),
        difference: "0.00",
        lineCount: lines.length,
        error: "Each journal line must have a non-zero debit or credit amount.",
      };
    }

    totalDebit += debit;
    totalCredit += credit;
  }

  if (totalDebit === BigInt(0)) {
    return {
      balanced: false,
      totalDebit: "0.00",
      totalCredit: "0.00",
      difference: "0.00",
      lineCount: lines.length,
      error: "Total journal debit/credit must be greater than zero.",
    };
  }

  const diff = totalDebit >= totalCredit ? totalDebit - totalCredit : totalCredit - totalDebit;
  const balanced = totalDebit === totalCredit;

  return {
    balanced,
    totalDebit: formatScaledDecimal(totalDebit, 2),
    totalCredit: formatScaledDecimal(totalCredit, 2),
    difference: formatScaledDecimal(diff, 2),
    lineCount: lines.length,
    error: balanced ? undefined : "Total debits must equal total credits.",
  };
}

export interface GstCalculationInput {
  quantity: string;
  unitPrice: string;
  discountAmount?: string;
  gstRatePercent: string;
  sellerStateCode?: string | null;
  buyerStateCode?: string | null;
  taxTreatment?: "taxable" | "exempt" | "zero_rated";
}

export interface GstCalculationResult {
  grossAmount: string;
  discountAmount: string;
  taxableValue: string;
  cgstRate: string;
  sgstRate: string;
  igstRate: string;
  cgstAmount: string;
  sgstAmount: string;
  igstAmount: string;
  totalTax: string;
  lineTotal: string;
  isInterState: boolean;
}

/**
 * Calculates Indian GST (CGST + SGST for intra-state, IGST for inter-state) using exact BigInt arithmetic.
 */
export function calculateGstBreakdown(input: GstCalculationInput): GstCalculationResult {
  const qtyScaled4 = parseScaledDecimal(input.quantity || "0", 4);
  const priceScaled2 = parseScaledDecimal(input.unitPrice || "0", 2);
  const discountScaled2 = parseScaledDecimal(input.discountAmount || "0", 2);
  const rateScaled2 = parseScaledDecimal(input.gstRatePercent || "0", 2);

  const rawGross = qtyScaled4 * priceScaled2;
  const grossScaled2 = (rawGross + BigInt(5000)) / BigInt(10000);
  const taxableScaled2 =
    grossScaled2 > discountScaled2 ? grossScaled2 - discountScaled2 : BigInt(0);

  const sellerState = (input.sellerStateCode ?? "").trim().toUpperCase();
  const buyerState = (input.buyerStateCode ?? "").trim().toUpperCase();
  const isInterState = Boolean(sellerState && buyerState && sellerState !== buyerState);

  const treatment = input.taxTreatment ?? "taxable";
  if (treatment !== "taxable" || rateScaled2 <= BigInt(0) || taxableScaled2 === BigInt(0)) {
    return {
      grossAmount: formatScaledDecimal(grossScaled2, 2),
      discountAmount: formatScaledDecimal(discountScaled2, 2),
      taxableValue: formatScaledDecimal(taxableScaled2, 2),
      cgstRate: "0.00",
      sgstRate: "0.00",
      igstRate: "0.00",
      cgstAmount: "0.00",
      sgstAmount: "0.00",
      igstAmount: "0.00",
      totalTax: "0.00",
      lineTotal: formatScaledDecimal(taxableScaled2, 2),
      isInterState,
    };
  }

  const totalTaxScaled2 = (taxableScaled2 * rateScaled2 + BigInt(5000)) / BigInt(10000);
  let cgstAmount = BigInt(0);
  let sgstAmount = BigInt(0);
  let igstAmount = BigInt(0);
  let cgstRate = BigInt(0);
  let sgstRate = BigInt(0);
  let igstRate = BigInt(0);

  if (isInterState) {
    igstAmount = totalTaxScaled2;
    igstRate = rateScaled2;
  } else {
    cgstAmount = totalTaxScaled2 / BigInt(2);
    sgstAmount = totalTaxScaled2 - cgstAmount;
    cgstRate = rateScaled2 / BigInt(2);
    sgstRate = rateScaled2 - cgstRate;
  }

  const lineTotalScaled2 = taxableScaled2 + totalTaxScaled2;

  return {
    grossAmount: formatScaledDecimal(grossScaled2, 2),
    discountAmount: formatScaledDecimal(discountScaled2, 2),
    taxableValue: formatScaledDecimal(taxableScaled2, 2),
    cgstRate: formatScaledDecimal(cgstRate, 2),
    sgstRate: formatScaledDecimal(sgstRate, 2),
    igstRate: formatScaledDecimal(igstRate, 2),
    cgstAmount: formatScaledDecimal(cgstAmount, 2),
    sgstAmount: formatScaledDecimal(sgstAmount, 2),
    igstAmount: formatScaledDecimal(igstAmount, 2),
    totalTax: formatScaledDecimal(totalTaxScaled2, 2),
    lineTotal: formatScaledDecimal(lineTotalScaled2, 2),
    isInterState,
  };
}

/**
 * Verifies Razorpay HMAC-SHA256 webhook signature using constant-time comparison.
 */
export function verifyRazorpayWebhookSignature(
  payload: string,
  signature: string,
  secret: string
): boolean {
  if (!payload || !signature || !secret) return false;
  const expected = crypto.createHmac("sha256", secret).update(payload).digest("hex");
  const expectedBuf = Buffer.from(expected, "utf8");
  const signatureBuf = Buffer.from(signature.trim(), "utf8");
  if (expectedBuf.length !== signatureBuf.length) return false;
  return crypto.timingSafeEqual(expectedBuf, signatureBuf);
}

/**
 * Calculates net settlement received from payment gateway after fees, GST on fees, and TDS.
 */
export function calculateGatewayNetSettlement(params: {
  grossAmount: string;
  gatewayFeeAmount: string;
  gatewayGstAmount: string;
  tdsAmount?: string;
}): {
  grossAmount: string;
  totalDeductions: string;
  netSettlementAmount: string;
} {
  const gross = parseScaledDecimal(params.grossAmount || "0", 2);
  const fee = parseScaledDecimal(params.gatewayFeeAmount || "0", 2);
  const feeGst = parseScaledDecimal(params.gatewayGstAmount || "0", 2);
  const tds = parseScaledDecimal(params.tdsAmount || "0", 2);
  const deductions = fee + feeGst + tds;
  const net = gross > deductions ? gross - deductions : BigInt(0);

  return {
    grossAmount: formatScaledDecimal(gross, 2),
    totalDeductions: formatScaledDecimal(deductions, 2),
    netSettlementAmount: formatScaledDecimal(net, 2),
  };
}

/**
 * Calculates platform commission and Seller-of-Record revenue recognition.
 * Third-party manufacturer GMV is NOT recognized as PacknTry revenue; only commission is.
 */
export function calculateCommissionAndRevenue(params: {
  grossOrderAmount: string;
  taxAmount: string;
  commissionBase: "gross" | "net_of_tax";
  commissionType: "percentage" | "fixed_per_order";
  commissionRatePercent: string;
  fixedAmount?: string;
  sellerOfRecord: "packntry_own" | "third_party_manufacturer";
}): {
  baseAmount: string;
  commissionAmount: string;
  platformRecognizedRevenue: string;
  manufacturerNetPayable: string;
} {
  const gross = parseScaledDecimal(params.grossOrderAmount || "0", 2);
  const tax = parseScaledDecimal(params.taxAmount || "0", 2);
  const base =
    params.commissionBase === "net_of_tax" ? (gross > tax ? gross - tax : BigInt(0)) : gross;

  let commission = BigInt(0);
  if (params.commissionType === "fixed_per_order") {
    commission = parseScaledDecimal(params.fixedAmount || "0", 2);
  } else {
    const rate = parseScaledDecimal(params.commissionRatePercent || "0", 2);
    commission = (base * rate + BigInt(5000)) / BigInt(10000);
  }

  if (commission > gross) {
    commission = gross;
  }

  const platformRevenue = params.sellerOfRecord === "packntry_own" ? base : commission;
  const manufacturerNet =
    params.sellerOfRecord === "packntry_own"
      ? BigInt(0)
      : gross > commission
        ? gross - commission
        : BigInt(0);

  return {
    baseAmount: formatScaledDecimal(base, 2),
    commissionAmount: formatScaledDecimal(commission, 2),
    platformRecognizedRevenue: formatScaledDecimal(platformRevenue, 2),
    manufacturerNetPayable: formatScaledDecimal(manufacturerNet, 2),
  };
}

/**
 * Calculates net payable amount for a manufacturer settlement cycle.
 */
export function calculateSettlementPayable(params: {
  grossSalesAmount: string;
  commissionAmount: string;
  shippingDeduction?: string;
  refundDeduction?: string;
  tdsDeduction?: string;
  adjustmentAmount?: string;
}): {
  netPayableAmount: string;
  isPositive: boolean;
} {
  const gross = parseScaledDecimal(params.grossSalesAmount || "0", 2);
  const commission = parseScaledDecimal(params.commissionAmount || "0", 2);
  const shipping = parseScaledDecimal(params.shippingDeduction || "0", 2);
  const refund = parseScaledDecimal(params.refundDeduction || "0", 2);
  const tds = parseScaledDecimal(params.tdsDeduction || "0", 2);
  const adjustment = parseScaledDecimal(params.adjustmentAmount || "0", 2);

  const net = gross - commission - shipping - refund - tds + adjustment;
  return {
    netPayableAmount: formatScaledDecimal(net, 2),
    isPositive: net > BigInt(0),
  };
}

/**
 * Enforces refund limits against original captured payment and prior refunds.
 */
export function validateRefundLimit(params: {
  originalPaidAmount: string;
  alreadyRefundedAmount: string;
  requestedRefundAmount: string;
}): {
  allowed: boolean;
  remainingRefundable: string;
  error?: string;
} {
  const paid = parseScaledDecimal(params.originalPaidAmount || "0", 2);
  const refunded = parseScaledDecimal(params.alreadyRefundedAmount || "0", 2);
  const requested = parseScaledDecimal(params.requestedRefundAmount || "0", 2);

  const remaining = paid > refunded ? paid - refunded : BigInt(0);
  if (requested <= BigInt(0)) {
    return {
      allowed: false,
      remainingRefundable: formatScaledDecimal(remaining, 2),
      error: "Refund amount must be greater than zero.",
    };
  }
  if (requested > remaining) {
    return {
      allowed: false,
      remainingRefundable: formatScaledDecimal(remaining, 2),
      error: `Requested refund exceeds remaining refundable balance (${formatScaledDecimal(remaining, 2)}).`,
    };
  }

  return {
    allowed: true,
    remainingRefundable: formatScaledDecimal(remaining - requested, 2),
  };
}

/**
 * Computes Profit & Loss summary figures from aggregated ledger totals.
 */
export function calculatePnlSummary(params: {
  grossSales: string;
  discounts: string;
  refunds: string;
  cogs: string;
  operatingExpenses: string;
  otherIncome?: string;
  otherExpenses?: string;
}): {
  netSales: string;
  grossProfit: string;
  netProfit: string;
} {
  const grossSales = parseScaledDecimal(params.grossSales || "0", 2);
  const discounts = parseScaledDecimal(params.discounts || "0", 2);
  const refunds = parseScaledDecimal(params.refunds || "0", 2);
  const cogs = parseScaledDecimal(params.cogs || "0", 2);
  const opex = parseScaledDecimal(params.operatingExpenses || "0", 2);
  const otherInc = parseScaledDecimal(params.otherIncome || "0", 2);
  const otherExp = parseScaledDecimal(params.otherExpenses || "0", 2);

  const netSales = grossSales - discounts - refunds;
  const grossProfit = netSales - cogs;
  const netProfit = grossProfit - opex + otherInc - otherExp;

  return {
    netSales: formatScaledDecimal(netSales, 2),
    grossProfit: formatScaledDecimal(grossProfit, 2),
    netProfit: formatScaledDecimal(netProfit, 2),
  };
}
