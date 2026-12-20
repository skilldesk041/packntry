import { FactoryShell } from "@/components/factory/FactoryShell";
import { CodRemittanceClient } from "@/components/factory/FinanceClients";
import { listCodRemittances } from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function CodRemittancePage() {
  return (
    <FactoryShell
      pageTitle="COD Collection & Remittance"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Accounts & Finance", href: "/factory/accounts" },
        { label: "COD Remittance" },
      ]}
      requiredPermission={PERMISSION_CODES.FINANCE_COD_VIEW}
    >
      {async (ctx) => {
        const data = await listCodRemittances(ctx);
        return <CodRemittanceClient initialRemittances={data.remittances} />;
      }}
    </FactoryShell>
  );
}
