import { FactoryShell } from "@/components/factory/FactoryShell";
import { MachineCreateForm } from "@/components/factory/ProductionClients";
import { listMachinesAndMaintenance } from "@/modules/manufacturing/production-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function MachinesPage() {
  return (
    <FactoryShell
      pageTitle="Machines, Maintenance & Downtime"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Manufacturing", href: "/factory/manufacturing" },
        { label: "Machines" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_MANUFACTURING_VIEW}
    >
      {async (ctx) => {
        const data = await listMachinesAndMaintenance(ctx.organizationId);
        const canManage = ctx.permissions.has(
          PERMISSION_CODES.FACTORY_MANUFACTURING_MACHINES_MANAGE
        );

        return (
          <div className="space-y-6">
            {canManage && <MachineCreateForm />}

            <div className="rounded-xl border border-border bg-surface p-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Production Machinery ({data.machines.length})
              </h2>
              {data.machines.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No machines added yet.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-3">Code</th>
                        <th className="py-2 pr-3">Name</th>
                        <th className="py-2 pr-3">Category</th>
                        <th className="py-2 pr-3">Rated Capacity</th>
                        <th className="py-2 pr-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {data.machines.map((m) => (
                        <tr key={m.id}>
                          <td className="py-2 pr-3 font-mono font-semibold">{m.machineCode}</td>
                          <td className="py-2 pr-3">{m.name}</td>
                          <td className="py-2 pr-3">{m.category}</td>
                          <td className="py-2 pr-3">
                            {m.ratedCapacity} {m.capacityUnit}
                          </td>
                          <td className="py-2 pr-3 capitalize">{m.status.replace(/_/g, " ")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="grid gap-4 md:grid-cols-2">
              <div className="rounded-xl border border-border bg-surface p-4">
                <h3 className="mb-2 text-sm font-semibold text-foreground">
                  Recent Downtime Logs ({data.downtime.length})
                </h3>
                {data.downtime.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No downtime logged.</p>
                ) : (
                  <ul className="space-y-1.5 text-xs">
                    {data.downtime.map((d) => (
                      <li key={d.id} className="flex justify-between border-b border-border pb-1">
                        <span>{d.reason}</span>
                        <span className="font-mono">{d.durationMinutes}m</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="rounded-xl border border-border bg-surface p-4">
                <h3 className="mb-2 text-sm font-semibold text-foreground">
                  Maintenance History ({data.maintenance.length})
                </h3>
                {data.maintenance.length === 0 ? (
                  <p className="text-xs text-muted-foreground">No maintenance records.</p>
                ) : (
                  <ul className="space-y-1.5 text-xs">
                    {data.maintenance.map((r) => (
                      <li key={r.id} className="flex justify-between border-b border-border pb-1">
                        <span className="capitalize">
                          {r.maintenanceType}: {r.notes ?? "Scheduled"}
                        </span>
                        <span className="font-mono">{r.scheduledDate}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        );
      }}
    </FactoryShell>
  );
}
