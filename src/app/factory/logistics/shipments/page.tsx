import Link from "next/link";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { ShipmentCreateForm } from "@/components/factory/LogisticsClients";
import { listShipments } from "@/modules/manufacturing/logistics-service";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { fulfillmentOrders } from "@/server/db/schema";
import { and, desc, eq, inArray } from "drizzle-orm";

export default async function ShipmentsListPage() {
  return (
    <FactoryShell
      pageTitle="Shipments"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Logistics", href: "/factory/logistics" },
        { label: "Shipments" },
      ]}
      requiredPermission={PERMISSION_CODES.LOGISTICS_VIEW}
    >
      {async (ctx) => {
        const db = getDb();
        const [shipRows, readyFulfillments] = await Promise.all([
          listShipments(ctx.organizationId),
          db
            .select({
              id: fulfillmentOrders.id,
              fulfillmentNumber: fulfillmentOrders.fulfillmentNumber,
              sourceOrderNumber: fulfillmentOrders.sourceOrderNumber,
            })
            .from(fulfillmentOrders)
            .where(
              and(
                eq(fulfillmentOrders.organizationId, ctx.organizationId),
                inArray(fulfillmentOrders.status, ["dispatch_ready", "handed_over"])
              )
            )
            .orderBy(desc(fulfillmentOrders.createdAt))
            .limit(50),
        ]);

        const canCreate = ctx.permissions.has(PERMISSION_CODES.LOGISTICS_SHIPMENTS_CREATE);

        return (
          <div className="space-y-6">
            {canCreate && (
              <ShipmentCreateForm
                fulfillments={readyFulfillments.map((f) => ({
                  id: f.id,
                  label: `${f.fulfillmentNumber} (Order ${f.sourceOrderNumber})`,
                }))}
              />
            )}

            <div className="rounded-xl border border-border bg-surface p-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Shipments ({shipRows.length})
              </h2>
              {shipRows.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No shipments created yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-3">Shipment #</th>
                        <th className="py-2 pr-3">Tracking #</th>
                        <th className="py-2 pr-3">Recipient</th>
                        <th className="py-2 pr-3">PIN</th>
                        <th className="py-2 pr-3">Charge</th>
                        <th className="py-2 pr-3">COD</th>
                        <th className="py-2 pr-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {shipRows.map((sh) => (
                        <tr key={sh.id}>
                          <td className="py-2 pr-3 font-mono font-semibold">
                            <Link
                              href={`/factory/logistics/shipments/${sh.id}`}
                              className="text-primary hover:underline"
                            >
                              {sh.shipmentNumber}
                            </Link>
                          </td>
                          <td className="py-2 pr-3 font-mono">{sh.trackingNumber}</td>
                          <td className="py-2 pr-3">{sh.recipientName}</td>
                          <td className="py-2 pr-3 font-mono">{sh.destinationPinCode}</td>
                          <td className="py-2 pr-3">₹{sh.customerShippingCharge}</td>
                          <td className="py-2 pr-3">₹{sh.codAmount}</td>
                          <td className="py-2 pr-3 capitalize">{sh.status.replace(/_/g, " ")}</td>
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
