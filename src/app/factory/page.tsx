import type { Metadata } from "next";
import { FactoryDashboardClient } from "@/components/factory/FactoryDashboardClient";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { PORTALS } from "@/config/portals";
import { getFactoryDashboardData } from "@/modules/manufacturing/factory-dashboard-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export const metadata: Metadata = {
  title: `Dashboard — ${PORTALS.factory.name}`,
  robots: { index: false, follow: false },
};

async function FactoryDashboardContent({
  organizationId,
  organizationName,
  userName,
}: {
  organizationId: string;
  organizationName: string;
  userName: string;
}) {
  const data = await getFactoryDashboardData(organizationId, organizationName, "30");
  return <FactoryDashboardClient initialData={data} userName={userName} />;
}

export default function FactoryPortalPage() {
  return (
    <FactoryShell
      pageTitle="Dashboard"
      breadcrumbs={[{ label: "Factory" }, { label: "Dashboard" }]}
      requiredPermission={PERMISSION_CODES.FACTORY_DASHBOARD_READ}
    >
      {(ctx) => (
        <FactoryDashboardContent
          organizationId={ctx.organizationId}
          organizationName={ctx.organizationName}
          userName={ctx.fullName || ctx.user.displayName || ctx.user.email}
        />
      )}
    </FactoryShell>
  );
}
