import { FactoryShell } from "@/components/factory/FactoryShell";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { codCollections } from "@/server/db/schema";
import { desc, eq } from "drizzle-orm";

export default async function CodCollectionsPage() {
  return (
    <FactoryShell
      pageTitle="COD Collections & Reconciliation"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Logistics", href: "/factory/logistics" },
        { label: "COD Collections" },
      ]}
      requiredPermission={PERMISSION_CODES.LOGISTICS_VIEW}
    >
      {async (ctx) => {
        const db = getDb();
        const rows = await db
          .select()
          .from(codCollections)
          .where(eq(codCollections.organizationId, ctx.organizationId))
          .orderBy(desc(codCollections.collectedAt))
          .limit(50);

        return (
          <div className="rounded-xl border border-border bg-surface p-4">
            <h2 className="mb-3 text-sm font-semibold text-foreground">
              COD Collection Ledger ({rows.length})
            </h2>
            {rows.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No COD collections recorded yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border text-muted-foreground">
                    <tr>
                      <th className="py-2 pr-3">Collection #</th>
                      <th className="py-2 pr-3">Expected</th>
                      <th className="py-2 pr-3">Collected</th>
                      <th className="py-2 pr-3">Discrepancy</th>
                      <th className="py-2 pr-3">Method</th>
                      <th className="py-2 pr-3">Settlement Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {rows.map((c) => (
                      <tr key={c.id}>
                        <td className="py-2 pr-3 font-mono font-semibold">{c.collectionNumber}</td>
                        <td className="py-2 pr-3">₹{c.expectedAmount}</td>
                        <td className="py-2 pr-3">₹{c.collectedAmount}</td>
                        <td className="py-2 pr-3">₹{c.discrepancyAmount}</td>
                        <td className="py-2 pr-3 capitalize">{c.collectionMethod}</td>
                        <td className="py-2 pr-3 capitalize">
                          {c.settlementStatus.replace(/_/g, " ")}
                        </td>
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
