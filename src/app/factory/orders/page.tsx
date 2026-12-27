import type { Metadata } from "next";
import { FactoryOrdersClient } from "@/components/factory/FactoryOrdersClient";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { getFactoryOrdersDashboardData } from "@/modules/manufacturing/factory-orders-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export const metadata: Metadata = {
  title: "Orders & Sales — Factory Portal",
  robots: { index: false, follow: false },
};

async function FactoryOrdersContent({ organizationId }: { organizationId: string }) {
  const data = await getFactoryOrdersDashboardData(organizationId);
  return (
    <FactoryOrdersClient
      initialOrders={data.orders}
      initialReturns={data.returns}
      initialInvoices={data.invoicesList}
      initialEventsByOrder={data.eventsByOrder}
    />
  );
}

export default function FactoryOrdersPage() {
  return (
    <FactoryShell
      pageTitle="Orders & Sales"
      breadcrumbs={[{ label: "Factory", href: "/factory" }, { label: "Orders & Sales" }]}
      requiredPermission={PERMISSION_CODES.FACTORY_DASHBOARD_READ}
    >
      {(ctx) => <FactoryOrdersContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}
