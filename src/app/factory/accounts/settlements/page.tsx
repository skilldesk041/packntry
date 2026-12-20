import { FactoryShell } from "@/components/factory/FactoryShell";
import { SettlementsClient } from "@/components/factory/FinanceClients";
import { listManufacturerSettlements } from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function SettlementsPage() {
  return (
    <FactoryShell
      pageTitle="Manufacturer Settlements"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Accounts & Finance", href: "/factory/accounts" },
        { label: "Settlements" },
      ]}
      requiredPermission={PERMISSION_CODES.FINANCE_SETTLEMENTS_VIEW}
    >
      {async (ctx) => {
        const data = await listManufacturerSettlements(ctx);
        return <SettlementsClient initialSettlements={data.settlements} />;
      }}
    </FactoryShell>
  );
}
