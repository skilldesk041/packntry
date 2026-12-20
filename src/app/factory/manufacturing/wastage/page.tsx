import { FactoryShell } from "@/components/factory/FactoryShell";
import { WastageRecordForm } from "@/components/factory/ProductionClients";
import { listManufacturingOrders } from "@/modules/manufacturing/production-service";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { inventoryItems, manufacturingWastage, measurementUnits } from "@/server/db/schema";
import { asc, desc, eq } from "drizzle-orm";

export default async function WastagePage() {
  return (
    <FactoryShell
      pageTitle="Wastage & Scrap Tracking"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Manufacturing", href: "/factory/manufacturing" },
        { label: "Wastage" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_MANUFACTURING_VIEW}
    >
      {async (ctx) => {
        const db = getDb();
        const [orders, items, units, wastageRows] = await Promise.all([
          listManufacturingOrders(ctx.organizationId),
          db
            .select({ id: inventoryItems.id, sku: inventoryItems.sku })
            .from(inventoryItems)
            .where(eq(inventoryItems.organizationId, ctx.organizationId))
            .orderBy(asc(inventoryItems.sku)),
          db
            .select({
              id: measurementUnits.id,
              code: measurementUnits.code,
              name: measurementUnits.name,
            })
            .from(measurementUnits)
            .where(eq(measurementUnits.organizationId, ctx.organizationId))
            .orderBy(asc(measurementUnits.code)),
          db
            .select()
            .from(manufacturingWastage)
            .where(eq(manufacturingWastage.organizationId, ctx.organizationId))
            .orderBy(desc(manufacturingWastage.createdAt))
            .limit(50),
        ]);

        const canManage = ctx.permissions.has(
          PERMISSION_CODES.FACTORY_MANUFACTURING_WASTAGE_RECORD
        );

        return (
          <div className="space-y-6">
            {canManage && (
              <WastageRecordForm
                orders={orders.map((o) => ({
                  id: o.id,
                  label: `${o.moNumber} — ${o.productName}`,
                }))}
                inventoryItems={items.map((i) => ({ id: i.id, label: i.sku }))}
                units={units.map((u) => ({ id: u.id, label: `${u.code} (${u.name})` }))}
              />
            )}

            <div className="rounded-xl border border-border bg-surface p-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Wastage &amp; Scrap Ledger ({wastageRows.length})
              </h2>
              {wastageRows.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No wastage logged yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-3">Wastage #</th>
                        <th className="py-2 pr-3">Type</th>
                        <th className="py-2 pr-3">Quantity</th>
                        <th className="py-2 pr-3">Est. Value</th>
                        <th className="py-2 pr-3">Reason</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {wastageRows.map((w) => (
                        <tr key={w.id}>
                          <td className="py-2 pr-3 font-mono font-semibold">{w.wastageNumber}</td>
                          <td className="py-2 pr-3 capitalize">
                            {w.wastageType.replace(/_/g, " ")}
                          </td>
                          <td className="py-2 pr-3">{w.quantity}</td>
                          <td className="py-2 pr-3">₹{w.costImpact}</td>
                          <td className="py-2 pr-3">{w.reason}</td>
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
