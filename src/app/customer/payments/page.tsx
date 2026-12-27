import type { Metadata } from "next";
import { CreditCard } from "lucide-react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { formatCustomerDateTime } from "@/components/customer/order-status";
import { EmptyState } from "@/components/feedback/Feedback";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatINR } from "@/lib/utils";
import { getCustomerPaymentHistory } from "@/modules/commerce/customer-portal-service";
import { getSession } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "Payments & Refunds — Customer Portal",
  robots: { index: false, follow: false },
};

async function PaymentsContent() {
  const session = await getSession();
  if (!session) redirect("/customer/login");
  if (session.status !== "active" || !session.emailVerified) {
    redirect("/auth/verify-email?next=%2Fcustomer%2Fpayments");
  }

  const payments = await getCustomerPaymentHistory(session.userId, session.email);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground">
            Payments &amp; Refunds ({payments.length})
          </h1>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Verified payment transactions across your PacknTry orders.
          </p>
        </div>
        <Link href="/customer/returns">
          <Button size="sm" variant="outline">
            View Returns &amp; Refunds
          </Button>
        </Link>
      </div>

      {payments.length === 0 ? (
        <section className="rounded-2xl border border-border bg-surface p-6 shadow-sm">
          <EmptyState
            title="No Payment Transactions"
            description="Completed and pending online payments for your orders will appear here."
          />
        </section>
      ) : (
        <div className="space-y-3">
          {payments.map((p) => (
            <article
              key={p.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-border bg-surface p-4 shadow-sm"
            >
              <div className="flex min-w-0 items-center gap-3">
                <div className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-muted-surface text-brand-primary">
                  <CreditCard className="h-5 w-5" aria-hidden="true" />
                </div>
                <div className="min-w-0 space-y-0.5">
                  <p className="truncate font-mono text-sm font-bold text-foreground">
                    {p.paymentNumber}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">
                    <span className="capitalize">{p.gateway}</span>
                    {" · "}
                    {formatCustomerDateTime(p.createdAt)}
                  </p>
                  {p.gatewayPaymentId && (
                    <p className="truncate font-mono text-[11px] text-muted-foreground">
                      Payment ID: {p.gatewayPaymentId}
                    </p>
                  )}
                </div>
              </div>
              <div className="flex flex-col items-end gap-1">
                <span className="text-sm font-bold tabular-nums text-foreground sm:text-base">
                  {formatINR(p.amount)}
                </span>
                <StatusBadge
                  status={
                    p.status === "captured"
                      ? "active"
                      : p.status === "failed"
                        ? "failed"
                        : "pending"
                  }
                  label={p.status === "captured" ? "Paid" : p.status}
                />
              </div>
            </article>
          ))}
        </div>
      )}
    </div>
  );
}

export default function CustomerPaymentsPage() {
  return (
    <Suspense
      fallback={<div className="py-8 text-sm text-muted-foreground">Loading payments...</div>}
    >
      <PaymentsContent />
    </Suspense>
  );
}
