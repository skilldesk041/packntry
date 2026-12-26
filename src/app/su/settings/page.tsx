import type { Metadata } from "next";
import { KeyValueList } from "@/components/data-display/DetailView";
import { MobileDockToggleCard } from "@/components/su/MobileDockToggleCard";
import { SuperAdminShell } from "@/components/su/SuperAdminShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { APP_DEFAULTS, APP_IDENTITY } from "@/config/app";
import { getPlatformSettings } from "@/modules/platform/admin-service";
import { getMobileFloatingDockEnabled } from "@/modules/platform/ui-settings.server";

export const metadata: Metadata = {
  title: "Platform Settings — Super Admin",
  robots: { index: false, follow: false },
};

async function SettingsContent() {
  const [contact, dockEnabled] = await Promise.all([
    getPlatformSettings(),
    getMobileFloatingDockEnabled(),
  ]);
  const val = (contact?.value ?? {}) as Record<string, unknown>;

  return (
    <div className="space-y-6">
      <MobileDockToggleCard initialEnabled={dockEnabled} />
      <Card>
        <CardHeader>
          <CardTitle>Platform Defaults</CardTitle>
        </CardHeader>
        <CardContent>
          <KeyValueList
            items={[
              { label: "Application Name", value: APP_IDENTITY.name },
              { label: "Default Locale", value: APP_DEFAULTS.locale },
              { label: "Default Currency", value: APP_DEFAULTS.currency },
              { label: "Display Timezone", value: APP_DEFAULTS.displayTimezone },
              { label: "Database Timestamps", value: APP_DEFAULTS.databaseTimezone },
            ]}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Company Contact Settings</CardTitle>
        </CardHeader>
        <CardContent>
          <KeyValueList
            items={[
              { label: "Publication Status", value: contact?.status ?? "not_configured" },
              { label: "Contact Email", value: typeof val.email === "string" ? val.email : "—" },
              { label: "Contact Phone", value: typeof val.phone === "string" ? val.phone : "—" },
              { label: "Address", value: typeof val.address === "string" ? val.address : "—" },
            ]}
          />
        </CardContent>
      </Card>
    </div>
  );
}

export default function SuperAdminSettingsPage() {
  return (
    <SuperAdminShell pageTitle="Platform Settings">
      <SettingsContent />
    </SuperAdminShell>
  );
}
