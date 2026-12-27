import type { Metadata } from "next";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { FactorySettingsCenterClient } from "@/components/factory/FactorySettingsCenterClient";
import { getFactorySettingsCenterData } from "@/modules/manufacturing/factory-settings-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export const metadata: Metadata = {
  title: "Factory Settings — Factory Portal",
  robots: { index: false, follow: false },
};

async function SettingsContent({ organizationId }: { organizationId: string }) {
  const data = await getFactorySettingsCenterData(organizationId);
  return <FactorySettingsCenterClient initialData={data} />;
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
