import { FactoryShell } from "@/components/factory/FactoryShell";
import { getInventoryItemDetail } from "@/modules/manufacturing/inventory-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function InventoryItemDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <FactoryShell
      pageTitle="Inventory Item Detail"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Inventory", href: "/factory/inventory" },
        { label: "Items", href: "/factory/inventory/items" },
        { label: "Detail" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_INVENTORY_VIEW}
    >
      {(ctx) => (
        <InventoryItemDetailContent
          organizationId={ctx.organizationId}
          canViewCost={ctx.permissions.has(PERMISSION_CODES.FACTORY_INVENTORY_COST_VIEW)}
          params={params}
        />
      )}
    </FactoryShell>
  );
}

async function InventoryItemDetailContent({
  organizationId,
  canViewCost,
  params,
}: {
  organizationId: string;
  canViewCost: boolean;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { item, balances, batches, movements, alerts } = await getInventoryItemDetail(
    organizationId,
    id
  );

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-surface p-5">
        <span className="font-mono text-xs text-muted-foreground">{item.sku}</span>
        <h1 className="mt-1 text-xl font-semibold text-foreground">{item.productName}</h1>
        <p className="text-xs text-muted-foreground">
          Base Unit: {item.baseUnitCode} | Reorder Level: {item.reorderLevel} | Batch Tracked:{" "}
          {item.batchTracked ? "Yes" : "No"}
          {canViewCost ? ` | Avg Cost: INR ${item.averageUnitCost}` : ""}
        </p>
      </div>

      <div className="rounded-xl border border-border bg-surface p-4">
        <h2 className="text-sm font-semibold text-foreground">
          Warehouse Stock Distribution ({balances.length})
        </h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border text-muted-foreground">
              <tr>
                <th className="py-2">Warehouse</th>
                <th className="py-2">Available</th>
                <th className="py-2">Reserved</th>
                <th className="py-2">Committed</th>
                <th className="py-2">Quarantined</th>
                <th className="py-2">Damaged</th>
                <th className="py-2">In Transit</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {balances.map((b) => (
                <tr key={b.id}>
                  <td className="py-2 font-medium">{b.warehouseName}</td>
                  <td className="py-2">{b.availableQuantity}</td>
                  <td className="py-2">{b.reservedQuantity}</td>
                  <td className="py-2">{b.committedQuantity}</td>
                  <td className="py-2">{b.quarantinedQuantity}</td>
                  <td className="py-2">{b.damagedQuantity}</td>
                  <td className="py-2">{b.inTransitQuantity}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-border bg-surface p-4">
          <h2 className="text-sm font-semibold text-foreground">Batches ({batches.length})</h2>
          <div className="mt-2 space-y-2 text-xs">
            {batches.map((b) => (
              <div key={b.id} className="flex justify-between rounded border border-border p-2">
                <span className="font-mono">{b.internalBatchNumber}</span>
                <span>Rem: {b.remainingQuantity}</span>
                <span>{b.expiryDate || "No expiry"}</span>
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <h2 className="text-sm font-semibold text-foreground">Alerts ({alerts.length})</h2>
          <div className="mt-2 space-y-2 text-xs">
            {alerts.map((a) => (
              <div key={a.id} className="rounded border border-border p-2">
                <p className="font-medium uppercase">{a.alertType.replace(/_/g, " ")}</p>
                <p className="text-muted-foreground">{a.message}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-surface p-4">
        <h2 className="text-sm font-semibold text-foreground">
          Recent Ledger Movements ({movements.length})
        </h2>
        <div className="mt-2 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border text-muted-foreground">
              <tr>
                <th className="py-2">Ref</th>
                <th className="py-2">Type</th>
                <th className="py-2">Base Qty</th>
                <th className="py-2">Prev -&gt; New</th>
                <th className="py-2">Source</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {movements.map((m) => (
                <tr key={m.id}>
                  <td className="py-2 font-mono">{m.movementReference}</td>
                  <td className="py-2">{m.movementType}</td>
                  <td className="py-2">{m.baseQuantity}</td>
                  <td className="py-2">
                    {m.previousBalance} -&gt; {m.resultingBalance}
                  </td>
                  <td className="py-2">{m.sourceModule}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
