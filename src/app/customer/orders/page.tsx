import type { Metadata } from "next";
import { desc, ilike } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EmptyState } from "@/components/feedback/Feedback";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getServerEnv } from "@/config/env";
import { formatINR } from "@/lib/utils";
import { getSession } from "@/server/auth/guards";
import { getDb } from "@/server/db/client";
import { paymentTransactions } from "@/server/db/schema";

export const metadata: Metadata = {
  title: "My Orders — Customer Portal",
  robots: { index: false, follow: false },
};

async function CustomerOrdersContent() {
  const session = await getSession();
  if (!session) redirect("/customer/login");
  if (session.status !== "active" || !session.emailVerified) {
    redirect("/auth/verify-email?next=%2Fcustomer%2Forders");
  }

  let orders: {
    id: string;
    paymentNumber: string;
    gatewayPaymentId: string | null;
    amount: string;
    status: string;
    createdAt: Date;
  }[] = [];

  try {
    if (getServerEnv().DATABASE_URL) {
      const db = getDb();
      orders = await db
        .select({
          id: paymentTransactions.id,
          paymentNumber: paymentTransactions.paymentNumber,
          gatewayPaymentId: paymentTransactions.gatewayPaymentId,
          amount: paymentTransactions.amount,
          status: paymentTransactions.status,
          createdAt: paymentTransactions.createdAt,
        })
        .from(paymentTransactions)
        .where(ilike(paymentTransactions.sourceOrderNumber, `%|${session.email}`))
        .orderBy(desc(paymentTransactions.createdAt))
        .limit(50);
    }
  } catch {
    orders = [];
  }

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle>My Orders ({orders.length})</CardTitle>
        <Link href="/customer/products">
          <Button size="sm">Shop Products</Button>
        </Link>
      </CardHeader>
      <CardContent>
        {orders.length === 0 ? (
          <EmptyState
            title="No Orders Placed Yet"
            description="Orders placed using Razorpay checkout inside the Customer Portal appear here."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Order #</th>
                  <th className="py-2 pr-4">Payment ID</th>
                  <th className="py-2 pr-4 text-right">Amount</th>
                  <th className="py-2 pr-4">Status</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orders.map((ord) => (
                  <tr key={ord.id}>
                    <td className="py-2.5 pr-4 font-mono text-xs font-medium">
                      {ord.paymentNumber}
                    </td>
                    <td className="py-2.5 pr-4 font-mono text-xs text-muted-foreground">
                      {ord.gatewayPaymentId ?? "—"}
                    </td>
                    <td className="py-2.5 pr-4 text-right font-semibold tabular-nums">
                      {formatINR(ord.amount)}
                    </td>
                    <td className="py-2.5 pr-4">
                      <StatusBadge
                        status={
                          ord.status === "captured"
                            ? "active"
                            : ord.status === "failed"
                              ? "failed"
                              : "pending"
                        }
                        label={ord.status}
                      />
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

export default function CustomerOrdersPage() {
  return (
    <Suspense
      fallback={<div className="py-8 text-sm text-muted-foreground">Loading orders...</div>}
    >
      <CustomerOrdersContent />
    </Suspense>
  );
}
