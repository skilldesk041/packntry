import { FactoryShell } from "@/components/factory/FactoryShell";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { manufacturingOrders, productionBatches, products } from "@/server/db/schema";
import { desc, eq } from "drizzle-orm";

export default async function ProductionBatchesPage() {
  return (
    <FactoryShell
      pageTitle="Production Batches & Traceability"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Manufacturing", href: "/factory/manufacturing" },
        { label: "Batches" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_MANUFACTURING_VIEW}
    >
      {async (ctx) => {
        const db = getDb();
        const rows = await db
          .select({
            id: productionBatches.id,
            batchNumber: productionBatches.batchNumber,
            moNumber: manufacturingOrders.moNumber,
            productName: products.name,
            plannedQuantity: productionBatches.plannedQuantity,
            actualOutputQuantity: productionBatches.actualOutputQuantity,
            wastageQuantity: productionBatches.wastageQuantity,
            qcStatus: productionBatches.qcStatus,
            durationMinutes: productionBatches.durationMinutes,
          })
          .from(productionBatches)
          .innerJoin(
            manufacturingOrders,
            eq(productionBatches.manufacturingOrderId, manufacturingOrders.id)
          )
          .innerJoin(products, eq(productionBatches.productId, products.id))
          .where(eq(productionBatches.organizationId, ctx.organizationId))
          .orderBy(desc(productionBatches.createdAt))
          .limit(50);

        return (
          <div className="rounded-xl border border-border bg-surface p-4">
            <h2 className="mb-3 text-sm font-semibold text-foreground">
              Production Batches ({rows.length})
            </h2>
            {rows.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No production batches recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border text-muted-foreground">
                    <tr>
                      <th className="py-2 pr-3">Batch #</th>
                      <th className="py-2 pr-3">MO #</th>
                      <th className="py-2 pr-3">Product</th>
                      <th className="py-2 pr-3">Planned</th>
                      <th className="py-2 pr-3">Actual</th>
                      <th className="py-2 pr-3">Wastage</th>
                      <th className="py-2 pr-3">Duration</th>
                      <th className="py-2 pr-3">QC Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2 pr-3 font-mono font-semibold">{r.batchNumber}</td>
                        <td className="py-2 pr-3 font-mono">{r.moNumber}</td>
                        <td className="py-2 pr-3">{r.productName}</td>
                        <td className="py-2 pr-3">{r.plannedQuantity}</td>
                        <td className="py-2 pr-3">{r.actualOutputQuantity}</td>
                        <td className="py-2 pr-3">{r.wastageQuantity}</td>
                        <td className="py-2 pr-3">{r.durationMinutes} min</td>
                        <td className="py-2 pr-3 capitalize">{r.qcStatus.replace(/_/g, " ")}</td>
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
