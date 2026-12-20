import { FactoryShell } from "@/components/factory/FactoryShell";
import { LocationCreateForm } from "@/components/factory/WarehouseClients";
import { listStorageLocations } from "@/modules/manufacturing/warehouse-service";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { warehouses } from "@/server/db/schema";
import { asc, eq } from "drizzle-orm";

export default async function WarehouseLocationsPage() {
  return (
    <FactoryShell
      pageTitle="Storage Locations & Hierarchy"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Warehouse", href: "/factory/warehouse" },
        { label: "Storage Locations" },
      ]}
      requiredPermission={PERMISSION_CODES.WAREHOUSE_VIEW}
    >
      {async (ctx) => {
        const db = getDb();
        const [locations, warehouseRows] = await Promise.all([
          listStorageLocations(ctx.organizationId),
          db
            .select({ id: warehouses.id, code: warehouses.code, name: warehouses.name })
            .from(warehouses)
            .where(eq(warehouses.organizationId, ctx.organizationId))
            .orderBy(asc(warehouses.name)),
        ]);

        const canManage = ctx.permissions.has(PERMISSION_CODES.WAREHOUSE_LOCATIONS_MANAGE);

        return (
          <div className="space-y-6">
            {canManage && (
              <LocationCreateForm
                warehouses={warehouseRows.map((w) => ({
                  id: w.id,
                  label: `${w.code} — ${w.name}`,
                }))}
                locations={locations.map((l) => ({
                  id: l.id,
                  label: `${l.code} (${l.locationType})`,
                }))}
              />
            )}

            <div className="rounded-xl border border-border bg-surface p-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Configured Storage Locations ({locations.length})
              </h2>
              {locations.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No storage locations configured yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-3">Code</th>
                        <th className="py-2 pr-3">Name</th>
                        <th className="py-2 pr-3">Warehouse</th>
                        <th className="py-2 pr-3">Type</th>
                        <th className="py-2 pr-3">Barcode</th>
                        <th className="py-2 pr-3">Occupancy / Cap</th>
                        <th className="py-2 pr-3">Priority</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {locations.map((l) => (
                        <tr key={l.id}>
                          <td className="py-2 pr-3 font-mono font-semibold">{l.code}</td>
                          <td className="py-2 pr-3">{l.name}</td>
                          <td className="py-2 pr-3">{l.warehouseName}</td>
                          <td className="py-2 pr-3 capitalize">{l.locationType}</td>
                          <td className="py-2 pr-3 font-mono">{l.barcode ?? "-"}</td>
                          <td className="py-2 pr-3">
                            {l.currentOccupancy} / {l.storageCapacity ?? "∞"}
                          </td>
                          <td className="py-2 pr-3">{l.pickingPriority}</td>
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
