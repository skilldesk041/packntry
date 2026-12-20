import Link from "next/link";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { CrmStatusPill } from "@/components/factory/CrmStatusPill";
import { listPurchaseOrders } from "@/modules/manufacturing/purchase-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function PurchaseOrdersListPage() {
  return (
    <FactoryShell
      pageTitle="Purchase Orders"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Purchase", href: "/factory/purchase" },
        { label: "Orders" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_PURCHASE_ORDERS_READ}
    >
      {(ctx) => <PurchaseOrdersListContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}

async function PurchaseOrdersListContent({ organizationId }: { organizationId: string }) {
  const rows = await listPurchaseOrders(organizationId);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Server-computed Purchase Orders with revision tracking and fulfillment status.
        </p>
        <Link
          href="/factory/purchase/orders/new"
          className="inline-flex h-9 items-center rounded-md bg-primary px-4 text-sm font-medium text-white hover:bg-primary/90"
        >
          New Purchase Order
        </Link>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">PO Number</th>
              <th className="px-4 py-3">Supplier</th>
              <th className="px-4 py-3">Order Date</th>
              <th className="px-4 py-3">Expected Delivery</th>
              <th className="px-4 py-3">Grand Total</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={6} className="px-4 py-8 text-center text-muted-foreground">
                  No purchase orders created yet.
                </td>
              </tr>
            ) : (
              rows.map((po) => (
                <tr key={po.id} className="hover:bg-muted/20">
                  <td className="px-4 py-3 font-mono text-xs">
                    <Link
                      href={`/factory/purchase/orders/${po.id}`}
                      className="text-primary hover:underline"
                    >
                      {po.poNumber}
                    </Link>
                  </td>
                  <td className="px-4 py-3 font-medium">{po.supplierName}</td>
                  <td className="px-4 py-3 text-xs">{po.orderDate}</td>
                  <td className="px-4 py-3 text-xs">{po.expectedDeliveryDate}</td>
                  <td className="px-4 py-3 font-medium">INR {po.grandTotal}</td>
                  <td className="px-4 py-3">
                    <CrmStatusPill status={po.status} />
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}
