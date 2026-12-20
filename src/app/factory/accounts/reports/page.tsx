import { FactoryShell } from "@/components/factory/FactoryShell";
import {
  getExtendedFinanceReports,
  getFinanceDashboard,
} from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function FinanceReportsPage() {
  return (
    <FactoryShell
      pageTitle="Financial Reports & Statutory Summaries"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Accounts & Finance", href: "/factory/accounts" },
        { label: "Reports" },
      ]}
      requiredPermission={PERMISSION_CODES.FINANCE_REPORTS_VIEW}
    >
      {async (ctx) => {
        const [{ kpis }, ext] = await Promise.all([
          getFinanceDashboard(ctx),
          getExtendedFinanceReports(ctx),
        ]);
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between rounded-xl border border-border bg-surface p-5">
              <div>
                <h2 className="font-semibold text-foreground">
                  Profit &amp; Loss, Balance Sheet, GST Summary &amp; Ledger Export
                </h2>
                <p className="text-xs text-muted-foreground">
                  Download sanitized CSV of all posted double-entry journals.
                </p>
              </div>
              <a
                href="/api/factory/accounts/export"
                className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white"
              >
                Export Ledger CSV
              </a>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              <div className="rounded-xl border border-border bg-surface p-5 space-y-2 text-sm">
                <h3 className="font-semibold text-foreground">Profit &amp; Loss Statement</h3>
                <div className="flex justify-between">
                  <span>Gross Sales</span>
                  <span className="font-mono">₹{kpis.grossSales}</span>
                </div>
                <div className="flex justify-between">
                  <span>Refunds</span>
                  <span className="font-mono">₹{kpis.totalRefunds}</span>
                </div>
                <div className="flex justify-between font-medium">
                  <span>Net Sales</span>
                  <span className="font-mono">₹{kpis.netSales}</span>
                </div>
                <div className="flex justify-between">
                  <span>Cost of Goods Sold</span>
                  <span className="font-mono">₹{kpis.cogs}</span>
                </div>
                <div className="flex justify-between font-medium">
                  <span>Gross Profit</span>
                  <span className="font-mono">₹{kpis.grossProfit}</span>
                </div>
                <div className="flex justify-between">
                  <span>Operating Expenses</span>
                  <span className="font-mono">₹{kpis.operatingExpenses}</span>
                </div>
                <div className="flex justify-between border-t border-border pt-2 font-bold">
                  <span>Net Profit</span>
                  <span className="font-mono">₹{kpis.netProfit}</span>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-surface p-5 space-y-2 text-sm">
                <h3 className="font-semibold text-foreground">Balance Sheet Summary</h3>
                <div className="flex justify-between">
                  <span>Total Assets</span>
                  <span className="font-mono">₹{ext.balanceSheet.totalAssets}</span>
                </div>
                <div className="flex justify-between">
                  <span>Total Liabilities</span>
                  <span className="font-mono">₹{ext.balanceSheet.totalLiabilities}</span>
                </div>
                <div className="flex justify-between">
                  <span>Total Equity</span>
                  <span className="font-mono">₹{ext.balanceSheet.totalEquity}</span>
                </div>
                <div className="flex justify-between border-t border-border pt-2">
                  <span>Trial Debits</span>
                  <span className="font-mono">₹{ext.trialTotals.totalDebits}</span>
                </div>
                <div className="flex justify-between">
                  <span>Trial Credits</span>
                  <span className="font-mono">₹{ext.trialTotals.totalCredits}</span>
                </div>
              </div>

              <div className="rounded-xl border border-border bg-surface p-5 space-y-2 text-sm">
                <h3 className="font-semibold text-foreground">GST Outward Summary</h3>
                <div className="flex justify-between">
                  <span>Issued Invoices</span>
                  <span className="font-mono">{ext.gstSummary.invoiceCount}</span>
                </div>
                <div className="flex justify-between">
                  <span>Taxable Value</span>
                  <span className="font-mono">₹{ext.gstSummary.taxableOutward}</span>
                </div>
                <div className="flex justify-between">
                  <span>CGST Total</span>
                  <span className="font-mono">₹{ext.gstSummary.cgstTotal}</span>
                </div>
                <div className="flex justify-between">
                  <span>SGST Total</span>
                  <span className="font-mono">₹{ext.gstSummary.sgstTotal}</span>
                </div>
                <div className="flex justify-between">
                  <span>IGST Total</span>
                  <span className="font-mono">₹{ext.gstSummary.igstTotal}</span>
                </div>
                <div className="flex justify-between border-t border-border pt-2">
                  <span>Credit Notes ({ext.gstSummary.creditNoteCount})</span>
                  <span className="font-mono">₹{ext.gstSummary.creditNoteTotal}</span>
                </div>
              </div>
            </div>
          </div>
        );
      }}
    </FactoryShell>
  );
}
