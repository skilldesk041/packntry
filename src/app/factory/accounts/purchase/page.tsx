import { FactoryShell } from "@/components/factory/FactoryShell";
import { ReceivablesPayablesClient } from "@/components/factory/FinanceClients";
import { listReceivablesAndPayables } from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function PurchaseAccountingPage() {
  return (
    <FactoryShell
      pageTitle="Purchase Accounting & Supplier Bills"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Accounts & Finance", href: "/factory/accounts" },
        { label: "Purchase Accounting" },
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
