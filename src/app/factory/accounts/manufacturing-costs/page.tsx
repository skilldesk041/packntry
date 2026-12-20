import { FactoryShell } from "@/components/factory/FactoryShell";
import {
  getExtendedFinanceReports,
  getFinanceDashboard,
} from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function ManufacturingCostAccountingPage() {
  return (
    <FactoryShell
      pageTitle="Manufacturing Cost Accounting"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Accounts & Finance", href: "/factory/accounts" },
        { label: "Manufacturing Costs" },
      ]}
      requiredPermission={PERMISSION_CODES.FINANCE_VIEW}
    >
      {async (ctx) => {
        const [dash, ext] = await Promise.all([
          getFinanceDashboard(ctx),
          getExtendedFinanceReports(ctx),
        ]);
        return (
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-surface p-5">
              <p className="text-xs text-muted-foreground">Cost of Goods Sold (GL 5000)</p>
              <p className="mt-1 text-2xl font-bold">₹{dash.kpis.cogs}</p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-5">
              <p className="text-xs text-muted-foreground">
                Direct Material, Packaging &amp; Machine Expenses
              </p>
              <p className="mt-1 text-2xl font-bold">
                ₹{ext.costSummary.manufacturingExpenseTotal}
              </p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-5">
              <p className="text-xs text-muted-foreground">Gross Profit</p>
              <p className="mt-1 text-2xl font-bold text-emerald-700">₹{dash.kpis.grossProfit}</p>
            </div>
          </div>
        );
      }}
    </FactoryShell>
  );
}
