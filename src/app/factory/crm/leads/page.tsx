import Link from "next/link";
import { CrmStatusPill } from "@/components/factory/CrmStatusPill";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { EmptyState } from "@/components/feedback/Feedback";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { listLeads } from "@/modules/manufacturing/crm-service";
import type { FactoryContext } from "@/modules/manufacturing/factory-context";
import { PERMISSION_CODES } from "@/server/auth/constants";

async function LeadsListContent({ ctx }: { ctx: FactoryContext }) {
  const { items } = await listLeads(ctx);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Track business enquiries and wholesale opportunities through qualification.
        </p>
        <Link href="/factory/crm/pipeline">
          <Button variant="outline" size="sm">
            Open Pipeline Board
          </Button>
        </Link>
      </div>

      <Card>
        <CardContent className="p-0">
          {items.length === 0 ? (
            <div className="p-8">
              <EmptyState
                title="No Leads Yet"
                description="Convert a website enquiry or create a lead through the CRM API."
                action={
                  <Link href="/factory/crm/enquiries">
                    <Button>Review Website Enquiries</Button>
                  </Link>
                }
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted-surface/60 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Lead Code</th>
                    <th className="px-4 py-3">Contact / Business</th>
                    <th className="px-4 py-3">Source</th>
                    <th className="px-4 py-3">Priority</th>
                    <th className="px-4 py-3">Stage</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((l) => (
                    <tr key={l.id} className="hover:bg-muted-surface/30">
                      <td className="px-4 py-3 font-mono text-xs font-semibold">
                        <Link
                          href={`/factory/crm/leads/${l.id}`}
                          className="text-brand-primary hover:underline"
                        >
                          {l.leadCode}
                        </Link>
                      </td>
                      <td className="px-4 py-3 font-medium text-foreground">
                        {l.businessName || l.contactName}
                      </td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{l.source}</td>
                      <td className="px-4 py-3">
                        <CrmStatusPill status={l.priority} />
                      </td>
                      <td className="px-4 py-3">
                        <CrmStatusPill status={l.stage} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function FactoryCrmLeadsPage() {
  return (
    <FactoryShell
      pageTitle="CRM Leads"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "CRM", href: "/factory/crm" },
        { label: "Leads" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_CRM_LEADS_READ}
    >
      {(ctx) => <LeadsListContent ctx={ctx} />}
    </FactoryShell>
  );
}
