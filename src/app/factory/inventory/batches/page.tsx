import { FactoryShell } from "@/components/factory/FactoryShell";
import { CrmStatusPill } from "@/components/factory/CrmStatusPill";
import { listBatches } from "@/modules/manufacturing/inventory-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function InventoryBatchesPage() {
  return (
    <FactoryShell
      pageTitle="Batch & Lot Management"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Inventory", href: "/factory/inventory" },
        { label: "Batches" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_INVENTORY_VIEW}
    >
      {(ctx) => <BatchesContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}

async function BatchesContent({ organizationId }: { organizationId: string }) {
  const rows = await listBatches(organizationId);

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-surface">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
          <tr>
            <th className="px-4 py-3">Batch #</th>
            <th className="px-4 py-3">SKU</th>
            <th className="px-4 py-3">Warehouse</th>
            <th className="px-4 py-3">Received</th>
            <th className="px-4 py-3">Expiry</th>
            <th className="px-4 py-3">Remaining</th>
            <th className="px-4 py-3">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                No batches recorded yet.
              </td>
            </tr>
          ) : (
            rows.map((b) => (
              <tr key={b.id}>
                <td className="px-4 py-3 font-mono text-xs">{b.internalBatchNumber}</td>
                <td className="px-4 py-3 font-medium">
                  {b.sku} — {b.productName}
                </td>
                <td className="px-4 py-3 text-xs">{b.warehouseName}</td>
                <td className="px-4 py-3 text-xs">{b.receivingDate}</td>
                <td className="px-4 py-3 text-xs">{b.expiryDate || "—"}</td>
                <td className="px-4 py-3 font-medium">{b.remainingQuantity}</td>
                <td className="px-4 py-3">
                  <CrmStatusPill status={b.qualityStatus} />
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
