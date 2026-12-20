import Link from "next/link";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { CrmStatusPill } from "@/components/factory/CrmStatusPill";
import { listQuotations } from "@/modules/manufacturing/purchase-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function PurchaseQuotationsPage() {
  return (
    <FactoryShell
      pageTitle="Supplier Quotations"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Purchase", href: "/factory/purchase" },
        { label: "Quotations" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_PURCHASE_READ}
    >
      {(ctx) => <QuotationsContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}

async function QuotationsContent({ organizationId }: { organizationId: string }) {
  const rows = await listQuotations(organizationId);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          Supplier quotes recorded against RFQs or direct enquiries.
        </p>
        <Link
          href="/factory/purchase/comparison"
          className="inline-flex h-9 items-center rounded-md border border-border bg-surface px-4 text-sm font-medium hover:bg-muted"
        >
          Compare Quotations
        </Link>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Quote Ref</th>
              <th className="px-4 py-3">Supplier</th>
              <th className="px-4 py-3">Quote Date</th>
              <th className="px-4 py-3">Valid Until</th>
              <th className="px-4 py-3">Lead Time</th>
              <th className="px-4 py-3">Total (INR)</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                  No supplier quotations recorded yet.
                </td>
              </tr>
            ) : (
              rows.map((q) => (
                <tr key={q.id}>
                  <td className="px-4 py-3 font-mono text-xs">{q.quotationReference}</td>
                  <td className="px-4 py-3 font-medium">{q.supplierName}</td>
                  <td className="px-4 py-3 text-xs">{q.quotationDate}</td>
                  <td className="px-4 py-3 text-xs">{q.validUntil}</td>
                  <td className="px-4 py-3 text-xs">{q.deliveryLeadTimeDays}d</td>
                  <td className="px-4 py-3 font-medium">INR {q.totalAmount}</td>
                  <td className="px-4 py-3">
                    <CrmStatusPill status={q.status} />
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
