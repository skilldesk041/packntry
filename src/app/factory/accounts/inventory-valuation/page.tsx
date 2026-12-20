import { FactoryShell } from "@/components/factory/FactoryShell";
import { getFinanceDashboard } from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function InventoryValuationAccountingPage() {
  return (
    <FactoryShell
      pageTitle="Inventory Valuation & GL Reconciliation"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Accounts & Finance", href: "/factory/accounts" },
        { label: "Inventory Valuation" },
      ]}
      requiredPermission={PERMISSION_CODES.FINANCE_VIEW}
    >
      {async (ctx) => {
        const { kpis } = await getFinanceDashboard(ctx);
        const subledger = Number(kpis.inventoryOperationalValuation);
        const gl = Number(kpis.inventoryGlBalance);
        const diff = (subledger - gl).toFixed(2);
        return (
          <div className="grid gap-4 sm:grid-cols-3">
            <div className="rounded-xl border border-border bg-surface p-5">
              <p className="text-xs text-muted-foreground">Inventory Subledger Valuation</p>
              <p className="mt-1 text-2xl font-bold">₹{kpis.inventoryOperationalValuation}</p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-5">
              <p className="text-xs text-muted-foreground">Inventory GL Asset (1200)</p>
              <p className="mt-1 text-2xl font-bold">₹{kpis.inventoryGlBalance}</p>
            </div>
            <div className="rounded-xl border border-border bg-surface p-5">
              <p className="text-xs text-muted-foreground">Reconciliation Variance</p>
              <p className="mt-1 text-2xl font-bold text-amber-700">₹{diff}</p>
            </div>
          </div>
        );
      }}
    </FactoryShell>
  );
}
