import { FactoryShell } from "@/components/factory/FactoryShell";
import { listInvoices } from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function CreditDebitNotesPage() {
  return (
    <FactoryShell
      pageTitle="Credit & Debit Notes"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Accounts & Finance", href: "/factory/accounts" },
        { label: "Credit & Debit Notes" },
      ]}
      requiredPermission={PERMISSION_CODES.FINANCE_INVOICES_VIEW}
    >
      {async (ctx) => {
        const data = await listInvoices(ctx);
        return (
          <div className="grid gap-6 lg:grid-cols-2">
            <div className="overflow-x-auto rounded-xl border border-border bg-surface">
              <div className="border-b border-border px-4 py-3 font-semibold text-sm">
                Credit Notes ({data.creditNotes.length})
              </div>
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5">Note #</th>
                    <th className="px-4 py-2.5">Reason</th>
                    <th className="px-4 py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.creditNotes.map((cn) => (
                    <tr key={cn.id}>
                      <td className="px-4 py-2 font-mono text-xs">{cn.creditNoteNumber}</td>
                      <td className="px-4 py-2">{cn.reason}</td>
                      <td className="px-4 py-2 text-right font-mono">₹{cn.amount}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="overflow-x-auto rounded-xl border border-border bg-surface">
              <div className="border-b border-border px-4 py-3 font-semibold text-sm">
                Debit Notes ({data.debitNotes.length})
              </div>
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5">Note #</th>
                    <th className="px-4 py-2.5">Reason</th>
                    <th className="px-4 py-2.5 text-right">Amount</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.debitNotes.map((dn) => (
                    <tr key={dn.id}>
                      <td className="px-4 py-2 font-mono text-xs">{dn.debitNoteNumber}</td>
                      <td className="px-4 py-2">{dn.reason}</td>
                      <td className="px-4 py-2 text-right font-mono">₹{dn.amount}</td>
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
