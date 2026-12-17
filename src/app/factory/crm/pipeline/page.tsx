import Link from "next/link";
import { CrmPipelineBoard } from "@/components/factory/CrmPipelineBoard";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { Button } from "@/components/ui/Button";
import { listLeads } from "@/modules/manufacturing/crm-service";
import type { FactoryContext } from "@/modules/manufacturing/factory-context";
import { PERMISSION_CODES } from "@/server/auth/constants";

async function PipelineContent({ ctx }: { ctx: FactoryContext }) {
  const { items } = await listLeads(ctx, { pageSize: 80 });

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Drag cards or use the stage selector to transition leads with optimistic concurrency.
        </p>
        <Link href="/factory/crm/leads">
          <Button variant="outline" size="sm">
            Lead List
          </Button>
        </Link>
      </div>
      <CrmPipelineBoard initialLeads={items} />
    </div>
  );
}

export default function FactoryCrmPipelinePage() {
  return (
    <FactoryShell
      pageTitle="CRM Lead Pipeline"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "CRM", href: "/factory/crm" },
        { label: "Pipeline" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_CRM_LEADS_READ}
    >
      {(ctx) => <PipelineContent ctx={ctx} />}
    </FactoryShell>
  );
}
