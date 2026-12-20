import { FactoryShell } from "@/components/factory/FactoryShell";
import { PaymentsClient } from "@/components/factory/FinanceClients";
import { listPaymentsAndSettlements } from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function PaymentsPage() {
  return (
    <FactoryShell
      pageTitle="Payment & Gateway Reconciliation"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Accounts & Finance", href: "/factory/accounts" },
        { label: "Payments" },
      ]}
      requiredPermission={PERMISSION_CODES.FINANCE_PAYMENTS_VIEW}
    >
      {async (ctx) => {
        const data = await listPaymentsAndSettlements(ctx);
        return <PaymentsClient initialTransactions={data.transactions} />;
      }}
    </FactoryShell>
  );
}
