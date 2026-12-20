import { FactoryShell } from "@/components/factory/FactoryShell";
import { RefundsClient } from "@/components/factory/FinanceClients";
import { listRefunds } from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function RefundsPage() {
  return (
    <FactoryShell
      pageTitle="Refund Accounting"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Accounts & Finance", href: "/factory/accounts" },
        { label: "Refunds" },
      ]}
      requiredPermission={PERMISSION_CODES.FINANCE_VIEW}
    >
      {async (ctx) => {
        const items = await listRefunds(ctx);
        return <RefundsClient initialRefunds={items} />;
      }}
    </FactoryShell>
  );
}
