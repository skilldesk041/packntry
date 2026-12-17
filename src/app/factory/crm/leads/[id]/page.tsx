import Link from "next/link";
import { notFound } from "next/navigation";
import { KeyValueList } from "@/components/data-display/DetailView";
import { CrmStatusPill } from "@/components/factory/CrmStatusPill";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { getLeadDetail } from "@/modules/manufacturing/crm-service";
import type { FactoryContext } from "@/modules/manufacturing/factory-context";
import { PERMISSION_CODES } from "@/server/auth/constants";

async function LeadDetailContent({
  ctx,
  paramsPromise,
}: {
  ctx: FactoryContext;
  paramsPromise: Promise<{ id: string }>;
}) {
  const { id } = await paramsPromise;
  const detail = await getLeadDetail(ctx, id);
  if (!detail) notFound();

  const { lead, history, followUps } = detail;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-bold text-foreground">
            {lead.leadCode} — {lead.businessName || lead.contactName}
          </h2>
          <p className="text-xs text-muted-foreground">
            Source: {lead.source} • Priority: {lead.priority}
          </p>
        </div>
        <Link href="/factory/crm/leads">
          <Button variant="outline" size="sm">
            Back to Leads
          </Button>
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Lead Overview</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            <CrmStatusPill status={lead.stage} />
            <KeyValueList
              items={[
                { label: "Contact Name", value: lead.contactName },
                { label: "Business", value: lead.businessName || "—" },
                { label: "Mobile", value: lead.mobile || "—" },
                { label: "Email", value: lead.email || "—" },
                { label: "Interest", value: lead.productInterestSummary || "—" },
                {
                  label: "Converted Customer",
                  value: lead.convertedCustomerId ? "Converted" : "Not converted",
                },
              ]}
            />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Stage History &amp; Follow-ups</CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {history.map((h) => (
              <div key={h.id} className="rounded-md border border-border p-2.5 text-xs">
                <span className="font-semibold text-foreground">
                  {h.fromStage ?? "start"} → {h.toStage}
                </span>
                {h.reason && <p className="mt-1 text-muted-foreground">{h.reason}</p>}
              </div>
            ))}
            {followUps.length === 0 && history.length === 0 && (
              <p className="text-sm text-muted-foreground">No history recorded yet.</p>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default function FactoryCrmLeadDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <FactoryShell
      pageTitle="Lead Detail"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "CRM", href: "/factory/crm" },
        { label: "Leads", href: "/factory/crm/leads" },
        { label: "Detail" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_CRM_LEADS_READ}
    >
      {(ctx) => <LeadDetailContent ctx={ctx} paramsPromise={params} />}
    </FactoryShell>
  );
}
