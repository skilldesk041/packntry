import { FactoryShell } from "@/components/factory/FactoryShell";
import { listDeliveryRuns } from "@/modules/manufacturing/logistics-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function DeliveryRunsPage() {
  return (
    <FactoryShell
      pageTitle="Delivery Runs & Route Planning"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Logistics", href: "/factory/logistics" },
        { label: "Delivery Runs" },
      ]}
      requiredPermission={PERMISSION_CODES.LOGISTICS_VIEW}
    >
      {async (ctx) => {
        const runs = await listDeliveryRuns(ctx.organizationId);
        return (
          <div className="rounded-xl border border-border bg-surface p-4">
            <h2 className="mb-3 text-sm font-semibold text-foreground">
              Delivery Runs ({runs.length})
            </h2>
            {runs.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No delivery runs scheduled yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border text-muted-foreground">
                    <tr>
                      <th className="py-2 pr-3">Run #</th>
                      <th className="py-2 pr-3">Planned Date</th>
                      <th className="py-2 pr-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {runs.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2 pr-3 font-mono font-semibold">{r.runNumber}</td>
                        <td className="py-2 pr-3">{r.plannedDate}</td>
                        <td className="py-2 pr-3 capitalize">{r.status}</td>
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
