import { FactoryShell } from "@/components/factory/FactoryShell";
import { ServiceAreaCreateForm } from "@/components/factory/LogisticsClients";
import { listServiceAreas } from "@/modules/manufacturing/logistics-service";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { warehouses } from "@/server/db/schema";
import { asc, eq } from "drizzle-orm";

export default async function ServiceAreasPage() {
  return (
    <FactoryShell
      pageTitle="Service Areas & PIN Codes"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Logistics", href: "/factory/logistics" },
        { label: "Service Areas" },
      ]}
      requiredPermission={PERMISSION_CODES.LOGISTICS_VIEW}
    >
      {async (ctx) => {
        const db = getDb();
        const [areas, warehouseRows] = await Promise.all([
          listServiceAreas(ctx.organizationId),
          db
            .select({ id: warehouses.id, code: warehouses.code, name: warehouses.name })
            .from(warehouses)
            .where(eq(warehouses.organizationId, ctx.organizationId))
            .orderBy(asc(warehouses.name)),
        ]);

        const canManage = ctx.permissions.has(PERMISSION_CODES.LOGISTICS_SERVICE_AREAS_MANAGE);

        return (
          <div className="space-y-6">
            {canManage && (
              <ServiceAreaCreateForm
                warehouses={warehouseRows.map((w) => ({
                  id: w.id,
                  label: `${w.code} — ${w.name}`,
                }))}
              />
            )}

            <div className="rounded-xl border border-border bg-surface p-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Configured Service Areas ({areas.length})
              </h2>
              {areas.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No service areas configured yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-3">PIN Code</th>
                        <th className="py-2 pr-3">City / State</th>
                        <th className="py-2 pr-3">ETA (Days)</th>
                        <th className="py-2 pr-3">COD</th>
                        <th className="py-2 pr-3">Remote Surcharge</th>
                        <th className="py-2 pr-3">Serviceable</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {areas.map((a) => (
                        <tr key={a.id}>
                          <td className="py-2 pr-3 font-mono font-semibold">{a.pinCode}</td>
                          <td className="py-2 pr-3">
                            {a.city}, {a.state}
                          </td>
                          <td className="py-2 pr-3">{a.estimatedDays}d</td>
                          <td className="py-2 pr-3">{a.codAvailable ? "Yes" : "No"}</td>
                          <td className="py-2 pr-3">₹{a.remoteSurcharge}</td>
                          <td className="py-2 pr-3">{a.isServiceable ? "Yes" : "No"}</td>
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
