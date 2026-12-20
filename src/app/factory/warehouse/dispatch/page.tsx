import Link from "next/link";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { dispatchHandovers, fulfillmentOrders } from "@/server/db/schema";
import { and, desc, eq } from "drizzle-orm";

export default async function WarehouseDispatchPage() {
  return (
    <FactoryShell
      pageTitle="Dispatch Ready & Handovers"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Warehouse", href: "/factory/warehouse" },
        { label: "Dispatch" },
      ]}
      requiredPermission={PERMISSION_CODES.WAREHOUSE_VIEW}
    >
      {async (ctx) => {
        const db = getDb();
        const [readyOrders, handovers] = await Promise.all([
          db
            .select()
            .from(fulfillmentOrders)
            .where(
              and(
                eq(fulfillmentOrders.organizationId, ctx.organizationId),
                eq(fulfillmentOrders.status, "dispatch_ready")
              )
            )
            .orderBy(desc(fulfillmentOrders.verifiedAt)),
          db
            .select()
            .from(dispatchHandovers)
            .where(eq(dispatchHandovers.organizationId, ctx.organizationId))
            .orderBy(desc(dispatchHandovers.handedOverAt))
            .limit(50),
        ]);

        return (
          <div className="space-y-6">
            <div className="rounded-xl border border-border bg-surface p-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Dispatch-Ready Queue ({readyOrders.length})
              </h2>
              {readyOrders.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-foreground">
                  No verified orders waiting for dispatch handover.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-3">Fulfillment #</th>
                        <th className="py-2 pr-3">Source Order</th>
                        <th className="py-2 pr-3">Payment</th>
                        <th className="py-2 pr-3">COD</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {readyOrders.map((o) => (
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
                          <td className="py-2 pr-3 capitalize">{o.paymentMethod}</td>
                          <td className="py-2 pr-3">₹{o.codAmount}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-border bg-surface p-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Completed Handovers ({handovers.length})
              </h2>
              {handovers.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-foreground">
                  No dispatch handovers recorded yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-3">Handover #</th>
                        <th className="py-2 pr-3">Carrier / Receiver</th>
                        <th className="py-2 pr-3">Verified Loading</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {handovers.map((h) => (
                        <tr key={h.id}>
                          <td className="py-2 pr-3 font-mono font-semibold">{h.handoverNumber}</td>
                          <td className="py-2 pr-3">{h.carrierOrReceiverName ?? "-"}</td>
                          <td className="py-2 pr-3">{h.loadingVerified ? "Yes" : "No"}</td>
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
