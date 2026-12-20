import { FactoryShell } from "@/components/factory/FactoryShell";
import { ChartOfAccountsClient } from "@/components/factory/FinanceClients";
import { listFinancialAccounts } from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function CashBankPage() {
  return (
    <FactoryShell
      pageTitle="Cash, Bank & Internal Transfers"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Accounts & Finance", href: "/factory/accounts" },
        { label: "Cash & Bank" },
      ]}
      requiredPermission={PERMISSION_CODES.FINANCE_VIEW}
    >
      {async (ctx) => {
        const accounts = await listFinancialAccounts(ctx);
        const cashBank = accounts.filter((a) => a.subType === "cash" || a.subType === "bank");
        return (
          <ChartOfAccountsClient initialAccounts={cashBank.length > 0 ? cashBank : accounts} />
        );
      }}
    </FactoryShell>
  );
}
