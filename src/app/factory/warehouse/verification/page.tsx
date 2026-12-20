import { FactoryShell } from "@/components/factory/FactoryShell";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { fulfillmentInspections, fulfillmentOrders } from "@/server/db/schema";
import { desc, eq } from "drizzle-orm";

export default async function WarehouseVerificationPage() {
  return (
    <FactoryShell
      pageTitle="Final Fulfillment Verification"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Warehouse", href: "/factory/warehouse" },
        { label: "Verification" },
      ]}
      requiredPermission={PERMISSION_CODES.WAREHOUSE_VIEW}
    >
      {async (ctx) => {
        const db = getDb();
        const rows = await db
          .select({
            id: fulfillmentInspections.id,
            fulfillmentNumber: fulfillmentOrders.fulfillmentNumber,
            decision: fulfillmentInspections.decision,
            discrepancyNotes: fulfillmentInspections.discrepancyNotes,
            verifiedAt: fulfillmentInspections.verifiedAt,
          })
          .from(fulfillmentInspections)
          .innerJoin(
            fulfillmentOrders,
            eq(fulfillmentInspections.fulfillmentOrderId, fulfillmentOrders.id)
          )
          .where(eq(fulfillmentInspections.organizationId, ctx.organizationId))
          .orderBy(desc(fulfillmentInspections.verifiedAt))
          .limit(50);

        return (
          <div className="rounded-xl border border-border bg-surface p-4">
            <h2 className="mb-3 text-sm font-semibold text-foreground">
              Verification Audit Log ({rows.length})
            </h2>
            {rows.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No final verification checks logged yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border text-muted-foreground">
                    <tr>
                      <th className="py-2 pr-3">Fulfillment #</th>
                      <th className="py-2 pr-3">Decision</th>
                      <th className="py-2 pr-3">Notes</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2 pr-3 font-mono font-semibold">{r.fulfillmentNumber}</td>
                        <td className="py-2 pr-3 capitalize">{r.decision.replace(/_/g, " ")}</td>
                        <td className="py-2 pr-3">{r.discrepancyNotes ?? "-"}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        );
      }}
    </FactoryShell>
  );
}
