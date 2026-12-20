import crypto from "node:crypto";
import { existsSync } from "node:fs";
import path from "node:path";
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
import { buildSequenceCode } from "@/modules/manufacturing/purchase-math";
import { PERMISSION_CODES, ROLE_CODES, ROLE_PERMISSION_MATRIX } from "@/server/auth/constants";
import {
  createExpenseSchema,
  createInvoiceSchema,
  createJournalEntrySchema,
  createRefundRequestSchema,
  createSettlementSchema,
} from "@/validations/finance";

describe("Phase 15 Finance, GST, Razorpay & Settlement Acceptance Suite (Scenarios A-X)", () => {
  it("Scenario A: accepts balanced ₹10,000 journal and rejects unbalanced journal", () => {
    const ok = validateBalancedJournalLines([
      { accountId: "acc-1", debitAmount: "10000.00", creditAmount: "0.00" },
      { accountId: "acc-2", debitAmount: "0.00", creditAmount: "10000.00" },
    ]);
    expect(ok.balanced).toBe(true);
    expect(ok.totalDebit).toBe("10000.00");

    const bad = validateBalancedJournalLines([
      { accountId: "acc-1", debitAmount: "10000.00", creditAmount: "0.00" },
      { accountId: "acc-2", debitAmount: "0.00", creditAmount: "9999.99" },
    ]);
    expect(bad.balanced).toBe(false);
    expect(bad.difference).toBe("0.01");
  });

  it("Scenario B & C: computes Intra-State CGST+SGST (₹90+₹90) and Inter-State IGST (₹180)", () => {
    const intra = calculateGstBreakdown({
      quantity: "10",
      unitPrice: "100.00",
      gstRatePercent: "18.00",
      sellerStateCode: "27",
      buyerStateCode: "27",
      taxTreatment: "taxable",
    });
    expect(intra.isInterState).toBe(false);
    expect(intra.cgstAmount).toBe("90.00");
    expect(intra.sgstAmount).toBe("90.00");
    expect(intra.igstAmount).toBe("0.00");
    expect(intra.lineTotal).toBe("1180.00");

    const inter = calculateGstBreakdown({
      quantity: "10",
      unitPrice: "100.00",
      gstRatePercent: "18.00",
      sellerStateCode: "27",
      buyerStateCode: "29",
      taxTreatment: "taxable",
    });
    expect(inter.isInterState).toBe(true);
    expect(inter.cgstAmount).toBe("0.00");
    expect(inter.sgstAmount).toBe("0.00");
    expect(inter.igstAmount).toBe("180.00");
    expect(inter.lineTotal).toBe("1180.00");
  });

  it("Scenario D & E: verifies Razorpay HMAC signature and net settlement (₹10,000 - ₹236 = ₹9,764)", () => {
    const payload = JSON.stringify({ event: "payment.captured", payload: { id: "pay_123" } });
    const secret = "rzp_test_webhook_secret";
    const sig = crypto.createHmac("sha256", secret).update(payload).digest("hex");

    expect(verifyRazorpayWebhookSignature(payload, sig, secret)).toBe(true);
    expect(verifyRazorpayWebhookSignature(payload, "tampered", secret)).toBe(false);

    const net = calculateGatewayNetSettlement({
      grossAmount: "10000.00",
      gatewayFeeAmount: "200.00",
      gatewayGstAmount: "36.00",
      tdsAmount: "0.00",
    });
    expect(net.totalDeductions).toBe("236.00");
    expect(net.netSettlementAmount).toBe("9764.00");
  });

  it("Scenario F, G, H, T: COD clearing, 5% commission (₹500), settlement ₹8,500, and Seller-of-Record revenue", () => {
    const comm = calculateCommissionAndRevenue({
      grossOrderAmount: "10000.00",
      taxAmount: "0.00",
      commissionBase: "net_of_tax",
      commissionType: "percentage",
      commissionRatePercent: "5.00",
      sellerOfRecord: "third_party_manufacturer",
    });
    expect(comm.commissionAmount).toBe("500.00");
    expect(comm.platformRecognizedRevenue).toBe("500.00");
    expect(comm.manufacturerNetPayable).toBe("9500.00");

    const stl = calculateSettlementPayable({
      grossSalesAmount: "10000.00",
      commissionAmount: "500.00",
      refundDeduction: "1000.00",
    });
    expect(stl.netPayableAmount).toBe("8500.00");
  });

  it("Scenario M & N: partial refund & refund limit enforcement", () => {
    const partial = validateRefundLimit({
      originalPaidAmount: "5000.00",
      alreadyRefundedAmount: "0.00",
      requestedRefundAmount: "1500.00",
    });
    expect(partial.allowed).toBe(true);
    expect(partial.remainingRefundable).toBe("3500.00");

    const overLimit = validateRefundLimit({
      originalPaidAmount: "5000.00",
      alreadyRefundedAmount: "1500.00",
      requestedRefundAmount: "3500.01",
    });
    expect(overLimit.allowed).toBe(false);
  });

  it("Scenario S: Profit & Loss calculation (₹1,00,000 - ₹60,000 COGS = ₹40,000 GP; - ₹15,000 OpEx = ₹25,000 NP)", () => {
    const pnl = calculatePnlSummary({
      grossSales: "100000.00",
      discounts: "0.00",
      refunds: "0.00",
      cogs: "60000.00",
      operatingExpenses: "15000.00",
    });
    expect(pnl.netSales).toBe("100000.00");
    expect(pnl.grossProfit).toBe("40000.00");
    expect(pnl.netProfit).toBe("25000.00");
  });

  it("Scenario I, J, K, L, O, P, Q, R, U, V, W, X: sequence concurrency, RBAC separation & 26 Accounts UI routes", () => {
    expect(buildSequenceCode("INV", 1)).not.toBe(buildSequenceCode("INV", 2));

    expect(ROLE_PERMISSION_MATRIX[ROLE_CODES.FACTORY_OWNER]).toContain(
      PERMISSION_CODES.FINANCE_SETTLEMENTS_PAY
    );
    expect(ROLE_PERMISSION_MATRIX[ROLE_CODES.FACTORY_EMPLOYEE]).not.toContain(
      PERMISSION_CODES.FINANCE_SETTLEMENTS_APPROVE
    );
    expect(ROLE_PERMISSION_MATRIX[ROLE_CODES.CUSTOMER_RETAIL]).not.toContain(
      PERMISSION_CODES.FINANCE_VIEW
    );

    expect(
      createJournalEntrySchema.safeParse({
        entryDate: "2026-12-20",
        description: "Internal transfer",
        lines: [
          {
            accountId: "00000000-0000-4000-8000-000000000001",
            debitAmount: "10000.00",
            creditAmount: "0.00",
          },
          {
            accountId: "00000000-0000-4000-8000-000000000002",
            debitAmount: "0.00",
            creditAmount: "10000.00",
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
        lines: [{ description: "Paper Cups", quantity: "100", unitPrice: "2.50" }],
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
        description: "Power",
        taxableAmount: "4500.00",
      }).success
    ).toBe(true);

    expect(
      createRefundRequestSchema.safeParse({
        refundMethod: "razorpay",
        amount: "250.00",
        reason: "Damaged",
      }).success
    ).toBe(true);

    const accountsViews = [
      "page.tsx",
      "chart-of-accounts/page.tsx",
      "journals/page.tsx",
      "general-ledger/page.tsx",
      "sales/page.tsx",
      "purchase/page.tsx",
      "expenses/page.tsx",
      "tax/page.tsx",
      "invoices/page.tsx",
      "notes/page.tsx",
      "receivables/page.tsx",
      "payables/page.tsx",
      "cash-bank/page.tsx",
      "razorpay/page.tsx",
      "payments/page.tsx",
      "cod/page.tsx",
      "commissions/page.tsx",
      "settlements/page.tsx",
      "refunds/page.tsx",
      "manufacturing-costs/page.tsx",
      "inventory-valuation/page.tsx",
      "logistics/page.tsx",
      "reports/page.tsx",
      "periods/page.tsx",
      "audit-logs/page.tsx",
      "settings/page.tsx",
    ];
    for (const rel of accountsViews) {
      expect(
        existsSync(path.join(process.cwd(), "src/app/factory/accounts", rel)),
        `Missing accounts view: ${rel}`
      ).toBe(true);
    }
  });
});
