import crypto from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  calculateCommissionAndRevenue,
  calculateGatewayNetSettlement,
  calculateGstBreakdown,
  calculatePnlSummary,
  calculateSettlementPayable,
  validateBalancedJournalLines,
  validateRefundLimit,
  verifyRazorpayWebhookSignature,
} from "@/modules/manufacturing/finance-math";
import { PERMISSION_CODES, ROLE_CODES, ROLE_PERMISSION_MATRIX } from "@/server/auth/constants";
import {
  createExpenseSchema,
  createInvoiceSchema,
  createJournalEntrySchema,
  createRefundRequestSchema,
  createSettlementSchema,
} from "@/validations/finance";

describe("Phase 15 Finance, GST, Razorpay & Settlement Math", () => {
  it("validates balanced double-entry journal lines and rejects imbalanced entries", () => {
    const ok = validateBalancedJournalLines([
      { accountId: "acc-1", debitAmount: "1250.50", creditAmount: "0.00" },
      { accountId: "acc-2", debitAmount: "0.00", creditAmount: "1250.50" },
    ]);
    expect(ok.balanced).toBe(true);
    expect(ok.totalDebit).toBe("1250.50");
    expect(ok.totalCredit).toBe("1250.50");

    const unbalanced = validateBalancedJournalLines([
      { accountId: "acc-1", debitAmount: "100.00", creditAmount: "0.00" },
      { accountId: "acc-2", debitAmount: "0.00", creditAmount: "99.99" },
    ]);
    expect(unbalanced.balanced).toBe(false);
    expect(unbalanced.difference).toBe("0.01");

    const bothSides = validateBalancedJournalLines([
      { accountId: "acc-1", debitAmount: "50.00", creditAmount: "50.00" },
      { accountId: "acc-2", debitAmount: "0.00", creditAmount: "0.00" },
    ]);
    expect(bothSides.balanced).toBe(false);
  });

  it("computes intra-state CGST+SGST and inter-state IGST accurately", () => {
    const intra = calculateGstBreakdown({
      quantity: "10",
      unitPrice: "100.00",
      discountAmount: "50.00",
      gstRatePercent: "18.00",
      sellerStateCode: "27",
      buyerStateCode: "27",
      taxTreatment: "taxable",
    });
    expect(intra.isInterState).toBe(false);
    expect(intra.taxableValue).toBe("950.00");
    expect(intra.cgstAmount).toBe("85.50");
    expect(intra.sgstAmount).toBe("85.50");
    expect(intra.igstAmount).toBe("0.00");
    expect(intra.lineTotal).toBe("1121.00");

    const inter = calculateGstBreakdown({
      quantity: "10",
      unitPrice: "100.00",
      discountAmount: "50.00",
      gstRatePercent: "18.00",
      sellerStateCode: "27",
      buyerStateCode: "29",
      taxTreatment: "taxable",
    });
    expect(inter.isInterState).toBe(true);
    expect(inter.cgstAmount).toBe("0.00");
    expect(inter.sgstAmount).toBe("0.00");
    expect(inter.igstAmount).toBe("171.00");
    expect(inter.lineTotal).toBe("1121.00");

    const exempt = calculateGstBreakdown({
      quantity: "5",
      unitPrice: "200.00",
      gstRatePercent: "18.00",
      sellerStateCode: "27",
      buyerStateCode: "29",
      taxTreatment: "exempt",
    });
    expect(exempt.totalTax).toBe("0.00");
    expect(exempt.lineTotal).toBe("1000.00");
  });

  it("verifies Razorpay HMAC-SHA256 webhook signatures and gateway net settlement", () => {
    const payload = JSON.stringify({ event: "payment.captured", payload: { id: "pay_123" } });
    const secret = "rzp_test_webhook_secret";
    const sig = crypto.createHmac("sha256", secret).update(payload).digest("hex");

    expect(verifyRazorpayWebhookSignature(payload, sig, secret)).toBe(true);
    expect(verifyRazorpayWebhookSignature(payload, "deadbeef", secret)).toBe(false);

    const net = calculateGatewayNetSettlement({
      grossAmount: "10000.00",
      gatewayFeeAmount: "200.00",
      gatewayGstAmount: "36.00",
      tdsAmount: "0.00",
    });
    expect(net.totalDeductions).toBe("236.00");
    expect(net.netSettlementAmount).toBe("9764.00");
  });

  it("enforces Seller-of-Record revenue recognition and commission calculations", () => {
    const thirdParty = calculateCommissionAndRevenue({
      grossOrderAmount: "11800.00",
      taxAmount: "1800.00",
      commissionBase: "net_of_tax",
      commissionType: "percentage",
      commissionRatePercent: "10.00",
      sellerOfRecord: "third_party_manufacturer",
    });
    expect(thirdParty.baseAmount).toBe("10000.00");
    expect(thirdParty.commissionAmount).toBe("1000.00");
    expect(thirdParty.platformRecognizedRevenue).toBe("1000.00");
    expect(thirdParty.manufacturerNetPayable).toBe("10800.00");

    const own = calculateCommissionAndRevenue({
      grossOrderAmount: "11800.00",
      taxAmount: "1800.00",
      commissionBase: "net_of_tax",
      commissionType: "percentage",
      commissionRatePercent: "10.00",
      sellerOfRecord: "packntry_own",
    });
    expect(own.platformRecognizedRevenue).toBe("10000.00");
    expect(own.manufacturerNetPayable).toBe("0.00");
  });

  it("computes manufacturer settlement payable, refund limits, and P&L", () => {
    const stl = calculateSettlementPayable({
      grossSalesAmount: "50000.00",
      commissionAmount: "5000.00",
      shippingDeduction: "1200.00",
      refundDeduction: "800.00",
      tdsDeduction: "500.00",
      adjustmentAmount: "200.00",
    });
    expect(stl.netPayableAmount).toBe("42700.00");
    expect(stl.isPositive).toBe(true);

    const refOk = validateRefundLimit({
      originalPaidAmount: "1000.00",
      alreadyRefundedAmount: "400.00",
      requestedRefundAmount: "600.00",
    });
    expect(refOk.allowed).toBe(true);
    expect(refOk.remainingRefundable).toBe("0.00");

    const refOver = validateRefundLimit({
      originalPaidAmount: "1000.00",
      alreadyRefundedAmount: "400.00",
      requestedRefundAmount: "600.01",
    });
    expect(refOver.allowed).toBe(false);

    const pnl = calculatePnlSummary({
      grossSales: "100000.00",
      discounts: "5000.00",
      refunds: "2000.00",
      cogs: "60000.00",
      operatingExpenses: "15000.00",
    });
    expect(pnl.netSales).toBe("93000.00");
    expect(pnl.grossProfit).toBe("33000.00");
    expect(pnl.netProfit).toBe("18000.00");
  });

  it("validates Zod finance schemas and enforces RBAC boundaries", () => {
    expect(
      createJournalEntrySchema.safeParse({
        entryDate: "2026-12-20",
        description: "Test journal",
        lines: [
          {
            accountId: "00000000-0000-4000-8000-000000000001",
            debitAmount: "100.00",
            creditAmount: "0.00",
          },
          {
            accountId: "00000000-0000-4000-8000-000000000002",
            debitAmount: "0.00",
            creditAmount: "100.00",
          },
        ],
      }).success
    ).toBe(true);

    expect(
      createInvoiceSchema.safeParse({
        buyerName: "Acme Traders",
        sellerStateCode: "27",
        buyerStateCode: "27",
        issueDate: "2026-12-20",
        lines: [
          {
            description: "Paper Cups",
            quantity: "100",
            unitPrice: "2.50",
            gstRatePercent: "18.00",
          },
        ],
      }).success
    ).toBe(true);

    expect(
      createSettlementSchema.safeParse({
        periodStart: "2026-12-01",
        periodEnd: "2026-12-07",
        grossSalesAmount: "10000.00",
      }).success
    ).toBe(true);

    expect(
      createExpenseSchema.safeParse({
        category: "electricity",
        vendorName: "MSEDCL",
        expenseDate: "2026-12-20",
        description: "Factory power bill",
        taxableAmount: "4500.00",
      }).success
    ).toBe(true);

    expect(
      createRefundRequestSchema.safeParse({
        refundMethod: "razorpay",
        amount: "250.00",
        reason: "Damaged goods",
      }).success
    ).toBe(true);

    expect(ROLE_PERMISSION_MATRIX[ROLE_CODES.FACTORY_OWNER]).toContain(
      PERMISSION_CODES.FINANCE_PERIODS_CLOSE
    );
    expect(ROLE_PERMISSION_MATRIX[ROLE_CODES.FACTORY_EMPLOYEE]).not.toContain(
      PERMISSION_CODES.FINANCE_SETTLEMENTS_PAY
    );
    expect(ROLE_PERMISSION_MATRIX[ROLE_CODES.CUSTOMER_RETAIL]).not.toContain(
      PERMISSION_CODES.FINANCE_VIEW
    );
  });
});
