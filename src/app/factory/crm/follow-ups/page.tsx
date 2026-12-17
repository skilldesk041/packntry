import Link from "next/link";
import { CrmStatusPill } from "@/components/factory/CrmStatusPill";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { EmptyState } from "@/components/feedback/Feedback";
import { Button } from "@/components/ui/Button";
import { Card, CardContent } from "@/components/ui/Card";
import { listFollowUps } from "@/modules/manufacturing/crm-service";
import type { FactoryContext } from "@/modules/manufacturing/factory-context";
import { PERMISSION_CODES } from "@/server/auth/constants";

async function FollowUpsContent({ ctx }: { ctx: FactoryContext }) {
  const items = await listFollowUps(ctx);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="text-sm text-muted-foreground">
          Scheduled calls, meetings, and overdue follow-ups computed dynamically.
        </p>
        <Link href="/factory/crm">
          <Button variant="outline" size="sm">
            Back to CRM
          </Button>
        </Link>
      </div>

      <Card>
        <CardContent className="p-0">
          {items.length === 0 ? (
            <div className="p-8">
              <EmptyState
                title="No Follow-ups Scheduled"
                description="Schedule follow-ups from customer or lead workflows."
              />
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted-surface/60 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Title</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Scheduled</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {items.map((f) => (
                    <tr key={f.id}>
                      <td className="px-4 py-3 font-medium text-foreground">{f.title}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">{f.followUpType}</td>
                      <td className="px-4 py-3 text-xs text-muted-foreground">
                        {f.scheduledAt.toISOString().slice(0, 16).replace("T", " ")}
                        {f.isOverdue ? " (Overdue)" : ""}
                      </td>
                      <td className="px-4 py-3">
                        <CrmStatusPill status={f.isOverdue ? "overdue" : f.status} />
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

export default function FactoryCrmFollowUpsPage() {
  return (
    <FactoryShell
      pageTitle="CRM Follow-ups"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "CRM", href: "/factory/crm" },
        { label: "Follow-ups" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_CRM_FOLLOWUPS_READ}
    >
      {(ctx) => <FollowUpsContent ctx={ctx} />}
    </FactoryShell>
  );
}
