import { FactoryShell } from "@/components/factory/FactoryShell";
import { InventoryActionButton, StockMovementForm } from "@/components/factory/InventoryClients";
import {
  listInventoryItems,
  listStockLedger,
  listWarehouses,
} from "@/modules/manufacturing/inventory-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function InventoryLedgerPage() {
  return (
    <FactoryShell
      pageTitle="Stock Movement Ledger"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Inventory", href: "/factory/inventory" },
        { label: "Ledger" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_INVENTORY_MOVEMENTS_VIEW}
    >
      {(ctx) => (
        <LedgerContent
          organizationId={ctx.organizationId}
          canReverse={ctx.permissions.has(PERMISSION_CODES.FACTORY_INVENTORY_ADJUSTMENTS_APPROVE)}
        />
      )}
    </FactoryShell>
  );
}

async function LedgerContent({
  organizationId,
  canReverse,
}: {
  organizationId: string;
  canReverse: boolean;
}) {
  const [movements, items, whData] = await Promise.all([
    listStockLedger(organizationId),
    listInventoryItems(organizationId),
    listWarehouses(organizationId),
  ]);

  return (
    <div className="space-y-6">
      <StockMovementForm items={items} warehouses={whData.warehouses} />

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Ref</th>
              <th className="px-4 py-3">Item</th>
              <th className="px-4 py-3">Warehouse</th>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">Base Qty</th>
              <th className="px-4 py-3">Balance</th>
              <th className="px-4 py-3">Value</th>
              {canReverse ? <th className="px-4 py-3">Action</th> : null}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {movements.length === 0 ? (
              <tr>
                <td
                  colSpan={canReverse ? 8 : 7}
                  className="px-4 py-8 text-center text-muted-foreground"
                >
                  No stock movements recorded yet.
                </td>
              </tr>
            ) : (
              movements.map((m) => (
                <tr key={m.id}>
                  <td className="px-4 py-3 font-mono text-xs">{m.movementReference}</td>
                  <td className="px-4 py-3 text-xs font-medium">
                    {m.sku} — {m.productName}
                  </td>
                  <td className="px-4 py-3 text-xs">{m.warehouseName}</td>
                  <td className="px-4 py-3 text-xs capitalize">
                    {m.movementType.replace(/_/g, " ")}
                  </td>
                  <td className="px-4 py-3 font-mono text-xs">{m.baseQuantity}</td>
                  <td className="px-4 py-3 text-xs">
                    {m.previousBalance} -&gt; {m.resultingBalance}
                  </td>
                  <td className="px-4 py-3 text-xs">INR {m.movementValue}</td>
                  {canReverse ? (
                    <td className="px-4 py-3">
                      {m.movementType !== "reversal" ? (
                        <InventoryActionButton
                          endpoint="/api/factory/inventory/movements"
                          payload={{ movementId: m.id, reason: "Authorized ledger reversal" }}
                          label="Reverse"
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
    </div>
  );
}
