import { Suspense } from "react";
import { notFound } from "next/navigation";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { FulfillmentWorkflowPanel } from "@/components/factory/WarehouseClients";
import { getFulfillmentOrderDetail } from "@/modules/manufacturing/warehouse-service";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { pickingTaskLines, warehouses } from "@/server/db/schema";
import { asc, eq, inArray } from "drizzle-orm";

async function FulfillmentDetailLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <FactoryShell
      pageTitle="Fulfillment Workstation"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Warehouse", href: "/factory/warehouse" },
        { label: "Fulfillments", href: "/factory/warehouse/fulfillments" },
        { label: "Workstation" },
      ]}
      requiredPermission={PERMISSION_CODES.WAREHOUSE_FULFILLMENT_VIEW}
    >
      {async (ctx) => {
        const db = getDb();
        const [detail, warehouseRows] = await Promise.all([
          getFulfillmentOrderDetail(ctx.organizationId, id),
          db
            .select({ id: warehouses.id, code: warehouses.code, name: warehouses.name })
            .from(warehouses)
            .where(eq(warehouses.organizationId, ctx.organizationId))
            .orderBy(asc(warehouses.name)),
        ]);

        if (!detail) {
          notFound();
        }

        const pickTaskIds = detail.pickTasks.map((t) => t.id);
        const pickLineRows =
          pickTaskIds.length > 0
            ? await db
                .select()
                .from(pickingTaskLines)
                .where(inArray(pickingTaskLines.pickingTaskId, pickTaskIds))
            : [];

        return (
          <div className="space-y-6">
            <div className="rounded-xl border border-border bg-surface p-4">
              <p className="font-mono text-xs text-muted-foreground">
                {detail.order.fulfillmentNumber} · Order {detail.order.sourceOrderNumber}
              </p>
              <h2 className="text-lg font-bold text-foreground capitalize">
                Status: {detail.order.status.replace(/_/g, " ")}
              </h2>
            </div>

            <FulfillmentWorkflowPanel
              fulfillmentOrderId={detail.order.id}
              status={detail.order.status}
              warehouses={warehouseRows.map((w) => ({
                id: w.id,
                label: `${w.code} — ${w.name}`,
              }))}
              lines={detail.lines.map((l) => ({
                id: l.id,
                label: `${l.sku} — ${l.productName}`,
              }))}
              pickLines={pickLineRows.map((p) => ({
                id: p.id,
                label: `${p.expectedSku} (${p.pickedQuantity}/${p.requiredQuantity})`,
              }))}
            />

            <div className="rounded-xl border border-border bg-surface p-4">
              <h3 className="mb-3 text-sm font-semibold text-foreground">
                Fulfillment Line Progress ({detail.lines.length})
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border text-muted-foreground">
                    <tr>
                      <th className="py-2 pr-3">SKU</th>
                      <th className="py-2 pr-3">Product</th>
                      <th className="py-2 pr-3">Ordered</th>
                      <th className="py-2 pr-3">Allocated</th>
                      <th className="py-2 pr-3">Picked</th>
                      <th className="py-2 pr-3">Packed</th>
                      <th className="py-2 pr-3">Handed Over</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {detail.lines.map((l) => (
                      <tr key={l.id}>
                        <td className="py-2 pr-3 font-mono">{l.sku}</td>
                        <td className="py-2 pr-3">{l.productName}</td>
                        <td className="py-2 pr-3">{l.orderedQuantity}</td>
                        <td className="py-2 pr-3">{l.allocatedQuantity}</td>
                        <td className="py-2 pr-3">{l.pickedQuantity}</td>
                        <td className="py-2 pr-3">{l.packedQuantity}</td>
                        <td className="py-2 pr-3">{l.handedOverQuantity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        );
      }}
    </FactoryShell>
  );
}

export default function FulfillmentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs text-muted-foreground">
          Loading fulfillment workstation...
        </div>
      }
    >
      <FulfillmentDetailLoader params={params} />
    </Suspense>
  );
}
