import { FactoryShell } from "@/components/factory/FactoryShell";
import { getFinanceDashboard, listInvoices } from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function SalesAccountingPage() {
  return (
    <FactoryShell
      pageTitle="Sales Accounting & Revenue Recognition"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Accounts & Finance", href: "/factory/accounts" },
        { label: "Sales Accounting" },
      ]}
      requiredPermission={PERMISSION_CODES.FINANCE_VIEW}
    >
      {async (ctx) => {
        const [dash, invData] = await Promise.all([getFinanceDashboard(ctx), listInvoices(ctx)]);
        return (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-3">
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs text-muted-foreground">Gross Taxable Sales</p>
                <p className="mt-1 text-2xl font-bold">₹{dash.kpis.grossSales}</p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs text-muted-foreground">Net Realized Sales</p>
                <p className="mt-1 text-2xl font-bold text-emerald-700">₹{dash.kpis.netSales}</p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs text-muted-foreground">Platform Commission Revenue</p>
                <p className="mt-1 text-2xl font-bold text-primary">
                  ₹{dash.kpis.platformCommissionRevenue}
                </p>
              </div>
            </div>

            <div className="overflow-x-auto rounded-xl border border-border bg-surface">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Invoice #</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Buyer</th>
                    <th className="px-4 py-3 text-right">Taxable</th>
                    <th className="px-4 py-3 text-right">Total</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {invData.invoices.map((inv) => (
                    <tr key={inv.id}>
                      <td className="px-4 py-2 font-mono text-xs">{inv.invoiceNumber}</td>
                      <td className="px-4 py-2">{inv.invoiceDate}</td>
                      <td className="px-4 py-2">{inv.buyerName}</td>
                      <td className="px-4 py-2 text-right font-mono">₹{inv.taxableValue}</td>
                      <td className="px-4 py-2 text-right font-mono">₹{inv.totalAmount}</td>
                      <td className="px-4 py-2 capitalize">{inv.status}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        );
      }}
    </FactoryShell>
  );
}
