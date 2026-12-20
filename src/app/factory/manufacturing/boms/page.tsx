import { FactoryShell } from "@/components/factory/FactoryShell";
import { BomCreateForm } from "@/components/factory/ProductionClients";
import { listBoms } from "@/modules/manufacturing/production-service";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { inventoryItems, measurementUnits, products } from "@/server/db/schema";
import { asc, eq } from "drizzle-orm";

export default async function BomsPage() {
  return (
    <FactoryShell
      pageTitle="Bills of Materials (BOM)"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Manufacturing", href: "/factory/manufacturing" },
        { label: "Bills of Materials" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_MANUFACTURING_VIEW}
    >
      {async (ctx) => {
        const db = getDb();
        const [bomList, productRows, unitRows, itemRows] = await Promise.all([
          listBoms(ctx.organizationId),
          db
            .select({ id: products.id, productCode: products.productCode, name: products.name })
            .from(products)
            .where(eq(products.organizationId, ctx.organizationId))
            .orderBy(asc(products.name)),
          db
            .select({
              id: measurementUnits.id,
              code: measurementUnits.code,
              name: measurementUnits.name,
            })
            .from(measurementUnits)
            .where(eq(measurementUnits.organizationId, ctx.organizationId))
            .orderBy(asc(measurementUnits.code)),
          db
            .select({ id: inventoryItems.id, sku: inventoryItems.sku })
            .from(inventoryItems)
            .where(eq(inventoryItems.organizationId, ctx.organizationId))
            .orderBy(asc(inventoryItems.sku)),
        ]);

        const canManage = ctx.permissions.has(PERMISSION_CODES.FACTORY_MANUFACTURING_BOM_MANAGE);

        return (
          <div className="space-y-6">
            {canManage && (
              <BomCreateForm
                products={productRows.map((p) => ({
                  id: p.id,
                  label: `${p.productCode} — ${p.name}`,
                }))}
                units={unitRows.map((u) => ({ id: u.id, label: `${u.code} (${u.name})` }))}
                inventoryItems={itemRows.map((i) => ({ id: i.id, label: i.sku }))}
              />
            )}

            <div className="rounded-xl border border-border bg-surface p-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Configured Bills of Materials ({bomList.length})
              </h2>
              {bomList.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No BOMs created yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-3">Code</th>
                        <th className="py-2 pr-3">Name</th>
                        <th className="py-2 pr-3">Finished Product</th>
                        <th className="py-2 pr-3">Ver</th>
                        <th className="py-2 pr-3">Output Qty</th>
                        <th className="py-2 pr-3">Effective</th>
                        <th className="py-2 pr-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {bomList.map((b) => (
                        <tr key={b.id}>
                          <td className="py-2 pr-3 font-mono font-semibold">{b.bomCode}</td>
                          <td className="py-2 pr-3">{b.bomName}</td>
                          <td className="py-2 pr-3">{b.productName}</td>
                          <td className="py-2 pr-3">v{b.version}</td>
                          <td className="py-2 pr-3">
                            {b.outputQuantity} {b.outputUnitCode}
                          </td>
                          <td className="py-2 pr-3">{b.effectiveDate}</td>
                          <td className="py-2 pr-3 capitalize">{b.approvalStatus}</td>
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
