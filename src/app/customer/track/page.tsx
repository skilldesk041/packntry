import type { Metadata } from "next";
import { desc, ilike } from "drizzle-orm";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Suspense } from "react";
import { EmptyState } from "@/components/feedback/Feedback";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getServerEnv } from "@/config/env";
import { formatINR } from "@/lib/utils";
import { getSession } from "@/server/auth/guards";
import { getDb } from "@/server/db/client";
import { paymentTransactions } from "@/server/db/schema";

export const metadata: Metadata = {
  title: "Track Order — Customer Portal",
  robots: { index: false, follow: false },
};

async function CustomerTrackContent() {
  const session = await getSession();
  if (!session) redirect("/customer/login");
  if (session.status !== "active" || !session.emailVerified) {
    redirect("/auth/verify-email?next=%2Fcustomer%2Ftrack");
  }

  let orders: {
    id: string;
    paymentNumber: string;
    amount: string;
    status: string;
    settlementStatus: string;
    createdAt: Date;
  }[] = [];

  try {
    if (getServerEnv().DATABASE_URL) {
      const db = getDb();
      orders = await db
        .select({
          id: paymentTransactions.id,
          paymentNumber: paymentTransactions.paymentNumber,
          amount: paymentTransactions.amount,
          status: paymentTransactions.status,
          settlementStatus: paymentTransactions.settlementStatus,
          createdAt: paymentTransactions.createdAt,
        })
        .from(paymentTransactions)
        .where(ilike(paymentTransactions.sourceOrderNumber, `%|${session.email}`))
        .orderBy(desc(paymentTransactions.createdAt))
        .limit(20);
    }
  } catch {
    orders = [];
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>Order Tracking</CardTitle>
        </CardHeader>
        <CardContent>
          {orders.length === 0 ? (
            <EmptyState
              title="No Orders to Track"
              description="Once you place an order via /customer/checkout, live payment and fulfillment tracking will appear here."
            />
          ) : (
            <ul className="divide-y divide-border">
              {orders.map((ord) => (
                <li
                  key={ord.id}
                  className="flex flex-wrap items-center justify-between gap-4 py-3 text-sm"
                >
                  <div>
                    <p className="font-mono font-semibold text-foreground">{ord.paymentNumber}</p>
                    <p className="text-xs text-muted-foreground">
                      Placed on {ord.createdAt.toISOString().slice(0, 10)} · {formatINR(ord.amount)}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <StatusBadge
                      status={ord.status === "captured" ? "active" : "pending"}
                      label={ord.status === "captured" ? "Payment Confirmed" : ord.status}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </CardContent>
      </Card>
      <p className="text-xs text-muted-foreground">
        Need courier AWB tracking? Visit{" "}
        <Link href="/customer/support" className="text-brand-primary underline">
          Support
        </Link>{" "}
        with your order number.
      </p>
    </div>
  );
}

export default function CustomerTrackPage() {
  return (
    <Suspense
      fallback={<div className="py-8 text-sm text-muted-foreground">Loading tracking...</div>}
    >
      <CustomerTrackContent />
    </Suspense>
  );
}
