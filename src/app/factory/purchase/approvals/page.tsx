import { FactoryShell } from "@/components/factory/FactoryShell";
import { ApprovalDecisionButtons } from "@/components/factory/PurchaseWorkflowClients";
import { getPurchaseApprovalsQueue } from "@/modules/manufacturing/purchase-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function PurchaseApprovalsPage() {
  return (
    <FactoryShell
      pageTitle="Procurement Approvals Queue"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Purchase", href: "/factory/purchase" },
        { label: "Approvals" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_PURCHASE_READ}
    >
      {(ctx) => <ApprovalsContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}

async function ApprovalsContent({ organizationId }: { organizationId: string }) {
  const { pendingSuppliers, pendingRequisitions, pendingOrders } =
    await getPurchaseApprovalsQueue(organizationId);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-surface p-4">
        <h2 className="text-sm font-semibold text-foreground">
          Pending Supplier Approvals ({pendingSuppliers.length})
        </h2>
        <div className="mt-3 space-y-2 text-sm">
          {pendingSuppliers.length === 0 ? (
            <p className="text-xs text-muted-foreground">No suppliers awaiting approval.</p>
          ) : (
            pendingSuppliers.map((s) => (
              <div
                key={s.id}
                className="flex items-center justify-between rounded border border-border p-3"
              >
                <div>
                  <p className="font-medium">{s.legalName}</p>
                  <p className="font-mono text-xs text-muted-foreground">{s.supplierCode}</p>
                </div>
                <ApprovalDecisionButtons
                  endpoint="/api/factory/purchase/suppliers"
                  payload={{ supplierId: s.id, status: "approved" }}
                  approveLabel="Approve Supplier"
                />
              </div>
            ))
          )}
        </div>
      </div>

      <div className="rounded-xl border border-border bg-surface p-4">
        <h2 className="text-sm font-semibold text-foreground">
          Pending Purchase Requisitions ({pendingRequisitions.length})
        </h2>
        <div className="mt-3 space-y-2 text-sm">
          {pendingRequisitions.length === 0 ? (
            <p className="text-xs text-muted-foreground">No requisitions awaiting approval.</p>
          ) : (
            pendingRequisitions.map((r) => (
              <div
                key={r.id}
                className="flex items-center justify-between rounded border border-border p-3"
              >
                <div>
                  <p className="font-mono text-xs font-medium">{r.requisitionNumber}</p>
                  <p className="text-xs text-muted-foreground">{r.purpose}</p>
                </div>
                <ApprovalDecisionButtons
                  endpoint="/api/factory/purchase/requisitions"
                  payload={{ requisitionId: r.id, status: "approved" }}
                  approveLabel="Approve PR"
                />
              </div>
            ))
          )}
        </div>
      </div>

      <div className="rounded-xl border border-border bg-surface p-4">
        <h2 className="text-sm font-semibold text-foreground">
          Pending Purchase Orders ({pendingOrders.length})
        </h2>
        <div className="mt-3 space-y-2 text-sm">
          {pendingOrders.length === 0 ? (
            <p className="text-xs text-muted-foreground">No purchase orders awaiting approval.</p>
          ) : (
            pendingOrders.map((po) => (
              <div
                key={po.id}
                className="flex items-center justify-between rounded border border-border p-3"
              >
                <div>
                  <p className="font-mono text-xs font-medium">{po.poNumber}</p>
                  <p className="text-xs text-muted-foreground">
                    {po.supplierName} — INR {po.grandTotal}
                  </p>
                </div>
                <ApprovalDecisionButtons
                  endpoint="/api/factory/purchase/orders"
                  payload={{ purchaseOrderId: po.id, status: "approved" }}
                  approveLabel="Approve PO"
                />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
