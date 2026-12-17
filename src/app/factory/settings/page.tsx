import type { Metadata } from "next";
import { KeyValueList } from "@/components/data-display/DetailView";
import { EmptyState } from "@/components/feedback/Feedback";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { getFactorySettings } from "@/modules/manufacturing/factory-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export const metadata: Metadata = {
  title: "Factory Settings — Factory Portal",
  robots: { index: false, follow: false },
};

async function SettingsContent({ organizationId }: { organizationId: string }) {
  const profile = await getFactorySettings(organizationId);
  return (
    <Card>
      <CardHeader>
        <CardTitle>Factory Profile &amp; Settings</CardTitle>
      </CardHeader>
      <CardContent>
        {!profile ? (
          <EmptyState
            title="Factory Profile Not Configured"
            description="Run scripts/factory/provision-factory-owner.ts to initialize the factory profile."
          />
        ) : (
          <KeyValueList
            items={[
              { label: "Factory Name", value: profile.factoryName },
              { label: "Legal Business Name", value: profile.legalBusinessName ?? "—" },
              { label: "Employee Code Prefix", value: profile.employeeCodePrefix },
              { label: "Currency", value: profile.currency },
              { label: "Timezone", value: profile.timezone },
              { label: "Locale", value: profile.locale },
              { label: "GSTIN", value: profile.gstin ?? "—" },
              { label: "Contact Email", value: profile.contactEmail ?? "—" },
              { label: "Contact Phone", value: profile.contactPhone ?? "—" },
            ]}
          />
        )}
      </CardContent>
    </Card>
  );
}

export default function FactorySettingsPage() {
  return (
    <FactoryShell
      pageTitle="Factory Settings"
      requiredPermission={PERMISSION_CODES.FACTORY_SETTINGS_READ}
    >
      {(ctx) => <SettingsContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}
