import { FactoryShell } from "@/components/factory/FactoryShell";
import { CommissionsClient } from "@/components/factory/FinanceClients";
import { listCommissions } from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function CommissionsPage() {
  return (
    <FactoryShell
      pageTitle="Platform Commission Rules"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Accounts & Finance", href: "/factory/accounts" },
        { label: "Commissions" },
      ]}
      requiredPermission={PERMISSION_CODES.FINANCE_VIEW}
    >
      {async (ctx) => {
        const data = await listCommissions(ctx);
        return <CommissionsClient initialRules={data.rules} />;
      }}
    </FactoryShell>
  );
}
