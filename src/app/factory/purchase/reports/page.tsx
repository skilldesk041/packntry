import { FactoryShell } from "@/components/factory/FactoryShell";
import { getPurchaseDashboardSummary } from "@/modules/manufacturing/purchase-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function PurchaseReportsPage() {
  return (
    <FactoryShell
      pageTitle="Procurement Reports"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Purchase", href: "/factory/purchase" },
        { label: "Reports" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_PURCHASE_REPORTS_READ}
    >
      {(ctx) => <PurchaseReportsContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}

async function PurchaseReportsContent({ organizationId }: { organizationId: string }) {
  const summary = await getPurchaseDashboardSummary(organizationId);

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-border bg-surface p-5">
        <h2 className="text-base font-semibold text-foreground">
          Verified Procurement Commitments vs Recorded Invoices
        </h2>
        <p className="mt-1 text-xs text-muted-foreground">
          Calculated directly from persisted PostgreSQL records in manufacturing.purchase_orders and
          manufacturing.supplier_invoices.
        </p>

        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-border p-3">
            <p className="text-xs text-muted-foreground">Approved PO Commitments</p>
            <p className="mt-1 text-lg font-bold">INR {summary.approvedPoCommitmentValue}</p>
          </div>
          <div className="rounded-lg border border-border p-3">
            <p className="text-xs text-muted-foreground">Recorded Supplier Invoices</p>
            <p className="mt-1 text-lg font-bold">INR {summary.recordedSupplierInvoiceValue}</p>
          </div>
          <div className="rounded-lg border border-border p-3">
            <p className="text-xs text-muted-foreground">Open Discrepancies / Match Holds</p>
            <p className="mt-1 text-lg font-bold">
              {summary.openDiscrepancies} / {summary.mismatchInvoices}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
