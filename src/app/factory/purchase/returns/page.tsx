import { FactoryShell } from "@/components/factory/FactoryShell";
import { CrmStatusPill } from "@/components/factory/CrmStatusPill";
import { listPurchaseReturns } from "@/modules/manufacturing/purchase-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function PurchaseReturnsPage() {
  return (
    <FactoryShell
      pageTitle="Purchase Returns"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Purchase", href: "/factory/purchase" },
        { label: "Returns" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_PURCHASE_READ}
    >
      {(ctx) => <PurchaseReturnsContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}

async function PurchaseReturnsContent({ organizationId }: { organizationId: string }) {
  const rows = await listPurchaseReturns(organizationId);

  return (
    <div className="overflow-x-auto rounded-xl border border-border bg-surface">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
          <tr>
            <th className="px-4 py-3">Return #</th>
            <th className="px-4 py-3">GRN #</th>
            <th className="px-4 py-3">PO #</th>
            <th className="px-4 py-3">Supplier</th>
            <th className="px-4 py-3">Return Date</th>
            <th className="px-4 py-3">Amount</th>
            <th className="px-4 py-3">Status</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.length === 0 ? (
            <tr>
              <td colSpan={7} className="px-4 py-8 text-center text-muted-foreground">
                No purchase returns recorded.
              </td>
            </tr>
          ) : (
            rows.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-3 font-mono text-xs">{r.returnNumber}</td>
                <td className="px-4 py-3 font-mono text-xs">{r.grnNumber}</td>
                <td className="px-4 py-3 font-mono text-xs">{r.poNumber}</td>
                <td className="px-4 py-3 font-medium">{r.supplierName}</td>
                <td className="px-4 py-3 text-xs">{r.returnDate}</td>
                <td className="px-4 py-3">INR {r.totalReturnAmount}</td>
                <td className="px-4 py-3">
                  <CrmStatusPill status={r.status} />
                </td>
              </tr>
            ))
          )}
        </tbody>
      </table>
    </div>
  );
}
