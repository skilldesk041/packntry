import { FactoryShell } from "@/components/factory/FactoryShell";
import { JournalsClient } from "@/components/factory/FinanceClients";
import { listFinancialAccounts, listJournalEntries } from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function JournalsPage() {
  return (
    <FactoryShell
      pageTitle="Double-Entry Journal Entries"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Accounts & Finance", href: "/factory/accounts" },
        { label: "Journals" },
      ]}
      requiredPermission={PERMISSION_CODES.FINANCE_JOURNALS_VIEW}
    >
      {async (ctx) => {
        const [accounts, entries] = await Promise.all([
          listFinancialAccounts(ctx),
          listJournalEntries(ctx),
        ]);
        return <JournalsClient accounts={accounts} initialEntries={entries} />;
      }}
    </FactoryShell>
  );
}
