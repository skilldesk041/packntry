import Link from "next/link";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { FulfillmentCreateForm } from "@/components/factory/WarehouseClients";
import { listFulfillmentOrders } from "@/modules/manufacturing/warehouse-service";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { inventoryItems, warehouses } from "@/server/db/schema";
import { asc, eq } from "drizzle-orm";

export default async function FulfillmentsPage() {
  return (
    <FactoryShell
      pageTitle="Order Fulfillment Engine"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Warehouse", href: "/factory/warehouse" },
        { label: "Fulfillments" },
      ]}
      requiredPermission={PERMISSION_CODES.WAREHOUSE_FULFILLMENT_VIEW}
    >
      {async (ctx) => {
        const db = getDb();
        const [orders, warehouseRows, itemRows] = await Promise.all([
          listFulfillmentOrders(ctx.organizationId),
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

        const canAllocate = ctx.permissions.has(PERMISSION_CODES.WAREHOUSE_FULFILLMENT_ALLOCATE);

        return (
          <div className="space-y-6">
            {canAllocate && (
              <FulfillmentCreateForm
                warehouses={warehouseRows.map((w) => ({
                  id: w.id,
                  label: `${w.code} — ${w.name}`,
                }))}
                inventoryItems={itemRows.map((i) => ({ id: i.id, label: i.sku }))}
              />
            )}

            <div className="rounded-xl border border-border bg-surface p-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Fulfillment Queue ({orders.length})
              </h2>
              {orders.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No fulfillment orders created yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-3">Fulfillment #</th>
                        <th className="py-2 pr-3">Source Order</th>
                        <th className="py-2 pr-3">Type</th>
                        <th className="py-2 pr-3">Priority</th>
                        <th className="py-2 pr-3">Payment</th>
                        <th className="py-2 pr-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {orders.map((o) => (
                        <tr key={o.id}>
                          <td className="py-2 pr-3 font-mono font-semibold">
                            <Link
                              href={`/factory/warehouse/fulfillments/${o.id}`}
                              className="text-primary hover:underline"
                            >
                              {o.fulfillmentNumber}
                            </Link>
                          </td>
                          <td className="py-2 pr-3 font-mono">{o.sourceOrderNumber}</td>
                          <td className="py-2 pr-3 capitalize">{o.orderType}</td>
                          <td className="py-2 pr-3 uppercase">{o.priority}</td>
                          <td className="py-2 pr-3 capitalize">{o.paymentMethod}</td>
                          <td className="py-2 pr-3 capitalize">{o.status.replace(/_/g, " ")}</td>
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
