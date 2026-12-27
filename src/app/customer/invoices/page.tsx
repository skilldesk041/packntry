import type { Metadata } from "next";
import { FileText, Printer } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { formatCustomerDate } from "@/components/customer/order-status";
import { EmptyState } from "@/components/feedback/Feedback";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatINR } from "@/lib/utils";
import { getCustomerInvoicesList } from "@/modules/commerce/customer-orders-service";
import { getSession } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "Invoices — Customer Portal",
  robots: { index: false, follow: false },
};

async function InvoicesContent() {
  const session = await getSession();
  if (!session) redirect("/customer/login");
  if (session.status !== "active" || !session.emailVerified) {
    redirect("/auth/verify-email?next=%2Fcustomer%2Finvoices");
  }

  const paidOrders = await getCustomerInvoicesList(session.userId, session.email);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            Invoices &amp; Receipts ({paidOrders.length})
          </h1>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Download or print GST receipts for your verified orders.
          </p>
        </div>
        <Link href="/customer/profile">
          <Button size="sm" variant="outline">
            Update GSTIN / Billing
          </Button>
        </Link>
      </div>

      {paidOrders.length === 0 ? (
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
          <EmptyState
            title="No Invoices Issued Yet"
            description="Invoices are generated from verified, completed orders. Add your GSTIN under My Profile for B2B billing."
          />
        </section>
      ) : (
        <div className="space-y-3">
          {paidOrders.map((ord) => (
            <article
              key={ord.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-light-green text-brand-primary">
                  <FileText className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0">
                  <p className="truncate font-mono text-sm font-bold text-foreground">
                    #{ord.orderNumber}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    {formatCustomerDate(ord.createdAt)}
                    {ord.razorpayPaymentId ? ` · Ref: ${ord.razorpayPaymentId}` : ""}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="text-sm font-bold tabular-nums text-foreground">
                    {formatINR(ord.totalAmount)}
                  </p>
                  <StatusBadge status="active" label="Paid" />
                </div>
                <Link href={`/customer/orders/${ord.id}?print=1`}>
                  <Button
                    size="sm"
                    variant="outline"
                    leftIcon={<Printer className="h-3.5 w-3.5" />}
                  >
                    Print
                  </Button>
                </Link>
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default function CustomerInvoicesPage() {
  return (
    <Suspense
      fallback={<div className="py-8 text-sm text-muted-foreground">Loading invoices...</div>}
    >
      <InvoicesContent />
    </Suspense>
  );
}
