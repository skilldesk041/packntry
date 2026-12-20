import { eq } from "drizzle-orm";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { getDb } from "@/server/db/client";
import { factoryProfiles } from "@/server/db/schema";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function PurchaseSettingsPage() {
  return (
    <FactoryShell
      pageTitle="Procurement Settings"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Purchase", href: "/factory/purchase" },
        { label: "Settings" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_PURCHASE_READ}
    >
      {(ctx) => <PurchaseSettingsContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}

async function PurchaseSettingsContent({ organizationId }: { organizationId: string }) {
  const db = getDb();
  const [profile] = await db
    .select()
    .from(factoryProfiles)
    .where(eq(factoryProfiles.organizationId, organizationId))
    .limit(1);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-surface p-5">
        <h2 className="text-base font-semibold text-foreground">Document Sequence Counters</h2>
        <div className="mt-3 grid gap-3 text-sm sm:grid-cols-3">
          <div className="rounded border border-border p-3">
            <p className="text-xs text-muted-foreground">Supplier Prefix / Next Seq</p>
            <p className="font-mono font-medium">
              {profile?.supplierCodePrefix ?? "SUP"} / #{profile?.nextSupplierSeq ?? 1}
            </p>
          </div>
          <div className="rounded border border-border p-3">
            <p className="text-xs text-muted-foreground">Next PR / RFQ / PO Seq</p>
            <p className="font-mono font-medium">
              PR #{profile?.nextRequisitionSeq ?? 1} | RFQ #{profile?.nextRfqSeq ?? 1} | PO #
              {profile?.nextPoSeq ?? 1}
            </p>
          </div>
          <div className="rounded border border-border p-3">
            <p className="text-xs text-muted-foreground">Next GRN / Return Seq</p>
            <p className="font-mono font-medium">
              GRN #{profile?.nextGrnSeq ?? 1} | PRET #{profile?.nextReturnSeq ?? 1}
            </p>
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-surface p-5 text-xs text-muted-foreground">
        <p className="font-semibold text-foreground">Downstream Integration Contracts</p>
        <ul className="mt-2 list-disc space-y-1 pl-4">
          <li>
            Phase 11 (Inventory): GRN accepted quantities remain marked{" "}
            <code>pending_phase_11_inventory</code> until warehouse stock ledgers are implemented.
          </li>
          <li>
            Phase 15 (Accounts Payable): Matched supplier invoices remain marked{" "}
            <code>pending_phase_15_accounts</code> until AP ledger and payment workflows are
            implemented.
          </li>
        </ul>
      </div>
    </div>
  );
}
