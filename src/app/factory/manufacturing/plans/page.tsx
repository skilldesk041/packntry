import { FactoryShell } from "@/components/factory/FactoryShell";
import { ProductionPlanCreateForm } from "@/components/factory/ProductionClients";
import {
  listBoms,
  listMachinesAndMaintenance,
  listProductionPlans,
  listShifts,
} from "@/modules/manufacturing/production-service";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { products } from "@/server/db/schema";
import { asc, eq } from "drizzle-orm";

export default async function ProductionPlansPage() {
  return (
    <FactoryShell
      pageTitle="Production Planning"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Manufacturing", href: "/factory/manufacturing" },
        { label: "Production Planning" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_MANUFACTURING_VIEW}
    >
      {async (ctx) => {
        const db = getDb();
        const [plans, boms, machineData, shiftRows, productRows] = await Promise.all([
          listProductionPlans(ctx.organizationId),
          listBoms(ctx.organizationId),
          listMachinesAndMaintenance(ctx.organizationId),
          listShifts(ctx.organizationId),
          db
            .select({ id: products.id, productCode: products.productCode, name: products.name })
            .from(products)
            .where(eq(products.organizationId, ctx.organizationId))
            .orderBy(asc(products.name)),
        ]);

        const canManage = ctx.permissions.has(PERMISSION_CODES.FACTORY_MANUFACTURING_PLAN_MANAGE);

        return (
          <div className="space-y-6">
            {canManage && (
              <ProductionPlanCreateForm
                products={productRows.map((p) => ({
                  id: p.id,
                  label: `${p.productCode} — ${p.name}`,
                }))}
                boms={boms.map((b) => ({
                  id: b.id,
                  productId: b.productId,
                  label: `${b.bomCode} v${b.version} — ${b.bomName}`,
                }))}
                machines={machineData.machines.map((m) => ({
                  id: m.id,
                  label: `${m.machineCode} — ${m.name}`,
                }))}
                shifts={shiftRows.map((s) => ({
                  id: s.id,
                  label: `${s.code} (${s.startTime}-${s.endTime})`,
                }))}
              />
            )}

            <div className="rounded-xl border border-border bg-surface p-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Production Plans ({plans.length})
              </h2>
              {plans.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No production plans yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-3">Plan #</th>
                        <th className="py-2 pr-3">Type / Mode</th>
                        <th className="py-2 pr-3">Product</th>
                        <th className="py-2 pr-3">Planned Qty</th>
                        <th className="py-2 pr-3">Window</th>
                        <th className="py-2 pr-3">Priority</th>
                        <th className="py-2 pr-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {plans.map((p) => (
                        <tr key={p.id}>
                          <td className="py-2 pr-3 font-mono font-semibold">{p.planNumber}</td>
                          <td className="py-2 pr-3 capitalize">
                            {p.planType} · {p.planningMode.replace(/_/g, " ")}
                          </td>
                          <td className="py-2 pr-3">{p.productName}</td>
                          <td className="py-2 pr-3">{p.plannedQuantity}</td>
                          <td className="py-2 pr-3">
                            {p.plannedStartDate} → {p.plannedEndDate}
                          </td>
                          <td className="py-2 pr-3 uppercase">{p.priority}</td>
                          <td className="py-2 pr-3 capitalize">{p.status}</td>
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
