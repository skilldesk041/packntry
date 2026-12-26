import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EmptyState } from "@/components/feedback/Feedback";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatINR } from "@/lib/utils";
import { getCustomerOrdersList } from "@/modules/commerce/customer-portal-service";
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

  const orders = await getCustomerOrdersList(session.userId, session.email);
  const paidOrders = orders.filter((o) => o.paymentStatus === "captured");

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>Order Invoices &amp; Receipts ({paidOrders.length})</CardTitle>
        <Link href="/customer/profile">
          <Button size="sm" variant="outline">
            Update GSTIN / Billing Details
          </Button>
        </Link>
      </CardHeader>
      <CardContent>
        {paidOrders.length === 0 ? (
          <EmptyState
            title="No Invoices Issued Yet"
            description="Invoices are generated from verified, completed orders. Add your GSTIN under My Profile for B2B billing."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Order #</th>
                  <th className="py-2 pr-4">Payment Ref</th>
                  <th className="py-2 pr-4 text-right">Amount</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {paidOrders.map((ord) => (
                  <tr key={ord.id}>
                    <td className="py-2.5 pr-4 font-mono text-xs font-medium">{ord.orderNumber}</td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-muted-foreground">
                      {ord.razorpayPaymentId ?? "—"}
                    </td>
                    <td className="py-2.5 pr-4 text-right font-semibold tabular-nums">
                      {formatINR(ord.totalAmount)}
                    </td>
                    <td className="py-2.5 pr-4">
                      <StatusBadge status="active" label="Paid" />
                    </td>
                    <td className="py-2.5 font-mono text-xs text-muted-foreground">
                      {ord.createdAt.toISOString().slice(0, 10)}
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

export default function CustomerInvoicesPage() {
  return (
    <Suspense
      fallback={<div className="py-8 text-sm text-muted-foreground">Loading invoices...</div>}
    >
      <InvoicesContent />
    </Suspense>
  );
}
