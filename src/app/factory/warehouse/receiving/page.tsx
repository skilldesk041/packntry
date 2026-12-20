import { FactoryShell } from "@/components/factory/FactoryShell";
import { InboundReceiptForm } from "@/components/factory/WarehouseClients";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { inboundReceipts, inventoryItems, warehouses } from "@/server/db/schema";
import { asc, desc, eq } from "drizzle-orm";

export default async function WarehouseReceivingPage() {
  return (
    <FactoryShell
      pageTitle="Goods Receiving & Inbound"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Warehouse", href: "/factory/warehouse" },
        { label: "Receiving" },
      ]}
      requiredPermission={PERMISSION_CODES.WAREHOUSE_VIEW}
    >
      {async (ctx) => {
        const db = getDb();
        const [receipts, warehouseRows, itemRows] = await Promise.all([
          db
            .select()
            .from(inboundReceipts)
            .where(eq(inboundReceipts.organizationId, ctx.organizationId))
            .orderBy(desc(inboundReceipts.createdAt))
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

        const canReceive = ctx.permissions.has(PERMISSION_CODES.WAREHOUSE_RECEIVING_CREATE);

        return (
          <div className="space-y-6">
            {canReceive && (
              <InboundReceiptForm
                warehouses={warehouseRows.map((w) => ({
                  id: w.id,
                  label: `${w.code} — ${w.name}`,
                }))}
                inventoryItems={itemRows.map((i) => ({ id: i.id, label: i.sku }))}
              />
            )}

            <div className="rounded-xl border border-border bg-surface p-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Inbound Receipts ({receipts.length})
              </h2>
              {receipts.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No inbound receipts logged yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-3">Receipt #</th>
                        <th className="py-2 pr-3">Source</th>
                        <th className="py-2 pr-3">Ref</th>
                        <th className="py-2 pr-3">Date</th>
                        <th className="py-2 pr-3">Upstream Posted</th>
                        <th className="py-2 pr-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {receipts.map((r) => (
                        <tr key={r.id}>
                          <td className="py-2 pr-3 font-mono font-semibold">{r.receiptNumber}</td>
                          <td className="py-2 pr-3 capitalize">
                            {r.sourceType.replace(/_/g, " ")}
                          </td>
                          <td className="py-2 pr-3 font-mono">{r.sourceDocumentRef ?? "-"}</td>
                          <td className="py-2 pr-3">{r.receivingDate}</td>
                          <td className="py-2 pr-3">{r.alreadyPostedUpstream ? "Yes" : "No"}</td>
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
