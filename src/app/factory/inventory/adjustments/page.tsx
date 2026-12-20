import { FactoryShell } from "@/components/factory/FactoryShell";
import { CrmStatusPill } from "@/components/factory/CrmStatusPill";
import { InventoryActionButton } from "@/components/factory/InventoryClients";
import { listAdjustmentsAndCounts } from "@/modules/manufacturing/inventory-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function InventoryAdjustmentsPage() {
  return (
    <FactoryShell
      pageTitle="Stock Adjustments & Physical Counts"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Inventory", href: "/factory/inventory" },
        { label: "Adjustments & Counts" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_INVENTORY_VIEW}
    >
      {(ctx) => (
        <AdjustmentsContent
          organizationId={ctx.organizationId}
          canApprove={ctx.permissions.has(PERMISSION_CODES.FACTORY_INVENTORY_ADJUSTMENTS_APPROVE)}
        />
      )}
    </FactoryShell>
  );
}

async function AdjustmentsContent({
  organizationId,
  canApprove,
}: {
  organizationId: string;
  canApprove: boolean;
}) {
  const { adjustments, counts } = await listAdjustmentsAndCounts(organizationId);

  return (
    <div className="space-y-6">
      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <div className="border-b border-border px-4 py-3 text-sm font-semibold">
          Stock Adjustments ({adjustments.length})
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Adjustment #</th>
              <th className="px-4 py-3">Reason</th>
              <th className="px-4 py-3">Status</th>
              {canApprove ? <th className="px-4 py-3">Action</th> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {adjustments.length === 0 ? (
              <tr>
                <td
                  colSpan={canApprove ? 4 : 3}
                  className="px-4 py-6 text-center text-muted-foreground"
                >
                  No stock adjustments recorded.
                </td>
              </tr>
            ) : (
              adjustments.map((a) => (
                <tr key={a.id}>
                  <td className="px-4 py-3 font-mono text-xs">{a.adjustmentNumber}</td>
                  <td className="px-4 py-3 text-xs">{a.reason}</td>
                  <td className="px-4 py-3">
                    <CrmStatusPill status={a.status} />
                  </td>
                  {canApprove ? (
                    <td className="px-4 py-3">
                      {a.status === "pending_approval" ? (
                        <InventoryActionButton
                          endpoint="/api/factory/inventory/adjustments"
                          payload={{ adjustmentId: a.id, decision: "approved" }}
                          label="Approve & Post"
                        />
                      ) : (
                        "—"
                      )}
                    </td>
                  ) : null}
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <div className="border-b border-border px-4 py-3 text-sm font-semibold">
          Physical Stock Count Sessions ({counts.length})
        </div>
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Count #</th>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {counts.length === 0 ? (
              <tr>
                <td colSpan={3} className="px-4 py-6 text-center text-muted-foreground">
                  No physical stock counts recorded.
                </td>
              </tr>
            ) : (
              counts.map((c) => (
                <tr key={c.id}>
                  <td className="px-4 py-3 font-mono text-xs">{c.countNumber}</td>
                  <td className="px-4 py-3 text-xs">{c.countDate}</td>
                  <td className="px-4 py-3">
                    <CrmStatusPill status={c.status} />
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
