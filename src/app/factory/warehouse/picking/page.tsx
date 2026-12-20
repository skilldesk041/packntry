import Link from "next/link";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { fulfillmentOrders, pickingTasks } from "@/server/db/schema";
import { desc, eq } from "drizzle-orm";

export default async function WarehousePickingPage() {
  return (
    <FactoryShell
      pageTitle="Picking Tasks & Workstation"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Warehouse", href: "/factory/warehouse" },
        { label: "Picking" },
      ]}
      requiredPermission={PERMISSION_CODES.WAREHOUSE_VIEW}
    >
      {async (ctx) => {
        const db = getDb();
        const rows = await db
          .select({
            id: pickingTasks.id,
            taskNumber: pickingTasks.taskNumber,
            fulfillmentOrderId: pickingTasks.fulfillmentOrderId,
            fulfillmentNumber: fulfillmentOrders.fulfillmentNumber,
            pickingMode: pickingTasks.pickingMode,
            status: pickingTasks.status,
          })
          .from(pickingTasks)
          .innerJoin(fulfillmentOrders, eq(pickingTasks.fulfillmentOrderId, fulfillmentOrders.id))
          .where(eq(pickingTasks.organizationId, ctx.organizationId))
          .orderBy(desc(pickingTasks.createdAt))
          .limit(50);

        return (
          <div className="rounded-xl border border-border bg-surface p-4">
            <h2 className="mb-3 text-sm font-semibold text-foreground">
              Picking Task Queue ({rows.length})
            </h2>
            {rows.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No picking tasks created yet. Open a fulfillment order to allocate and create
                picking tasks.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border text-muted-foreground">
                    <tr>
                      <th className="py-2 pr-3">Task #</th>
                      <th className="py-2 pr-3">Fulfillment #</th>
                      <th className="py-2 pr-3">Mode</th>
                      <th className="py-2 pr-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2 pr-3 font-mono font-semibold">{r.taskNumber}</td>
                        <td className="py-2 pr-3 font-mono">
                          <Link
                            href={`/factory/warehouse/fulfillments/${r.fulfillmentOrderId}`}
                            className="text-primary hover:underline"
                          >
                            {r.fulfillmentNumber}
                          </Link>
                        </td>
                        <td className="py-2 pr-3 uppercase">{r.pickingMode}</td>
                        <td className="py-2 pr-3 capitalize">{r.status.replace(/_/g, " ")}</td>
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
