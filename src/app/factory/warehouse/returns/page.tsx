import { FactoryShell } from "@/components/factory/FactoryShell";
import { ReturnReceiveForm } from "@/components/factory/WarehouseClients";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { inventoryItems, returnReceipts, warehouses } from "@/server/db/schema";
import { asc, desc, eq } from "drizzle-orm";

export default async function WarehouseReturnsPage() {
  return (
    <FactoryShell
      pageTitle="Returns Receiving & Inspection"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Warehouse", href: "/factory/warehouse" },
        { label: "Returns" },
      ]}
      requiredPermission={PERMISSION_CODES.WAREHOUSE_VIEW}
    >
      {async (ctx) => {
        const db = getDb();
        const [returns, warehouseRows, itemRows] = await Promise.all([
          db
            .select()
            .from(returnReceipts)
            .where(eq(returnReceipts.organizationId, ctx.organizationId))
            .orderBy(desc(returnReceipts.createdAt))
            .limit(50),
          db
            .select({ id: warehouses.id, code: warehouses.code, name: warehouses.name })
            .from(warehouses)
            .where(eq(warehouses.organizationId, ctx.organizationId))
            .orderBy(asc(warehouses.name)),
          db
            .select({ id: inventoryItems.id, sku: inventoryItems.sku })
            .from(inventoryItems)
            .where(eq(inventoryItems.organizationId, ctx.organizationId))
            .orderBy(asc(inventoryItems.sku)),
        ]);

        const canReceive = ctx.permissions.has(PERMISSION_CODES.WAREHOUSE_RETURNS_RECEIVE);

        return (
          <div className="space-y-6">
            {canReceive && (
              <ReturnReceiveForm
                warehouses={warehouseRows.map((w) => ({
                  id: w.id,
                  label: `${w.code} — ${w.name}`,
                }))}
                inventoryItems={itemRows.map((i) => ({ id: i.id, label: i.sku }))}
              />
            )}

            <div className="rounded-xl border border-border bg-surface p-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Return Receipts ({returns.length})
              </h2>
              {returns.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No returns logged yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-3">Return #</th>
                        <th className="py-2 pr-3">Quantity</th>
                        <th className="py-2 pr-3">Reason</th>
                        <th className="py-2 pr-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {returns.map((r) => (
                        <tr key={r.id}>
                          <td className="py-2 pr-3 font-mono font-semibold">{r.returnNumber}</td>
                          <td className="py-2 pr-3">{r.returnedQuantity}</td>
                          <td className="py-2 pr-3">{r.returnReason}</td>
                          <td className="py-2 pr-3 capitalize">{r.status.replace(/_/g, " ")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </div>
        );
      }}
    </FactoryShell>
  );
}
