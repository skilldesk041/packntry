import { FactoryShell } from "@/components/factory/FactoryShell";
import { ReceivablesPayablesClient } from "@/components/factory/FinanceClients";
import { listReceivablesAndPayables } from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function PayablesPage() {
  return (
    <FactoryShell
      pageTitle="Supplier Payables"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Accounts & Finance", href: "/factory/accounts" },
        { label: "Payables" },
      ]}
      requiredPermission={PERMISSION_CODES.FINANCE_VIEW}
    >
      {async (ctx) => {
        const data = await listReceivablesAndPayables(ctx);
        return <ReceivablesPayablesClient mode="payables" payables={data.payables} />;
      }}
    </FactoryShell>
  );
}
