import Link from "next/link";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { CrmStatusPill } from "@/components/factory/CrmStatusPill";
import { SupplierStatusActions } from "@/components/factory/PurchaseWorkflowClients";
import { getSupplierDetail } from "@/modules/manufacturing/purchase-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function SupplierDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <FactoryShell
      pageTitle="Supplier Profile"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Purchase", href: "/factory/purchase" },
        { label: "Suppliers", href: "/factory/purchase/suppliers" },
        { label: "Detail" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_PURCHASE_SUPPLIERS_READ}
    >
      {(ctx) => <SupplierDetailContent organizationId={ctx.organizationId} params={params} />}
    </FactoryShell>
  );
}

async function SupplierDetailContent({
  organizationId,
  params,
}: {
  organizationId: string;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const detail = await getSupplierDetail(organizationId, id);
  const { supplier, contacts, addresses, materials, orders, invoices, discrepancies } = detail;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-border bg-surface p-5">
        <div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-xs text-muted-foreground">{supplier.supplierCode}</span>
            <CrmStatusPill status={supplier.status} />
          </div>
          <h1 className="mt-1 text-xl font-semibold text-foreground">{supplier.legalName}</h1>
          <p className="text-sm text-muted-foreground">
            GSTIN: {supplier.gstin || "Unregistered"} | Payment:{" "}
            {supplier.paymentTerm.replace(/_/g, " ")} | Lead Time: {supplier.defaultLeadTimeDays}d
          </p>
        </div>
        <SupplierStatusActions supplierId={supplier.id} currentStatus={supplier.status} />
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-border bg-surface p-4">
          <h2 className="text-sm font-semibold text-foreground">Contacts ({contacts.length})</h2>
          <div className="mt-3 space-y-2 text-sm">
            {contacts.length === 0 ? (
              <p className="text-xs text-muted-foreground">No contacts recorded.</p>
            ) : (
              contacts.map((c) => (
                <div key={c.id} className="rounded border border-border p-2.5">
                  <p className="font-medium">{c.fullName}</p>
                  <p className="text-xs text-muted-foreground">
                    {c.email || "—"} | {c.phone || "—"}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <h2 className="text-sm font-semibold text-foreground">Addresses ({addresses.length})</h2>
          <div className="mt-3 space-y-2 text-sm">
            {addresses.length === 0 ? (
              <p className="text-xs text-muted-foreground">No addresses recorded.</p>
            ) : (
              addresses.map((a) => (
                <div key={a.id} className="rounded border border-border p-2.5">
                  <p className="font-medium capitalize">{a.addressType}</p>
                  <p className="text-xs text-muted-foreground">
                    {a.line1}, {a.city}, {a.state} - {a.postalCode}
                  </p>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

      <div className="rounded-xl border border-border bg-surface p-4">
        <h2 className="text-sm font-semibold text-foreground">
          Supplied Materials ({materials.length})
        </h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-border text-muted-foreground">
              <tr>
                <th className="py-2">Product</th>
                <th className="py-2">Unit</th>
                <th className="py-2">MOQ</th>
                <th className="py-2">Last Quote</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {materials.map((m) => (
                <tr key={m.id}>
                  <td className="py-2">
                    {m.productCode} — {m.productName}
                  </td>
                  <td className="py-2">{m.unitCode}</td>
                  <td className="py-2">{m.minOrderQuantity}</td>
                  <td className="py-2">{m.lastQuotedPrice || "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2">
        <div className="rounded-xl border border-border bg-surface p-4">
          <h2 className="text-sm font-semibold text-foreground">
            Recent Purchase Orders ({orders.length})
          </h2>
          <div className="mt-3 space-y-2 text-xs">
            {orders.map((o) => (
              <Link
                key={o.id}
                href={`/factory/purchase/orders/${o.id}`}
                className="flex items-center justify-between rounded border border-border p-2.5 hover:bg-muted/30"
              >
                <span className="font-mono font-medium text-primary">{o.poNumber}</span>
                <span>INR {o.grandTotal}</span>
                <CrmStatusPill status={o.status} />
              </Link>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4">
          <h2 className="text-sm font-semibold text-foreground">
            Invoices ({invoices.length}) & Discrepancies ({discrepancies.length})
          </h2>
          <div className="mt-3 space-y-2 text-xs">
            {invoices.map((inv) => (
              <div
                key={inv.id}
                className="flex items-center justify-between rounded border border-border p-2.5"
              >
                <span className="font-mono">{inv.supplierInvoiceNumber}</span>
                <span>INR {inv.totalAmount}</span>
                <CrmStatusPill status={inv.matchStatus === "matched" ? "approved" : "pending"} />
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
