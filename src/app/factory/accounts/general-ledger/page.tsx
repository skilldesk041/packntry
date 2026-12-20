import { FactoryShell } from "@/components/factory/FactoryShell";
import {
  getExtendedFinanceReports,
  listJournalEntries,
} from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export default async function GeneralLedgerPage() {
  return (
    <FactoryShell
      pageTitle="General Ledger & Trial Balance"
      breadcrumbs={[
        { label: "Factory Portal", href: "/factory" },
        { label: "Accounts & Finance", href: "/factory/accounts" },
        { label: "General Ledger" },
      ]}
      requiredPermission={PERMISSION_CODES.FINANCE_JOURNALS_VIEW}
    >
      {async (ctx) => {
        const [reports, entries] = await Promise.all([
          getExtendedFinanceReports(ctx),
          listJournalEntries(ctx),
        ]);
        return (
          <div className="space-y-6">
            <div className="overflow-x-auto rounded-xl border border-border bg-surface">
              <div className="border-b border-border px-4 py-3 font-semibold text-sm">
                Trial Balance (Debit: ₹{reports.trialTotals.totalDebits} · Credit: ₹
                {reports.trialTotals.totalCredits})
              </div>
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Code</th>
                    <th className="px-4 py-3">Account</th>
                    <th className="px-4 py-3">Category</th>
                    <th className="px-4 py-3 text-right">Debit</th>
                    <th className="px-4 py-3 text-right">Credit</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {reports.trialBalance.map((row) => (
                    <tr key={row.accountCode}>
                      <td className="px-4 py-2 font-mono text-xs">{row.accountCode}</td>
                      <td className="px-4 py-2 font-medium">{row.name}</td>
                      <td className="px-4 py-2 capitalize">{row.category.replace("_", " ")}</td>
                      <td className="px-4 py-2 text-right font-mono">{row.debitBalance}</td>
                      <td className="px-4 py-2 text-right font-mono">{row.creditBalance}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="overflow-x-auto rounded-xl border border-border bg-surface">
              <div className="border-b border-border px-4 py-3 font-semibold text-sm">
                Recent General Ledger Postings ({entries.length})
              </div>
              <table className="w-full text-left text-sm">
                <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-3">Entry #</th>
                    <th className="px-4 py-3">Date</th>
                    <th className="px-4 py-3">Narration</th>
                    <th className="px-4 py-3 text-right">Amount</th>
                    <th className="px-4 py-3">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {entries.map((e) => (
                    <tr key={e.id}>
                      <td className="px-4 py-2 font-mono text-xs">{e.entryNumber}</td>
                      <td className="px-4 py-2">{e.postingDate}</td>
                      <td className="px-4 py-2">{e.narration}</td>
                      <td className="px-4 py-2 text-right font-mono">₹{e.totalDebit}</td>
                      <td className="px-4 py-2 capitalize">{e.status}</td>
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
