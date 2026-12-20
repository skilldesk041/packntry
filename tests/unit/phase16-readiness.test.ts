import { existsSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import {
  calculateCommissionAndRevenue,
  calculateGstBreakdown,
  calculatePnlSummary,
  validateBalancedJournalLines,
  validateRefundLimit,
  verifyRazorpayWebhookSignature,
} from "@/modules/manufacturing/finance-math";

const ROOT = process.cwd();

describe("Phase 16 — System Integration, Security, Portal & Production Readiness", () => {
  it("verifies all nine PacknTry portals and route aliases exist", () => {
    const portalPages = [
      "src/app/su/page.tsx",
      "src/app/factory/page.tsx",
      "src/app/manufacturer/page.tsx",
      "src/app/business/page.tsx",
      "src/app/customer/page.tsx",
      "src/app/account/page.tsx",
      "src/app/factory/warehouse/page.tsx",
      "src/app/warehouse/page.tsx",
      "src/app/delivery/page.tsx",
      "src/app/factory/crm/page.tsx",
      "src/app/sales/page.tsx",
      "src/app/factory/accounts/page.tsx",
      "src/app/accounts/page.tsx",
      "src/app/support/page.tsx",
    ];
    for (const rel of portalPages) {
      expect(existsSync(path.join(ROOT, rel)), `Missing portal page: ${rel}`).toBe(true);
    }
  });

  it("verifies all required public website pages, SEO routes, and error pages exist", () => {
    const publicPages = [
      "src/app/page.tsx",
      "src/app/products/page.tsx",
      "src/app/products/[slug]/page.tsx",
      "src/app/wholesale/page.tsx",
      "src/app/about/page.tsx",
      "src/app/manufacturing/page.tsx",
      "src/app/quality/page.tsx",
      "src/app/contact/page.tsx",
      "src/app/distributors/page.tsx",
      "src/app/blog/page.tsx",
      "src/app/faq/page.tsx",
      "src/app/cart/page.tsx",
      "src/app/checkout/page.tsx",
      "src/app/track/page.tsx",
      "src/app/privacy/page.tsx",
      "src/app/terms/page.tsx",
      "src/app/shipping-policy/page.tsx",
      "src/app/return-policy/page.tsx",
      "src/app/business-software/page.tsx",
      "src/app/sitemap.ts",
      "src/app/robots.ts",
      "src/app/not-found.tsx",
      "src/app/error.tsx",
    ];
    for (const rel of publicPages) {
      expect(existsSync(path.join(ROOT, rel)), `Missing public/SEO page: ${rel}`).toBe(true);
    }
  });

  it("verifies security headers and poweredByHeader=false in next.config.ts", () => {
    const cfg = readFileSync(path.join(ROOT, "next.config.ts"), "utf8");
    expect(cfg).toContain("poweredByHeader: false");
    expect(cfg).toContain("X-Content-Type-Options");
    expect(cfg).toContain("X-Frame-Options");
    expect(cfg).toContain("Content-Security-Policy");
    expect(cfg).toContain("Referrer-Policy");
  });

  it("verifies Razorpay webhook endpoint exists and enforces signature verification", () => {
    const routePath = path.join(ROOT, "src/app/api/public/webhooks/razorpay/route.ts");
    expect(existsSync(routePath)).toBe(true);
    const content = readFileSync(routePath, "utf8");
    expect(content).toContain("verifyRazorpayWebhookSignature");
    expect(content).toContain("RAZORPAY_WEBHOOK_SECRET");
    expect(verifyRazorpayWebhookSignature('{"event":"test"}', "invalid", "secret")).toBe(false);
  });

  it("verifies end-to-end financial reconciliation invariants across order, GST, commission, refund, and P&L", () => {
    const gst = calculateGstBreakdown({
      quantity: "100",
      unitPrice: "10.00",
      gstRatePercent: "18.00",
      sellerStateCode: "27",
      buyerStateCode: "27",
    });
    expect(gst.lineTotal).toBe("1180.00");

    const comm = calculateCommissionAndRevenue({
      grossOrderAmount: gst.lineTotal,
      taxAmount: gst.totalTax,
      commissionBase: "net_of_tax",
      commissionType: "percentage",
      commissionRatePercent: "10.00",
      sellerOfRecord: "third_party_manufacturer",
    });
    expect(comm.platformRecognizedRevenue).toBe("100.00");
    expect(comm.manufacturerNetPayable).toBe("1080.00");

    const jrn = validateBalancedJournalLines([
      { accountId: "ar", debitAmount: "1180.00", creditAmount: "0.00" },
      { accountId: "sales", debitAmount: "0.00", creditAmount: "1000.00" },
      { accountId: "cgst", debitAmount: "0.00", creditAmount: "90.00" },
      { accountId: "sgst", debitAmount: "0.00", creditAmount: "90.00" },
    ]);
    expect(jrn.balanced).toBe(true);

    expect(
      validateRefundLimit({
        originalPaidAmount: "1180.00",
        alreadyRefundedAmount: "0.00",
        requestedRefundAmount: "1180.00",
      }).allowed
    ).toBe(true);

    const pnl = calculatePnlSummary({
      grossSales: "1000.00",
      discounts: "0.00",
      refunds: "0.00",
      cogs: "650.00",
      operatingExpenses: "150.00",
    });
    expect(pnl.grossProfit).toBe("350.00");
    expect(pnl.netProfit).toBe("200.00");
  });
});
