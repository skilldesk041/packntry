import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EmptyState } from "@/components/feedback/Feedback";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatINR } from "@/lib/utils";
import { getCustomerPaymentHistory } from "@/modules/commerce/customer-portal-service";
import { getSession } from "@/server/auth/guards";

export const metadata: Metadata = {
  title: "Payment History — Customer Portal",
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
    <Card>
      <CardHeader>
        <CardTitle>Payment History ({payments.length})</CardTitle>
      </CardHeader>
      <CardContent>
        {payments.length === 0 ? (
          <EmptyState
            title="No Payment Transactions"
            description="Completed and pending online payments for your orders will appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Reference #</th>
                  <th className="py-2 pr-4">Gateway</th>
                  <th className="py-2 pr-4">Payment ID</th>
                  <th className="py-2 pr-4 text-right">Amount</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-4 font-mono text-xs font-medium">{p.paymentNumber}</td>
                    <td className="py-2.5 pr-4 capitalize text-muted-foreground">{p.gateway}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-muted-foreground">
                      {p.gatewayPaymentId ?? "—"}
                    </td>
                    <td className="py-2.5 pr-4 text-right font-semibold tabular-nums">
                      {formatINR(p.amount)}
                    </td>
                    <td className="py-2.5 pr-4">
                      <StatusBadge
                        status={
                          p.status === "captured"
                            ? "active"
                            : p.status === "failed"
                              ? "failed"
                              : "pending"
                        }
                        label={p.status}
                      />
                    </td>
                    <td className="py-2.5 font-mono text-xs text-muted-foreground">
                      {p.createdAt.toISOString().slice(0, 10)}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </CardContent>
    </Card>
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
