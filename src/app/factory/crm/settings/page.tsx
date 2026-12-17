import { eq } from "drizzle-orm";
import Link from "next/link";
import { KeyValueList } from "@/components/data-display/DetailView";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import type { FactoryContext } from "@/modules/manufacturing/factory-context";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { factoryProfiles } from "@/server/db/schema";

async function CrmSettingsContent({ ctx }: { ctx: FactoryContext }) {
  const db = getDb();
  const [profile] = await db
    .select({
      customerCodePrefix: factoryProfiles.customerCodePrefix,
      nextCustomerSeq: factoryProfiles.nextCustomerSeq,
      nextLeadSeq: factoryProfiles.nextLeadSeq,
      currency: factoryProfiles.currency,
      timezone: factoryProfiles.timezone,
    })
    .from(factoryProfiles)
    .where(eq(factoryProfiles.organizationId, ctx.organizationId))
    .limit(1);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Organization-scoped customer &amp; lead sequence configuration.
        </p>
        <Link href="/factory/crm">
          <Button variant="outline" size="sm">
            Back to CRM
          </Button>
        </Link>
      </div>

      <Card className="max-w-2xl">
        <CardHeader>
          <CardTitle>Sequence &amp; Regional Defaults</CardTitle>
        </CardHeader>
        <CardContent>
          <KeyValueList
            items={[
              { label: "Customer Code Prefix", value: profile?.customerCodePrefix ?? "CUST" },
              { label: "Next Customer Sequence", value: String(profile?.nextCustomerSeq ?? 1) },
              { label: "Next Lead Sequence", value: String(profile?.nextLeadSeq ?? 1) },
              { label: "Currency", value: profile?.currency ?? "INR" },
              { label: "Display Timezone", value: profile?.timezone ?? "Asia/Kolkata" },
            ]}
          />
        </CardContent>
      </Card>
    </div>
  );
}

export default function FactoryCrmSettingsPage() {
  return (
    <FactoryShell
      pageTitle="CRM Settings"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "CRM", href: "/factory/crm" },
        { label: "Settings" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_SETTINGS_READ}
    >
      {(ctx) => <CrmSettingsContent ctx={ctx} />}
    </FactoryShell>
  );
}
