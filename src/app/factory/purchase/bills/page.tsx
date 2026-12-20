import { FactoryShell } from "@/components/factory/FactoryShell";
import { CrmStatusPill } from "@/components/factory/CrmStatusPill";
import { listDiscrepancies, listSupplierInvoices } from "@/modules/manufacturing/purchase-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function SupplierBillsPage() {
  return (
    <FactoryShell
      pageTitle="Supplier Invoices & Three-Way Matching"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Purchase", href: "/factory/purchase" },
        { label: "Bills" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_PURCHASE_BILLS_READ}
    >
      {(ctx) => <SupplierBillsContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}

async function SupplierBillsContent({ organizationId }: { organizationId: string }) {
  const [invoices, discrepancies] = await Promise.all([
    listSupplierInvoices(organizationId),
    listDiscrepancies(organizationId),
  ]);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-surface p-4 text-xs text-muted-foreground">
        Supplier invoices are validated via Three-Way Matching (PO vs GRN vs Invoice). Accounts
        payable ledger posting and supplier payments are deferred to Phase 15.
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Invoice #</th>
              <th className="px-4 py-3">Supplier</th>
              <th className="px-4 py-3">PO #</th>
              <th className="px-4 py-3">Invoice Date</th>
              <th className="px-4 py-3">Total (INR)</th>
              <th className="px-4 py-3">3-Way Match</th>
              <th className="px-4 py-3">AP Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {invoices.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                  No supplier invoices registered yet.
                </td>
              </tr>
            ) : (
              invoices.map((inv) => (
                <tr key={inv.id}>
                  <td className="px-4 py-3 font-mono text-xs">{inv.supplierInvoiceNumber}</td>
                  <td className="px-4 py-3 font-medium">{inv.supplierName}</td>
                  <td className="px-4 py-3 font-mono text-xs">{inv.poNumber}</td>
                  <td className="px-4 py-3 text-xs">{inv.invoiceDate}</td>
                  <td className="px-4 py-3 font-medium">INR {inv.totalAmount}</td>
                  <td className="px-4 py-3">
                    <CrmStatusPill
                      status={inv.matchStatus === "matched" ? "approved" : "pending"}
                    />
                  </td>
                  <td className="px-4 py-3 text-xs text-muted-foreground">
                    {inv.apPostingStatus.replace(/_/g, " ")}
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      <div className="rounded-xl border border-border bg-surface p-4">
        <h2 className="text-sm font-semibold text-foreground">
          Procurement Discrepancies ({discrepancies.length})
        </h2>
        <div className="mt-3 space-y-2 text-xs">
          {discrepancies.length === 0 ? (
            <p className="text-muted-foreground">No open procurement discrepancies.</p>
          ) : (
            discrepancies.map((d) => (
              <div
                key={d.id}
                className="flex flex-wrap items-center justify-between gap-2 rounded border border-border p-3"
              >
                <div>
                  <p className="font-medium text-foreground">
                    {d.supplierName} — {d.discrepancyType.replace(/_/g, " ")}
                  </p>
                  <p className="text-muted-foreground">{d.description}</p>
                </div>
                <CrmStatusPill status={d.status} />
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
