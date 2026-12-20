import { FactoryShell } from "@/components/factory/FactoryShell";
import { ChartOfAccountsClient } from "@/components/factory/FinanceClients";
import { listFinancialAccounts } from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function ChartOfAccountsPage() {
  return (
    <FactoryShell
      pageTitle="Chart of Accounts"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Accounts & Finance", href: "/factory/accounts" },
        { label: "Chart of Accounts" },
      ]}
      requiredPermission={PERMISSION_CODES.FINANCE_VIEW}
    >
      {async (ctx) => {
        const accounts = await listFinancialAccounts(ctx);
        return <ChartOfAccountsClient initialAccounts={accounts} />;
      }}
    </FactoryShell>
  );
}
