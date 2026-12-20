import { FactoryShell } from "@/components/factory/FactoryShell";
import { OpeningBalancesClient } from "@/components/factory/OnboardingClients";
import { listFinancialAccounts } from "@/modules/manufacturing/finance-service";
import { listOpeningBatches } from "@/modules/manufacturing/onboarding-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function OpeningBalancesPage() {
  return (
    <FactoryShell
      pageTitle="Opening Inventory & Financial Balances Migration"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Setup & Readiness", href: "/factory/setup" },
        { label: "Opening Balances" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_DASHBOARD_READ}
    >
      {async (ctx) => {
        const [data, accounts] = await Promise.all([
          listOpeningBatches(ctx),
          listFinancialAccounts(ctx),
        ]);
        return (
          <OpeningBalancesClient
            items={data.items}
            warehouses={data.warehouses}
            accounts={accounts}
            initialBatches={data.batches}
          />
        );
      }}
    </FactoryShell>
  );
}
