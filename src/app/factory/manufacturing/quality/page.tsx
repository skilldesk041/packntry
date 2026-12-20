import { FactoryShell } from "@/components/factory/FactoryShell";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { qualityInspections, reworkRecords } from "@/server/db/schema";
import { desc, eq } from "drizzle-orm";

export default async function QualityControlPage() {
  return (
    <FactoryShell
      pageTitle="Quality Control & Rework"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Manufacturing", href: "/factory/manufacturing" },
        { label: "Quality Control" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_MANUFACTURING_QUALITY_INSPECT}
    >
      {async (ctx) => {
        const db = getDb();
        const [inspections, reworks] = await Promise.all([
          db
            .select()
            .from(qualityInspections)
            .where(eq(qualityInspections.organizationId, ctx.organizationId))
            .orderBy(desc(qualityInspections.createdAt))
            .limit(50),
          db
            .select()
            .from(reworkRecords)
            .where(eq(reworkRecords.organizationId, ctx.organizationId))
            .orderBy(desc(reworkRecords.createdAt))
            .limit(50),
        ]);

        return (
          <div className="space-y-6">
            <div className="rounded-xl border border-border bg-surface p-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Quality Inspections ({inspections.length})
              </h2>
              {inspections.length === 0 ? (
                <p className="py-6 text-center text-xs text-muted-foreground">
                  No quality inspections recorded yet. Record inspections from a Manufacturing Order
                  detail view.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-3">Inspection #</th>
                        <th className="py-2 pr-3">Inspected</th>
                        <th className="py-2 pr-3">Accepted</th>
                        <th className="py-2 pr-3">Rejected</th>
                        <th className="py-2 pr-3">Rework</th>
                        <th className="py-2 pr-3">Decision</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {inspections.map((q) => (
                        <tr key={q.id}>
                          <td className="py-2 pr-3 font-mono font-semibold">
                            {q.inspectionNumber}
                          </td>
                          <td className="py-2 pr-3">{q.inspectedQuantity}</td>
                          <td className="py-2 pr-3 text-emerald-700">{q.acceptedQuantity}</td>
                          <td className="py-2 pr-3 text-red-700">{q.rejectedQuantity}</td>
                          <td className="py-2 pr-3 text-amber-700">{q.reworkQuantity}</td>
                          <td className="py-2 pr-3 capitalize">{q.decision.replace(/_/g, " ")}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-border bg-surface p-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Rework Queue ({reworks.length})
              </h2>
              {reworks.length === 0 ? (
                <p className="py-4 text-center text-xs text-muted-foreground">
                  No rework orders pending.
                </p>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="border-b border-border text-muted-foreground">
                      <tr>
                        <th className="py-2 pr-3">Rework #</th>
                        <th className="py-2 pr-3">Rework Qty</th>
                        <th className="py-2 pr-3">Accepted After Rework</th>
                        <th className="py-2 pr-3">Rejected After Rework</th>
                        <th className="py-2 pr-3">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {reworks.map((r) => (
                        <tr key={r.id}>
                          <td className="py-2 pr-3 font-mono font-semibold">{r.reworkNumber}</td>
                          <td className="py-2 pr-3">{r.reworkQuantity}</td>
                          <td className="py-2 pr-3">{r.completedAcceptedQuantity}</td>
                          <td className="py-2 pr-3">{r.completedRejectedQuantity}</td>
                          <td className="py-2 pr-3 capitalize">{r.status}</td>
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
