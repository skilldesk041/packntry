import { FactoryShell } from "@/components/factory/FactoryShell";
import { ExpensesClient } from "@/components/factory/FinanceClients";
import { listExpenses } from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function ExpensesPage() {
  return (
    <FactoryShell
      pageTitle="Operating Expenses"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Accounts & Finance", href: "/factory/accounts" },
        { label: "Expenses" },
      ]}
      requiredPermission={PERMISSION_CODES.FINANCE_VIEW}
    >
      {async (ctx) => {
        const items = await listExpenses(ctx);
        return <ExpensesClient initialExpenses={items} />;
      }}
    </FactoryShell>
  );
}
