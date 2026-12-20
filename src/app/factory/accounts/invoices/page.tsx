import { FactoryShell } from "@/components/factory/FactoryShell";
import { InvoicesClient } from "@/components/factory/FinanceClients";
import { listInvoices } from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function InvoicesPage() {
  return (
    <FactoryShell
      pageTitle="GST Invoices & Credit Notes"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Accounts & Finance", href: "/factory/accounts" },
        { label: "Invoices" },
      ]}
      requiredPermission={PERMISSION_CODES.FINANCE_INVOICES_VIEW}
    >
      {async (ctx) => {
        const data = await listInvoices(ctx);
        return <InvoicesClient initialInvoices={data.invoices} />;
      }}
    </FactoryShell>
  );
}
