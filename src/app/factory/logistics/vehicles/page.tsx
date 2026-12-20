import { FactoryShell } from "@/components/factory/FactoryShell";
import { DeliveryVehicleCreateForm } from "@/components/factory/LogisticsClients";
import {
  listDeliveryPartners,
  listDeliveryVehicles,
} from "@/modules/manufacturing/logistics-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function DeliveryVehiclesPage() {
  return (
    <FactoryShell
      pageTitle="Vehicles & Transport"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Logistics", href: "/factory/logistics" },
        { label: "Vehicles" },
      ]}
      requiredPermission={PERMISSION_CODES.LOGISTICS_VIEW}
    >
      {async (ctx) => {
        const [vehicles, partners] = await Promise.all([
          listDeliveryVehicles(ctx.organizationId),
          listDeliveryPartners(ctx.organizationId),
        ]);
        const canManage = ctx.permissions.has(PERMISSION_CODES.LOGISTICS_VEHICLES_MANAGE);

        return (
          <div className="space-y-6">
            {canManage && (
              <DeliveryVehicleCreateForm
                partners={partners.map((p) => ({
                  id: p.id,
                  label: `${p.partnerCode} — ${p.name}`,
                }))}
              />
            )}

            <div className="rounded-xl border border-border bg-surface p-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Fleet &amp; Vehicles ({vehicles.length})
              </h2>
              {vehicles.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No vehicles added yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-3">Registration</th>
                        <th className="py-2 pr-3">Type</th>
                        <th className="py-2 pr-3">Max Load (kg)</th>
                        <th className="py-2 pr-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {vehicles.map((v) => (
                        <tr key={v.id}>
                          <td className="py-2 pr-3 font-mono font-semibold">{v.registrationRef}</td>
                          <td className="py-2 pr-3 capitalize">
                            {v.vehicleType.replace(/_/g, " ")}
                          </td>
                          <td className="py-2 pr-3">{v.maxLoadKg}</td>
                          <td className="py-2 pr-3 capitalize">{v.operatingStatus}</td>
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
