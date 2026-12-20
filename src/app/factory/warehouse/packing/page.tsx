import Link from "next/link";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { fulfillmentOrders, fulfillmentPackages } from "@/server/db/schema";
import { desc, eq } from "drizzle-orm";

export default async function WarehousePackingPage() {
  return (
    <FactoryShell
      pageTitle="Packing & Package Management"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Warehouse", href: "/factory/warehouse" },
        { label: "Packing" },
      ]}
      requiredPermission={PERMISSION_CODES.WAREHOUSE_VIEW}
    >
      {async (ctx) => {
        const db = getDb();
        const rows = await db
          .select({
            id: fulfillmentPackages.id,
            packageCode: fulfillmentPackages.packageCode,
            fulfillmentOrderId: fulfillmentPackages.fulfillmentOrderId,
            fulfillmentNumber: fulfillmentOrders.fulfillmentNumber,
            packageType: fulfillmentPackages.packageType,
            actualWeightKg: fulfillmentPackages.actualWeightKg,
            verificationStatus: fulfillmentPackages.verificationStatus,
          })
          .from(fulfillmentPackages)
          .innerJoin(
            fulfillmentOrders,
            eq(fulfillmentPackages.fulfillmentOrderId, fulfillmentOrders.id)
          )
          .where(eq(fulfillmentPackages.organizationId, ctx.organizationId))
          .orderBy(desc(fulfillmentPackages.packedAt))
          .limit(50);

        return (
          <div className="rounded-xl border border-border bg-surface p-4">
            <h2 className="mb-3 text-sm font-semibold text-foreground">
              Packed Packages ({rows.length})
            </h2>
            {rows.length === 0 ? (
              <p className="py-6 text-center text-xs text-muted-foreground">
                No packages packed yet.
              </p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-border text-muted-foreground">
                    <tr>
                      <th className="py-2 pr-3">Package #</th>
                      <th className="py-2 pr-3">Fulfillment #</th>
                      <th className="py-2 pr-3">Type</th>
                      <th className="py-2 pr-3">Weight (kg)</th>
                      <th className="py-2 pr-3">Verification</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {rows.map((r) => (
                      <tr key={r.id}>
                        <td className="py-2 pr-3 font-mono font-semibold">{r.packageCode}</td>
                        <td className="py-2 pr-3 font-mono">
                          <Link
                            href={`/factory/warehouse/fulfillments/${r.fulfillmentOrderId}`}
                            className="text-primary hover:underline"
                          >
                            {r.fulfillmentNumber}
                          </Link>
                        </td>
                        <td className="py-2 pr-3 capitalize">{r.packageType}</td>
                        <td className="py-2 pr-3">{r.actualWeightKg}</td>
                        <td className="py-2 pr-3 capitalize">{r.verificationStatus}</td>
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
