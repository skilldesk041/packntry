import Link from "next/link";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { ManufacturingOrderCreateForm } from "@/components/factory/ProductionClients";
import {
  listBoms,
  listMachinesAndMaintenance,
  listManufacturingOrders,
  listShifts,
} from "@/modules/manufacturing/production-service";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { factoryEmployees, products } from "@/server/db/schema";
import { asc, eq } from "drizzle-orm";

export default async function ManufacturingOrdersPage() {
  return (
    <FactoryShell
      pageTitle="Manufacturing Orders"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Manufacturing", href: "/factory/manufacturing" },
        { label: "Manufacturing Orders" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_MANUFACTURING_VIEW}
    >
      {async (ctx) => {
        const db = getDb();
        const [orders, boms, machineData, shiftRows, productRows, empRows] = await Promise.all([
          listManufacturingOrders(ctx.organizationId),
          listBoms(ctx.organizationId),
          listMachinesAndMaintenance(ctx.organizationId),
          listShifts(ctx.organizationId),
          db
            .select({ id: products.id, productCode: products.productCode, name: products.name })
            .from(products)
            .where(eq(products.organizationId, ctx.organizationId))
            .orderBy(asc(products.name)),
          db
            .select({
              id: factoryEmployees.id,
              employeeCode: factoryEmployees.employeeCode,
              fullName: factoryEmployees.fullName,
            })
            .from(factoryEmployees)
            .where(eq(factoryEmployees.organizationId, ctx.organizationId))
            .orderBy(asc(factoryEmployees.fullName)),
        ]);

        const canCreate = ctx.permissions.has(PERMISSION_CODES.FACTORY_MANUFACTURING_ORDERS_CREATE);

        return (
          <div className="space-y-6">
            {canCreate && (
              <ManufacturingOrderCreateForm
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
                employees={empRows.map((e) => ({
                  id: e.id,
                  label: `${e.employeeCode} — ${e.fullName}`,
                }))}
              />
            )}

            <div className="rounded-xl border border-border bg-surface p-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Manufacturing Orders ({orders.length})
              </h2>
              {orders.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No manufacturing orders created yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-3">MO Number</th>
                        <th className="py-2 pr-3">Product</th>
                        <th className="py-2 pr-3">BOM Ver</th>
                        <th className="py-2 pr-3">Planned</th>
                        <th className="py-2 pr-3">Accepted</th>
                        <th className="py-2 pr-3">Schedule</th>
                        <th className="py-2 pr-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {orders.map((o) => (
                        <tr key={o.id}>
                          <td className="py-2 pr-3 font-mono font-semibold">
                            <Link
                              href={`/factory/manufacturing/orders/${o.id}`}
                              className="text-primary hover:underline"
                            >
                              {o.moNumber}
                            </Link>
                          </td>
                          <td className="py-2 pr-3">{o.productName}</td>
                          <td className="py-2 pr-3 font-mono">v{o.bomVersion}</td>
                          <td className="py-2 pr-3">{o.plannedQuantity}</td>
                          <td className="py-2 pr-3">{o.acceptedQuantity}</td>
                          <td className="py-2 pr-3">
                            {o.plannedStartDate} → {o.expectedCompletionDate}
                          </td>
                          <td className="py-2 pr-3 capitalize">{o.status.replace(/_/g, " ")}</td>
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
