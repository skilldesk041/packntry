import { FactoryShell } from "@/components/factory/FactoryShell";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { rtoShipments } from "@/server/db/schema";
import { desc, eq } from "drizzle-orm";

export default async function RtoShipmentsPage() {
  return (
    <FactoryShell
      pageTitle="Return to Origin (RTO)"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Logistics", href: "/factory/logistics" },
        { label: "RTO" },
      ]}
      requiredPermission={PERMISSION_CODES.LOGISTICS_VIEW}
    >
      {async (ctx) => {
        const db = getDb();
        const rows = await db
          .select()
          .from(rtoShipments)
          .where(eq(rtoShipments.organizationId, ctx.organizationId))
          .orderBy(desc(rtoShipments.createdAt))
          .limit(50);

        return (
          <div className="rounded-xl border border-border bg-surface p-4">
            <h2 className="mb-3 text-sm font-semibold text-foreground">
              RTO Shipments ({rows.length})
            </h2>
            {rows.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No RTO shipments recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border text-muted-foreground">
                    <tr>
                      <th className="py-2 pr-3">RTO #</th>
                      <th className="py-2 pr-3">Reason</th>
                      <th className="py-2 pr-3">Return Cost</th>
                      <th className="py-2 pr-3">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2 pr-3 font-mono font-semibold">{r.rtoNumber}</td>
                        <td className="py-2 pr-3">{r.rtoReason}</td>
                        <td className="py-2 pr-3">₹{r.returnShippingCost}</td>
                        <td className="py-2 pr-3 capitalize">{r.status.replace(/_/g, " ")}</td>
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
