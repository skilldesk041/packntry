import { FactoryShell } from "@/components/factory/FactoryShell";
import { CrmStatusPill } from "@/components/factory/CrmStatusPill";
import { QuotationSelectButton } from "@/components/factory/PurchaseOperationsClients";
import { getQuotationComparison } from "@/modules/manufacturing/purchase-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default function QuotationComparisonPage() {
  return (
    <FactoryShell
      pageTitle="Quotation Comparison"
      breadcrumbs={[
        { label: "Factory", href: "/factory" },
        { label: "Purchase", href: "/factory/purchase" },
        { label: "Comparison" },
      ]}
      requiredPermission={PERMISSION_CODES.FACTORY_PURCHASE_READ}
    >
      {(ctx) => <ComparisonContent organizationId={ctx.organizationId} />}
    </FactoryShell>
  );
}

async function ComparisonContent({ organizationId }: { organizationId: string }) {
  const { quotations, lines } = await getQuotationComparison(organizationId);

  return (
    <div className="space-y-6">
      <div className="rounded-xl border border-border bg-surface p-4">
        <h2 className="text-sm font-semibold text-foreground">
          Side-by-Side Quotation Ranking (Sorted by Lowest Total)
        </h2>
        <div className="mt-3 overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="border-b border-border text-xs uppercase text-muted-foreground">
              <tr>
                <th className="py-2 pr-4">Supplier</th>
                <th className="py-2 pr-4">Reference</th>
                <th className="py-2 pr-4">Lead Time</th>
                <th className="py-2 pr-4">Freight</th>
                <th className="py-2 pr-4">Total</th>
                <th className="py-2 pr-4">Status</th>
                <th className="py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {quotations.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-6 text-center text-muted-foreground">
                    No quotations available to compare.
                  </td>
                </tr>
              ) : (
                quotations.map((q) => (
                  <tr key={q.id}>
                    <td className="py-2.5 pr-4 font-medium">{q.supplierName}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs">{q.quotationReference}</td>
                    <td className="py-2.5 pr-4 text-xs">{q.deliveryLeadTimeDays} days</td>
                    <td className="py-2.5 pr-4 text-xs">INR {q.freightCharges}</td>
                    <td className="py-2.5 pr-4 font-semibold">INR {q.totalAmount}</td>
                    <td className="py-2.5 pr-4">
                      <CrmStatusPill status={q.status} />
                    </td>
                    <td className="py-2.5">
                      {q.status !== "selected" ? (
                        <QuotationSelectButton quotationId={q.id} />
                      ) : (
                        <span className="text-xs font-medium text-primary">Selected</span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {lines.length > 0 ? (
        <div className="rounded-xl border border-border bg-surface p-4">
          <h2 className="text-sm font-semibold text-foreground">
            Normalized Base Unit Cost Comparison
          </h2>
          <div className="mt-3 overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-border uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Material</th>
                  <th className="py-2 pr-4">Unit</th>
                  <th className="py-2 pr-4">Qty</th>
                  <th className="py-2 pr-4">Quoted Unit Price</th>
                  <th className="py-2 pr-4">Normalized Base Unit Cost</th>
                  <th className="py-2">Line Total</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {lines.map((l) => (
                  <tr key={l.id}>
                    <td className="py-2 pr-4">
                      {l.productCode} — {l.productName}
                    </td>
                    <td className="py-2 pr-4">{l.unitCode}</td>
                    <td className="py-2 pr-4">{l.quantity}</td>
                    <td className="py-2 pr-4">INR {l.unitPrice}</td>
                    <td className="py-2 pr-4 font-semibold text-primary">
                      INR {l.normalizedBaseUnitCost}
                    </td>
                    <td className="py-2">INR {l.lineTotal}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      ) : null}
    </div>
  );
}
