import { FactoryShell } from "@/components/factory/FactoryShell";
import { PaymentsClient } from "@/components/factory/FinanceClients";
import { listPaymentsAndSettlements } from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function RazorpayTransactionsPage() {
  return (
    <FactoryShell
      pageTitle="Razorpay Transactions & Gateway Clearing"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Accounts & Finance", href: "/factory/accounts" },
        { label: "Razorpay" },
      ]}
      requiredPermission={PERMISSION_CODES.FINANCE_PAYMENTS_VIEW}
    >
      {async (ctx) => {
        const data = await listPaymentsAndSettlements(ctx);
        return (
          <div className="space-y-6">
            <PaymentsClient initialTransactions={data.transactions} />
            <div className="overflow-x-auto rounded-xl border border-border bg-surface">
              <div className="border-b border-border px-4 py-3 font-semibold text-sm">
                Gateway Settlements ({data.settlements.length})
              </div>
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5">Settlement Ref</th>
                    <th className="px-4 py-2.5 text-right">Gross</th>
                    <th className="px-4 py-2.5 text-right">Deductions</th>
                    <th className="px-4 py-2.5 text-right">Net Settled</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.settlements.map((s) => (
                    <tr key={s.id}>
                      <td className="px-4 py-2 font-mono text-xs">{s.gatewaySettlementRef}</td>
                      <td className="px-4 py-2 text-right font-mono">₹{s.grossAmount}</td>
                      <td className="px-4 py-2 text-right font-mono">₹{s.deductionsAmount}</td>
                      <td className="px-4 py-2 text-right font-mono font-semibold">
                        ₹{s.netSettledAmount}
                      </td>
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
