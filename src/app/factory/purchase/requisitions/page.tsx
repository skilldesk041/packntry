import Link from "next/link";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { CrmStatusPill } from "@/components/factory/CrmStatusPill";
import {
  ApprovalDecisionButtons,
  RequisitionCreateForm,
} from "@/components/factory/PurchaseWorkflowClients";
import {
  listProcurementMaterials,
  listRequisitions,
} from "@/modules/manufacturing/purchase-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function PurchaseRequisitionsPage() {
  return (
    <FactoryShell
      pageTitle="Purchase Requisitions"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Purchase", href: "/factory/purchase" },
        { label: "Requisitions" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_PURCHASE_REQUISITIONS_READ}
    >
      {(ctx) => <RequisitionsContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}

async function RequisitionsContent({ organizationId }: { organizationId: string }) {
  const [rows, { purchasableProducts, units }] = await Promise.all([
    listRequisitions(organizationId),
    listProcurementMaterials(organizationId),
  ]);

  return (
    <div className="space-y-6">
      <RequisitionCreateForm materials={purchasableProducts} units={units} />

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">PR Number</th>
              <th className="px-4 py-3">Purpose</th>
              <th className="px-4 py-3">Priority</th>
              <th className="px-4 py-3">Required By</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                  No purchase requisitions created yet.
                </td>
              </tr>
            ) : (
              rows.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-mono text-xs">
                    <Link
                      href={`/factory/purchase/requisitions/${r.id}`}
                      className="text-primary hover:underline"
                    >
                      {r.requisitionNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3">{r.purpose}</td>
                  <td className="px-4 py-3 text-xs uppercase">{r.priority}</td>
                  <td className="px-4 py-3 text-xs">{r.requiredByDate}</td>
                  <td className="px-4 py-3">
                    <CrmStatusPill status={r.status} />
                  </td>
                  <td className="px-4 py-3">
                    {r.status === "pending_approval" ? (
                      <ApprovalDecisionButtons
                        endpoint="/api/factory/purchase/requisitions"
                        payload={{ requisitionId: r.id, status: "approved" }}
                      />
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
