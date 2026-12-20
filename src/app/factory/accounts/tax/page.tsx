import { FactoryShell } from "@/components/factory/FactoryShell";
import { TaxConfigClient } from "@/components/factory/FinanceClients";
import { listTaxConfigurations } from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function TaxConfigPage() {
  return (
    <FactoryShell
      pageTitle="GST Tax Configuration"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Accounts & Finance", href: "/factory/accounts" },
        { label: "Tax Config" },
      ]}
      requiredPermission={PERMISSION_CODES.FINANCE_VIEW}
    >
      {async (ctx) => {
        const configs = await listTaxConfigurations(ctx);
        return <TaxConfigClient initialConfigs={configs} />;
      }}
    </FactoryShell>
  );
}
