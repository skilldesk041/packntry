import { eq } from "drizzle-orm";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { getDb } from "@/server/db/client";
import { factoryProfiles } from "@/server/db/schema";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function InventorySettingsPage() {
  return (
    <FactoryShell
      pageTitle="Inventory Settings"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Inventory", href: "/factory/inventory" },
        { label: "Settings" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_INVENTORY_VIEW}
    >
      {(ctx) => <SettingsContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}

async function SettingsContent({ organizationId }: { organizationId: string }) {
  const db = getDb();
  const [profile] = await db
    .select()
    .from(factoryProfiles)
    .where(eq(factoryProfiles.organizationId, organizationId))
    .limit(1);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-surface p-5">
        <h2 className="text-base font-semibold text-foreground">
          Costing Method & Sequence Counters
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Default Costing Method: <strong>Moving Weighted-Average Cost</strong>
        </p>
        <div className="mt-3 grid gap-3 text-xs sm:grid-cols-3">
          <div className="rounded border border-border p-3">
            <p className="text-muted-foreground">Next Movement / Batch</p>
            <p className="font-mono font-medium">
              MOV #{profile?.nextMovementSeq ?? 1} | BATCH #{profile?.nextBatchSeq ?? 1}
            </p>
          </div>
          <div className="rounded border border-border p-3">
            <p className="text-muted-foreground">Next Transfer / Adjustment</p>
            <p className="font-mono font-medium">
              TRF #{profile?.nextTransferSeq ?? 1} | ADJ #{profile?.nextAdjustmentSeq ?? 1}
            </p>
          </div>
          <div className="rounded border border-border p-3">
            <p className="text-muted-foreground">Next Count / Damage</p>
            <p className="font-mono font-medium">
              CNT #{profile?.nextCountSeq ?? 1} | DMG #{profile?.nextDamageSeq ?? 1}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-surface p-5 text-xs text-muted-foreground">
        <p className="font-semibold text-foreground">Future Phase Integration Contracts</p>
        <ul className="mt-2 list-disc space-y-1 pl-4">
          <li>
            Phase 12 (Manufacturing): Raw-material reservation, consumption &amp; finished-goods
            receipt.
          </li>
          <li>
            Phase 13 (Sales &amp; Orders): Sellable stock check, order reservation, commitment &amp;
            dispatch.
          </li>
          <li>
            Phase 15 (Accounts): Valuation snapshots, movement costs, and write-off cost reporting.
          </li>
        </ul>
      </div>
    </div>
  );
}
