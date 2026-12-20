import { FactoryShell } from "@/components/factory/FactoryShell";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { factoryProfiles } from "@/server/db/schema";
import { eq } from "drizzle-orm";

export default async function WarehouseSettingsPage() {
  return (
    <FactoryShell
      pageTitle="Warehouse Settings & Contracts"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Warehouse", href: "/factory/warehouse" },
        { label: "Settings" },
      ]}
      requiredPermission={PERMISSION_CODES.WAREHOUSE_SETTINGS_MANAGE}
    >
      {async (ctx) => {
        const db = getDb();
        const [profile] = await db
          .select({
            nextInboundSeq: factoryProfiles.nextInboundSeq,
            nextPutawaySeq: factoryProfiles.nextPutawaySeq,
            nextFulfillmentSeq: factoryProfiles.nextFulfillmentSeq,
            nextPickSeq: factoryProfiles.nextPickSeq,
            nextPackSeq: factoryProfiles.nextPackSeq,
            nextPackageSeq: factoryProfiles.nextPackageSeq,
            nextHandoverSeq: factoryProfiles.nextHandoverSeq,
            nextReturnSeq: factoryProfiles.nextReturnSeq,
          })
          .from(factoryProfiles)
          .where(eq(factoryProfiles.organizationId, ctx.organizationId))
          .limit(1);

        return (
          <div className="space-y-6">
            <div className="rounded-xl border border-border bg-surface p-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">WMS Document Sequences</h2>
              <div className="grid gap-3 text-xs sm:grid-cols-4">
                <div className="rounded-lg border border-border p-3">
                  <p className="text-muted-foreground">Next Inbound Seq</p>
                  <p className="mt-1 font-mono text-base font-bold">
                    {profile?.nextInboundSeq ?? 1}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-muted-foreground">Next Putaway Seq</p>
                  <p className="mt-1 font-mono text-base font-bold">
                    {profile?.nextPutawaySeq ?? 1}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-muted-foreground">Next Fulfillment Seq</p>
                  <p className="mt-1 font-mono text-base font-bold">
                    {profile?.nextFulfillmentSeq ?? 1}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-muted-foreground">Next Pick Seq</p>
                  <p className="mt-1 font-mono text-base font-bold">{profile?.nextPickSeq ?? 1}</p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-muted-foreground">Next Package Seq</p>
                  <p className="mt-1 font-mono text-base font-bold">
                    {profile?.nextPackageSeq ?? 1}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-muted-foreground">Next Handover Seq</p>
                  <p className="mt-1 font-mono text-base font-bold">
                    {profile?.nextHandoverSeq ?? 1}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-muted-foreground">Next Return Seq</p>
                  <p className="mt-1 font-mono text-base font-bold">
                    {profile?.nextReturnSeq ?? 1}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-surface p-4 text-xs text-muted-foreground">
              <h3 className="mb-2 text-sm font-semibold text-foreground">
                Phase 14 Shipping &amp; Finance Integration Contracts
              </h3>
              <ul className="list-disc space-y-1 pl-5">
                <li>
                  Phase 14 Shipping &amp; Logistics consumes <code>dispatch_ready</code>{" "}
                  fulfillments, <code>fulfillment_packages</code> dimensions/weight, and{" "}
                  <code>dispatch_handovers</code> without re-deducting inventory.
                </li>
                <li>
                  Phase 15 Accounts &amp; Finance consumes <code>packaging_consumption</code> costs,{" "}
                  <code>fulfillment_orders.cod_amount</code>, and restocked/damaged return outcomes.
                </li>
              </ul>
            </div>
          </div>
        );
      }}
    </FactoryShell>
  );
}
