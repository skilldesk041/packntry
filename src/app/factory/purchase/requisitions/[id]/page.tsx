import { FactoryShell } from "@/components/factory/FactoryShell";
import { CrmStatusPill } from "@/components/factory/CrmStatusPill";
import { ApprovalDecisionButtons } from "@/components/factory/PurchaseWorkflowClients";
import { getRequisitionDetail } from "@/modules/manufacturing/purchase-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function RequisitionDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <FactoryShell
      pageTitle="Requisition Detail"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Purchase", href: "/factory/purchase" },
        { label: "Requisitions", href: "/factory/purchase/requisitions" },
        { label: "Detail" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_PURCHASE_REQUISITIONS_READ}
    >
      {(ctx) => <RequisitionDetailContent organizationId={ctx.organizationId} params={params} />}
    </FactoryShell>
  );
}

async function RequisitionDetailContent({
  organizationId,
  params,
}: {
  organizationId: string;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { requisition, lines } = await getRequisitionDetail(organizationId, id);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface p-5">
        <div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-muted-foreground">
              {requisition.requisitionNumber}
            </span>
            <CrmStatusPill status={requisition.status} />
          </div>
          <h1 className="mt-1 text-lg font-semibold text-foreground">{requisition.purpose}</h1>
          <p className="text-xs text-muted-foreground">
            Required by {requisition.requiredByDate} | Priority: {requisition.priority}
          </p>
        </div>
        {requisition.status === "pending_approval" ? (
          <ApprovalDecisionButtons
            endpoint="/api/factory/purchase/requisitions"
            payload={{ requisitionId: requisition.id, status: "approved" }}
          />
        ) : null}
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Material</th>
              <th className="px-4 py-3">Unit</th>
              <th className="px-4 py-3">Requested Qty</th>
              <th className="px-4 py-3">Converted to PO</th>
              <th className="px-4 py-3">Est. Unit Cost</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {lines.map((l) => (
              <tr key={l.id}>
                <td className="px-4 py-3">
                  {l.productCode} — {l.productName}
                </td>
                <td className="px-4 py-3">{l.unitCode}</td>
                <td className="px-4 py-3">{l.requestedQuantity}</td>
                <td className="px-4 py-3">{l.convertedPoQuantity}</td>
                <td className="px-4 py-3">{l.estimatedUnitCost || "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
