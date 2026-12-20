import { Suspense } from "react";
import { notFound } from "next/navigation";
import { FactoryShell } from "@/components/factory/FactoryShell";
import {
  FinishedGoodsReceiptForm,
  MoLifecycleActions,
  ProductionBatchForm,
  QualityInspectionForm,
} from "@/components/factory/ProductionClients";
import { getManufacturingOrderDetail } from "@/modules/manufacturing/production-service";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { warehouses } from "@/server/db/schema";
import { asc, eq } from "drizzle-orm";

async function OrderDetailLoader({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;

  return (
    <FactoryShell
      pageTitle="Manufacturing Order Detail"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Manufacturing", href: "/factory/manufacturing" },
        { label: "Orders", href: "/factory/manufacturing/orders" },
        { label: "Order Execution" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_MANUFACTURING_VIEW}
    >
      {async (ctx) => {
        const db = getDb();
        const [detail, warehouseRows] = await Promise.all([
          getManufacturingOrderDetail(ctx.organizationId, id),
          db
            .select({ id: warehouses.id, code: warehouses.code, name: warehouses.name })
            .from(warehouses)
            .where(eq(warehouses.organizationId, ctx.organizationId))
            .orderBy(asc(warehouses.name)),
        ]);

        if (!detail) {
          notFound();
        }

        const warehouseOptions = warehouseRows.map((w) => ({
          id: w.id,
          label: `${w.code} — ${w.name}`,
        }));

        return (
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface p-4">
              <div>
                <p className="font-mono text-xs text-muted-foreground">{detail.mo.moNumber}</p>
                <h2 className="text-lg font-bold text-foreground">
                  BOM v{detail.mo.bomVersion} · Order Execution
                </h2>
                <p className="text-xs text-muted-foreground">
                  Planned: {detail.mo.plannedQuantity} · Accepted: {detail.mo.acceptedQuantity} ·
                  Status:{" "}
                  <span className="font-semibold capitalize">
                    {detail.mo.status.replace(/_/g, " ")}
                  </span>
                </p>
              </div>
              <MoLifecycleActions
                manufacturingOrderId={detail.mo.id}
                status={detail.mo.status}
                warehouses={warehouseOptions}
              />
            </div>

            <div className="rounded-xl border border-border bg-surface p-4">
              <h3 className="mb-3 text-sm font-semibold text-foreground">
                Material Requirements &amp; Consumption ({detail.materials.length})
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border text-muted-foreground">
                    <tr>
                      <th className="py-2 pr-3">SKU</th>
                      <th className="py-2 pr-3">Required</th>
                      <th className="py-2 pr-3">Reserved</th>
                      <th className="py-2 pr-3">Consumed</th>
                      <th className="py-2 pr-3">Wasted</th>
                      <th className="py-2 pr-3">Returned</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {detail.materials.map((m) => (
                      <tr key={m.id}>
                        <td className="py-2 pr-3 font-mono">{m.sku}</td>
                        <td className="py-2 pr-3">{m.requiredQuantity}</td>
                        <td className="py-2 pr-3">{m.reservedQuantity}</td>
                        <td className="py-2 pr-3">{m.consumedQuantity}</td>
                        <td className="py-2 pr-3">{m.wastedQuantity}</td>
                        <td className="py-2 pr-3">{m.returnedQuantity}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground">Record Production Batch</h3>
              <ProductionBatchForm
                manufacturingOrderId={detail.mo.id}
                warehouses={warehouseOptions}
              />
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground">Record Quality Inspection</h3>
              <QualityInspectionForm
                manufacturingOrderId={detail.mo.id}
                batches={detail.batches.map((b) => ({
                  id: b.id,
                  label: `${b.batchNumber} (Out: ${b.actualOutputQuantity})`,
                }))}
              />
            </div>

            <div className="space-y-3">
              <h3 className="text-sm font-semibold text-foreground">
                Receive Finished Goods into Inventory
              </h3>
              <FinishedGoodsReceiptForm
                manufacturingOrderId={detail.mo.id}
                batches={detail.batches.map((b) => ({
                  id: b.id,
                  label: `${b.batchNumber} (Out: ${b.actualOutputQuantity})`,
                }))}
                inspections={detail.inspections.map((q) => ({
                  id: q.id,
                  label: `${q.inspectionNumber} (Accepted: ${q.acceptedQuantity})`,
                }))}
                warehouses={warehouseOptions}
              />
            </div>
          </div>
        );
      }}
    </FactoryShell>
  );
}

export default function ManufacturingOrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  return (
    <Suspense
      fallback={
        <div className="p-8 text-center text-xs text-muted-foreground">
          Loading manufacturing order...
        </div>
      }
    >
      <OrderDetailLoader params={params} />
    </Suspense>
  );
}
