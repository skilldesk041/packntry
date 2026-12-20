import { FactoryShell } from "@/components/factory/FactoryShell";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { manufacturingCostRecords, manufacturingOrders } from "@/server/db/schema";
import { desc, eq } from "drizzle-orm";

export default async function ManufacturingCostingPage() {
  return (
    <FactoryShell
      pageTitle="Manufacturing Costing & Reports"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Manufacturing", href: "/factory/manufacturing" },
        { label: "Costing & Reports" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_MANUFACTURING_COST_VIEW}
    >
      {async (ctx) => {
        const db = getDb();
        const rows = await db
          .select({
            id: manufacturingCostRecords.id,
            moNumber: manufacturingOrders.moNumber,
            acceptedOutputQuantity: manufacturingCostRecords.acceptedOutputQuantity,
            rawMaterialCost: manufacturingCostRecords.rawMaterialCost,
            packagingCost: manufacturingCostRecords.packagingCost,
            laborCost: manufacturingCostRecords.laborCost,
            machineCost: manufacturingCostRecords.machineCost,
            overheadCost: manufacturingCostRecords.overheadCost,
            totalBatchCost: manufacturingCostRecords.totalBatchCost,
            actualCostPerUnit: manufacturingCostRecords.actualCostPerUnit,
          })
          .from(manufacturingCostRecords)
          .innerJoin(
            manufacturingOrders,
            eq(manufacturingCostRecords.manufacturingOrderId, manufacturingOrders.id)
          )
          .where(eq(manufacturingCostRecords.organizationId, ctx.organizationId))
          .orderBy(desc(manufacturingCostRecords.createdAt))
          .limit(50);

        return (
          <div className="rounded-xl border border-border bg-surface p-4">
            <h2 className="mb-3 text-sm font-semibold text-foreground">
              Batch &amp; Order Cost Records ({rows.length})
            </h2>
            {rows.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No manufacturing cost records posted yet. Post a Finished Goods Receipt to compute
                actual unit cost.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border text-muted-foreground">
                    <tr>
                      <th className="py-2 pr-3">MO #</th>
                      <th className="py-2 pr-3">Accepted Output</th>
                      <th className="py-2 pr-3">Raw Material</th>
                      <th className="py-2 pr-3">Packaging</th>
                      <th className="py-2 pr-3">Labor</th>
                      <th className="py-2 pr-3">Machine</th>
                      <th className="py-2 pr-3">Overhead</th>
                      <th className="py-2 pr-3">Total Batch Cost</th>
                      <th className="py-2 pr-3">Unit Cost</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2 pr-3 font-mono font-semibold">{r.moNumber}</td>
                        <td className="py-2 pr-3">{r.acceptedOutputQuantity}</td>
                        <td className="py-2 pr-3">₹{r.rawMaterialCost}</td>
                        <td className="py-2 pr-3">₹{r.packagingCost}</td>
                        <td className="py-2 pr-3">₹{r.laborCost}</td>
                        <td className="py-2 pr-3">₹{r.machineCost}</td>
                        <td className="py-2 pr-3">₹{r.overheadCost}</td>
                        <td className="py-2 pr-3 font-semibold">₹{r.totalBatchCost}</td>
                        <td className="py-2 pr-3 font-mono">₹{r.actualCostPerUnit}</td>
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
