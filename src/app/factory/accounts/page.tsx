import Link from "next/link";
import { FactoryShell } from "@/components/factory/FactoryShell";
import { getFinanceDashboard } from "@/modules/manufacturing/finance-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

const FINANCE_MODULES = [
  {
    href: "/factory/accounts/chart-of-accounts",
    label: "Chart of Accounts",
    desc: "Ledger accounts & internal transfers",
  },
  {
    href: "/factory/accounts/journals",
    label: "Journal Entries",
    desc: "Double-entry ledger & reversals",
  },
  {
    href: "/factory/accounts/invoices",
    label: "GST Invoices & Notes",
    desc: "CGST/SGST/IGST & credit/debit notes",
  },
  { href: "/factory/accounts/tax", label: "GST Tax Config", desc: "HSN/SAC slabs & tax rules" },
  {
    href: "/factory/accounts/payments",
    label: "Payment Reconciliation",
    desc: "Razorpay clearing & settlements",
  },
  {
    href: "/factory/accounts/cod",
    label: "COD Remittances",
    desc: "Cash collected vs bank deposits",
  },
  {
    href: "/factory/accounts/commissions",
    label: "Platform Commissions",
    desc: "Seller-of-Record & fee rules",
  },
  {
    href: "/factory/accounts/settlements",
    label: "Manufacturer Settlements",
    desc: "Cycle statements & payouts",
  },
  {
    href: "/factory/accounts/receivables",
    label: "Customer Receivables",
    desc: "Open invoices & collections",
  },
  {
    href: "/factory/accounts/payables",
    label: "Supplier Payables",
    desc: "Bills & vendor payments",
  },
  {
    href: "/factory/accounts/expenses",
    label: "Operating Expenses",
    desc: "Overhead & expense posting",
  },
  {
    href: "/factory/accounts/refunds",
    label: "Refund Accounting",
    desc: "Limit-checked refund reversals",
  },
  {
    href: "/factory/accounts/periods",
    label: "Financial Periods",
    desc: "Period locking & month-end close",
  },
  {
    href: "/factory/accounts/reports",
    label: "Financial Reports",
    desc: "P&L, Balance Sheet & CSV export",
  },
  {
    href: "/factory/accounts/settings",
    label: "Finance Settings",
    desc: "Mera Vyapar boundary & policies",
  },
];

export default async function FinanceDashboardPage() {
  return (
    <FactoryShell
      pageTitle="Accounts, Finance, GST & Settlements"
      breadcrumbs={[{ label: "Factory Portal", href: "/factory" }, { label: "Accounts & Finance" }]}
      requiredPermission={PERMISSION_CODES.FINANCE_VIEW}
    >
      {async (ctx) => {
        const data = await getFinanceDashboard(ctx);
        const { kpis } = data;
        return (
          <div className="space-y-6">
            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs font-medium text-muted-foreground">Gross Sales / Net Sales</p>
                <p className="mt-1 text-2xl font-bold text-foreground">₹{kpis.grossSales}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Net: ₹{kpis.netSales} · GST: ₹{kpis.totalGstCollected}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs font-medium text-muted-foreground">Cash &amp; Bank Balance</p>
                <p className="mt-1 text-2xl font-bold text-emerald-700">
                  ₹{kpis.cashAndBankBalance}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Payments: ₹{kpis.totalPaymentsReceived} · Refunds: ₹{kpis.totalRefunds}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs font-medium text-muted-foreground">Receivables / Payables</p>
                <p className="mt-1 text-2xl font-bold text-foreground">
                  ₹{kpis.outstandingReceivables}
                </p>
                <p className="mt-1 text-xs text-muted-foreground">
                  AP: ₹{kpis.outstandingPayables} · COD Pending: ₹{kpis.pendingCodCollections}
                </p>
              </div>
              <div className="rounded-xl border border-border bg-surface p-4">
                <p className="text-xs font-medium text-muted-foreground">
                  Net Profit / Settlements
                </p>
                <p className="mt-1 text-2xl font-bold text-primary">₹{kpis.netProfit}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Pending Stl: ₹{kpis.pendingSettlements} · Paid: ₹{kpis.completedSettlements}
                </p>
              </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {FINANCE_MODULES.map((mod) => (
                <Link
                  key={mod.href}
                  href={mod.href}
                  className="rounded-xl border border-border bg-surface p-4 transition-colors hover:border-primary/50 hover:bg-muted/30"
                >
                  <p className="font-semibold text-foreground">{mod.label}</p>
                  <p className="mt-1 text-xs text-muted-foreground">{mod.desc}</p>
                </Link>
              ))}
            </div>
          </div>
        );
      }}
    </FactoryShell>
  );
}
