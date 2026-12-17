import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { KeyValueList } from "@/components/data-display/DetailView";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { getFactoryApprovalDetail } from "@/modules/manufacturing/factory-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export const metadata: Metadata = {
  title: "Approval Detail — Factory Portal",
  robots: { index: false, follow: false },
};

async function ApprovalDetailContent({
  organizationId,
  paramsPromise,
}: {
  organizationId: string;
  paramsPromise: Promise<{ id: string }>;
}) {
  const { id } = await paramsPromise;
  const detail = await getFactoryApprovalDetail(organizationId, id);
  if (!detail) notFound();

  const { request, decisions } = detail;
  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{request.requestType}</CardTitle>
        </CardHeader>
        <CardContent>
          <KeyValueList
            items={[
              { label: "Status", value: request.status },
              { label: "Version", value: request.version },
              { label: "Entity Type", value: request.entityType },
              { label: "Summary", value: request.summary },
              { label: "Decision Reason", value: request.decisionReason ?? "—" },
            ]}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>Decision History ({decisions.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {decisions.length === 0 ? (
            <p className="text-sm text-muted-foreground">No decisions recorded yet.</p>
          ) : (
            <ul className="divide-y divide-border text-sm">
              {decisions.map((d) => (
                <li key={d.id} className="py-2">
                  <span className="font-medium">{d.decision}</span>
                  {d.reason && <span className="ml-2 text-muted-foreground">— {d.reason}</span>}
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function FactoryApprovalDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <FactoryShell
      pageTitle="Approval Detail"
      requiredPermission={PERMISSION_CODES.FACTORY_APPROVALS_READ}
    >
      {(ctx) => (
        <ApprovalDetailContent organizationId={ctx.organizationId} paramsPromise={params} />
      )}
    </FactoryShell>
  );
}
