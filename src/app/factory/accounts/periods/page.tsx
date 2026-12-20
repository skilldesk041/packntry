import { FactoryShell } from "@/components/factory/FactoryShell";
import { PeriodsClient } from "@/components/factory/FinanceClients";
import { listFinancialPeriods } from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function FinancialPeriodsPage() {
  return (
    <FactoryShell
      pageTitle="Financial Periods & Closing"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Accounts & Finance", href: "/factory/accounts" },
        { label: "Periods" },
      ]}
      requiredPermission={PERMISSION_CODES.FINANCE_VIEW}
    >
      {async (ctx) => {
        const periods = await listFinancialPeriods(ctx);
        return <PeriodsClient initialPeriods={periods} />;
      }}
    </FactoryShell>
  );
}
