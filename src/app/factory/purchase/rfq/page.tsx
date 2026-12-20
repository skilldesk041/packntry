import { FactoryShell } from "@/components/factory/FactoryShell";
import { CrmStatusPill } from "@/components/factory/CrmStatusPill";
import { RfqCreateForm } from "@/components/factory/PurchaseOperationsClients";
import { listRfqs, listSuppliers } from "@/modules/manufacturing/purchase-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function PurchaseRfqPage() {
  return (
    <FactoryShell
      pageTitle="Request for Quotations (RFQ)"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Purchase", href: "/factory/purchase" },
        { label: "RFQ" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_PURCHASE_READ}
    >
      {(ctx) => <RfqContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}

async function RfqContent({ organizationId }: { organizationId: string }) {
  const [rfqs, supplierList] = await Promise.all([
    listRfqs(organizationId),
    listSuppliers(organizationId),
  ]);

  return (
    <div className="space-y-6">
      <RfqCreateForm suppliers={supplierList} />

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">RFQ Number</th>
              <th className="px-4 py-3">Title</th>
              <th className="px-4 py-3">Issue Date</th>
              <th className="px-4 py-3">Deadline</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {rfqs.length === 0 ? (
              <tr>
                <td colSpan={5} className="px-4 py-8 text-center text-muted-foreground">
                  No RFQs issued yet.
                </td>
              </tr>
            ) : (
              rfqs.map((r) => (
                <tr key={r.id}>
                  <td className="px-4 py-3 font-mono text-xs">{r.rfqNumber}</td>
                  <td className="px-4 py-3 font-medium">{r.title}</td>
                  <td className="px-4 py-3 text-xs">{r.issueDate}</td>
                  <td className="px-4 py-3 text-xs">{r.responseDeadline}</td>
                  <td className="px-4 py-3">
                    <CrmStatusPill status={r.status} />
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
