import { FactoryShell } from "@/components/factory/FactoryShell";
import { CrmStatusPill } from "@/components/factory/CrmStatusPill";
import { GrnCreateClient } from "@/components/factory/PurchaseOperationsClients";
import { listGoodsReceipts, listPurchaseOrders } from "@/modules/manufacturing/purchase-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function GoodsReceiptsPage() {
  return (
    <FactoryShell
      pageTitle="Goods Receipt Notes (GRN)"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Purchase", href: "/factory/purchase" },
        { label: "Receipts" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_PURCHASE_RECEIPTS_READ}
    >
      {(ctx) => <GoodsReceiptsContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}

async function GoodsReceiptsContent({ organizationId }: { organizationId: string }) {
  const [receipts, orders] = await Promise.all([
    listGoodsReceipts(organizationId),
    listPurchaseOrders(organizationId),
  ]);

  const openOrders = orders.filter((o) =>
    ["approved", "sent", "acknowledged", "partially_received"].includes(o.status)
  );

  return (
    <div className="space-y-6">
      <GrnCreateClient openOrders={openOrders} />

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">GRN Number</th>
              <th className="px-4 py-3">PO Number</th>
              <th className="px-4 py-3">Supplier</th>
              <th className="px-4 py-3">Receipt Date</th>
              <th className="px-4 py-3">Challan</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Phase 11 Inventory</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {receipts.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                  No goods receipts recorded yet.
                </td>
              </tr>
            ) : (
              receipts.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-mono text-xs">{r.grnNumber}</td>
                  <td className="px-4 py-3 font-mono text-xs">{r.poNumber}</td>
                  <td className="px-4 py-3 font-medium">{r.supplierName}</td>
                  <td className="px-4 py-3 text-xs">{r.receiptDate}</td>
                  <td className="px-4 py-3 text-xs">{r.supplierChallanNumber || "—"}</td>
                  <td className="px-4 py-3">
                    <CrmStatusPill status={r.status} />
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {r.inventoryPostingStatus.replace(/_/g, " ")}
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
