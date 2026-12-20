import { FactoryShell } from "@/components/factory/FactoryShell";
import { ExpensesClient } from "@/components/factory/FinanceClients";
import { getExtendedFinanceReports, listExpenses } from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function LogisticsExpensesAccountingPage() {
  return (
    <FactoryShell
      pageTitle="Shipping & Logistics Expenses"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Accounts & Finance", href: "/factory/accounts" },
        { label: "Logistics Expenses" },
      ]}
      requiredPermission={PERMISSION_CODES.FINANCE_VIEW}
    >
      {async (ctx) => {
        const [exps, ext] = await Promise.all([listExpenses(ctx), getExtendedFinanceReports(ctx)]);
        const transport = exps.filter((e) => e.category === "transportation");
        return (
          <div className="space-y-6">
            <div className="rounded-xl border border-border bg-surface p-5">
              <p className="text-xs text-muted-foreground">
                Total Recorded Transportation &amp; Freight Expense
              </p>
              <p className="mt-1 text-2xl font-bold">₹{ext.costSummary.shippingExpenseTotal}</p>
            </div>
            <ExpensesClient initialExpenses={transport.length > 0 ? transport : exps} />
          </div>
        );
      }}
    </FactoryShell>
  );
}
