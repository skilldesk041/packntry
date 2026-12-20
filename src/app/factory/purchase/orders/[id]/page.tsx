import { FactoryShell } from "@/components/factory/FactoryShell";
import { CrmStatusPill } from "@/components/factory/CrmStatusPill";
import { PurchaseOrderActions } from "@/components/factory/PurchaseWorkflowClients";
import { getPurchaseOrderDetail } from "@/modules/manufacturing/purchase-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function PurchaseOrderDetailPage({ params }: { params: Promise<{ id: string }> }) {
  return (
    <FactoryShell
      pageTitle="Purchase Order"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Purchase", href: "/factory/purchase" },
        { label: "Orders", href: "/factory/purchase/orders" },
        { label: "Detail" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_PURCHASE_ORDERS_READ}
    >
      {(ctx) => <PurchaseOrderDetailContent organizationId={ctx.organizationId} params={params} />}
    </FactoryShell>
  );
}

async function PurchaseOrderDetailContent({
  organizationId,
  params,
}: {
  organizationId: string;
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const { po, supplier, lines, receipts, invoices } = await getPurchaseOrderDetail(
    organizationId,
    id
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4 rounded-xl border border-border bg-surface p-5">
        <div>
          <div className="flex items-center gap-3">
            <span className="font-mono text-sm font-bold text-foreground">{po.poNumber}</span>
            <span className="text-xs text-muted-foreground">Rev {po.revisionNumber}</span>
            <CrmStatusPill status={po.status} />
          </div>
          <p className="mt-1 text-base font-semibold text-foreground">
            {supplier?.legalName ?? "Supplier"}
          </p>
          <p className="text-xs text-muted-foreground">
            Order Date: {po.orderDate} | Expected Delivery: {po.expectedDeliveryDate} | Terms:{" "}
            {po.paymentTerm.replace(/_/g, " ")}
          </p>
        </div>
        <PurchaseOrderActions purchaseOrderId={po.id} status={po.status} />
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Material</th>
              <th className="px-4 py-3">Ordered</th>
              <th className="px-4 py-3">Accepted</th>
              <th className="px-4 py-3">Billed</th>
              <th className="px-4 py-3">Unit Price</th>
              <th className="px-4 py-3">Tax</th>
              <th className="px-4 py-3">Line Total</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {lines.map((l) => (
              <tr key={l.id}>
                <td className="px-4 py-3">
                  <p className="font-medium">{l.productName}</p>
                  <p className="font-mono text-xs text-muted-foreground">{l.productCode}</p>
                </td>
                <td className="px-4 py-3">
                  {l.orderedQuantity} {l.unitCode}
                </td>
                <td className="px-4 py-3">{l.receivedQuantity}</td>
                <td className="px-4 py-3">{l.billedQuantity}</td>
                <td className="px-4 py-3">INR {l.unitPrice}</td>
                <td className="px-4 py-3">INR {l.lineTaxAmount}</td>
                <td className="px-4 py-3 font-medium">INR {l.lineTotal}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="grid gap-4 md:grid-cols-3">
        <div className="rounded-xl border border-border bg-surface p-4 text-sm">
          <h2 className="font-semibold text-foreground">Totals Summary</h2>
          <div className="mt-2 space-y-1 text-xs">
            <div className="flex justify-between">
              <span className="text-muted-foreground">Subtotal</span>
              <span>INR {po.subtotalAmount}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Discount</span>
              <span>INR {po.discountTotal}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Tax</span>
              <span>INR {po.taxTotal}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-muted-foreground">Freight + Other</span>
              <span>INR {(Number(po.freightCharges) + Number(po.otherCharges)).toFixed(2)}</span>
            </div>
            <div className="flex justify-between border-t border-border pt-1 font-bold text-foreground">
              <span>Grand Total</span>
              <span>INR {po.grandTotal}</span>
            </div>
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4 text-xs">
          <h2 className="text-sm font-semibold text-foreground">
            Goods Receipts ({receipts.length})
          </h2>
          <div className="mt-2 space-y-1.5">
            {receipts.map((r) => (
              <div key={r.id} className="flex justify-between rounded border border-border p-2">
                <span className="font-mono">{r.grnNumber}</span>
                <span>{r.receiptDate}</span>
                <CrmStatusPill status={r.status} />
              </div>
            ))}
          </div>
        </div>

        <div className="rounded-xl border border-border bg-surface p-4 text-xs">
          <h2 className="text-sm font-semibold text-foreground">
            Supplier Bills ({invoices.length})
          </h2>
          <div className="mt-2 space-y-1.5">
            {invoices.map((inv) => (
              <div key={inv.id} className="flex justify-between rounded border border-border p-2">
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
