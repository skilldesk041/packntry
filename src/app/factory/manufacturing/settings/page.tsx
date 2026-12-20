import { FactoryShell } from "@/components/factory/FactoryShell";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { factoryProfiles } from "@/server/db/schema";
import { eq } from "drizzle-orm";

export default async function ManufacturingSettingsPage() {
  return (
    <FactoryShell
      pageTitle="Manufacturing Settings & Contracts"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Manufacturing", href: "/factory/manufacturing" },
        { label: "Settings" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_MANUFACTURING_SETTINGS_MANAGE}
    >
      {async (ctx) => {
        const db = getDb();
        const [profile] = await db
          .select({
            nextBomSeq: factoryProfiles.nextBomSeq,
            nextPlanSeq: factoryProfiles.nextPlanSeq,
            nextMoSeq: factoryProfiles.nextMoSeq,
            nextProdBatchSeq: factoryProfiles.nextProdBatchSeq,
            nextInspectionSeq: factoryProfiles.nextInspectionSeq,
            nextWastageSeq: factoryProfiles.nextWastageSeq,
            nextFgReceiptSeq: factoryProfiles.nextFgReceiptSeq,
            nextReworkSeq: factoryProfiles.nextReworkSeq,
          })
          .from(factoryProfiles)
          .where(eq(factoryProfiles.organizationId, ctx.organizationId))
          .limit(1);

        return (
          <div className="space-y-6">
            <div className="rounded-xl border border-border bg-surface p-4">
              <h2 className="mb-3 text-sm font-semibold text-foreground">
                Organization Document Sequences
              </h2>
              <div className="grid gap-3 text-xs sm:grid-cols-4">
                <div className="rounded-lg border border-border p-3">
                  <p className="text-muted-foreground">Next BOM Seq</p>
                  <p className="mt-1 font-mono text-base font-bold">{profile?.nextBomSeq ?? 1}</p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-muted-foreground">Next Plan Seq</p>
                  <p className="mt-1 font-mono text-base font-bold">{profile?.nextPlanSeq ?? 1}</p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-muted-foreground">Next MO Seq</p>
                  <p className="mt-1 font-mono text-base font-bold">{profile?.nextMoSeq ?? 1}</p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-muted-foreground">Next Batch Seq</p>
                  <p className="mt-1 font-mono text-base font-bold">
                    {profile?.nextProdBatchSeq ?? 1}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-muted-foreground">Next QC Seq</p>
                  <p className="mt-1 font-mono text-base font-bold">
                    {profile?.nextInspectionSeq ?? 1}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-muted-foreground">Next Wastage Seq</p>
                  <p className="mt-1 font-mono text-base font-bold">
                    {profile?.nextWastageSeq ?? 1}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-muted-foreground">Next FG Receipt Seq</p>
                  <p className="mt-1 font-mono text-base font-bold">
                    {profile?.nextFgReceiptSeq ?? 1}
                  </p>
                </div>
                <div className="rounded-lg border border-border p-3">
                  <p className="text-muted-foreground">Next Rework Seq</p>
                  <p className="mt-1 font-mono text-base font-bold">
                    {profile?.nextReworkSeq ?? 1}
                  </p>
                </div>
              </div>
            </div>

            <div className="rounded-xl border border-border bg-surface p-4 text-xs text-muted-foreground">
              <h3 className="mb-2 text-sm font-semibold text-foreground">
                Future Phase Integration Contracts (Phases 13–15)
              </h3>
              <ul className="list-disc space-y-1 pl-5">
                <li>
                  Phase 13 Sales &amp; Orders: make-to-order Manufacturing Orders store{" "}
                  <code>sourceSalesOrderRef</code> and link cleanly to future sales orders.
                </li>
                <li>
                  Phase 14 Dispatch &amp; Delivery: Finished Goods Receipts create traceable
                  inventory batches ready for picking, packing, and dispatch.
                </li>
                <li>
                  Phase 15 Accounting &amp; GST: <code>manufacturing_cost_records</code> preserve
                  material, labor, machine, overhead, wastage, and unit cost for WIP/COGS journal
                  entries.
                </li>
              </ul>
            </div>
          </div>
        );
      }}
    </FactoryShell>
  );
}
