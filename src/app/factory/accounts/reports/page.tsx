import { FactoryShell } from "@/components/factory/FactoryShell";
import { getFinanceDashboard } from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function FinanceReportsPage() {
  return (
    <FactoryShell
      pageTitle="Financial Reports & Reconciliation"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Accounts & Finance", href: "/factory/accounts" },
        { label: "Reports" },
      ]}
      requiredPermission={PERMISSION_CODES.FINANCE_REPORTS_VIEW}
    >
      {async (ctx) => {
        const { kpis } = await getFinanceDashboard(ctx);
        return (
          <div className="space-y-6">
            <div className="flex items-center justify-between rounded-xl border border-border bg-surface p-5">
              <div>
                <h2 className="font-semibold text-foreground">
                  Profit &amp; Loss and Ledger Export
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

            <div className="grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-border bg-surface p-5 space-y-2 text-sm">
                <h3 className="font-semibold text-foreground">Profit &amp; Loss Summary</h3>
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
                <h3 className="font-semibold text-foreground">
                  Inventory &amp; Clearing Reconciliation
                </h3>
                <div className="flex justify-between">
                  <span>Inventory Operational Valuation</span>
                  <span className="font-mono">₹{kpis.inventoryOperationalValuation}</span>
                </div>
                <div className="flex justify-between">
                  <span>Inventory GL Asset (1200)</span>
                  <span className="font-mono">₹{kpis.inventoryGlBalance}</span>
                </div>
                <div className="flex justify-between">
                  <span>Pending COD Collections</span>
                  <span className="font-mono">₹{kpis.pendingCodCollections}</span>
                </div>
                <div className="flex justify-between">
                  <span>Pending Manufacturer Settlements</span>
                  <span className="font-mono">₹{kpis.pendingSettlements}</span>
                </div>
              </div>
            </div>
          </div>
        );
      }}
    </FactoryShell>
  );
}
