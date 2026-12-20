import { FactoryShell } from "@/components/factory/FactoryShell";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { factoryProfiles } from "@/server/db/schema";
import { eq } from "drizzle-orm";

export default async function LogisticsSettingsPage() {
  return (
    <FactoryShell
      pageTitle="Shipping Settings & Finance Contracts"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Logistics", href: "/factory/logistics" },
        { label: "Settings" },
      ]}
      requiredPermission={PERMISSION_CODES.LOGISTICS_SETTINGS_MANAGE}
    >
      {async (ctx) => {
        const db = getDb();
        const [profile] = await db
          .select({
            nextShipmentSeq: factoryProfiles.nextShipmentSeq,
            nextDeliveryRunSeq: factoryProfiles.nextDeliveryRunSeq,
            nextCodCollectionSeq: factoryProfiles.nextCodCollectionSeq,
            nextRtoSeq: factoryProfiles.nextRtoSeq,
          })
          .from(factoryProfiles)
          .where(eq(factoryProfiles.organizationId, ctx.organizationId))
          .limit(1);

        return (
          <div className="space-y-6">
            <div className="rounded-xl border border-border bg-surface p-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Logistics Document Sequences
              </h2>
              <div className="grid gap-3 text-xs sm:grid-cols-4">
                <div className="rounded-lg border border-border p-3">
                  <p className="text-muted-foreground">Next Shipment Seq</p>
                  <p className="mt-1 font-mono text-base font-bold">
                    {profile?.nextShipmentSeq ?? 1}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-muted-foreground">Next Run Seq</p>
                  <p className="mt-1 font-mono text-base font-bold">
                    {profile?.nextDeliveryRunSeq ?? 1}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-muted-foreground">Next COD Seq</p>
                  <p className="mt-1 font-mono text-base font-bold">
                    {profile?.nextCodCollectionSeq ?? 1}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-muted-foreground">Next RTO Seq</p>
                  <p className="mt-1 font-mono text-base font-bold">{profile?.nextRtoSeq ?? 1}</p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-surface p-4 text-xs text-muted-foreground">
              <h3 className="mb-2 text-sm font-semibold text-foreground">
                Phase 15 Accounts &amp; Finance Settlement Contracts
              </h3>
              <ul className="list-disc space-y-1 pl-5">
                <li>
                  <code>cod_collections</code> tracks cash/UPI collected by delivery partners with{" "}
                  <code>settlement_status = &apos;pending_settlement&apos;</code> until reconciled
                  by Accounts.
                </li>
                <li>
                  <code>shipments.customer_shipping_charge</code> and{" "}
                  <code>shipments.actual_delivery_cost</code> preserve shipping revenue vs expense
                  for Phase 15 general ledger posting.
                </li>
              </ul>
            </div>
          </div>
        );
      }}
    </FactoryShell>
  );
}
