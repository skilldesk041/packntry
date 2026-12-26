import type { Metadata } from "next";
import { desc } from "drizzle-orm";
import Link from "next/link";
import { EmptyState, InlineAlert } from "@/components/feedback/Feedback";
import { SuperAdminShell } from "@/components/su/SuperAdminShell";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle, StatCard } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { getServerEnv } from "@/config/env";
import { formatINR } from "@/lib/utils";
import { getDb } from "@/server/db/client";
import { paymentTransactions } from "@/server/db/schema";
import { getRazorpayPublicSummary } from "@/server/payments/razorpay-config";

export const metadata: Metadata = {
  title: "Payments — Super Admin",
  robots: { index: false, follow: false },
};

function hasDb(): boolean {
  try {
    return Boolean(getServerEnv().DATABASE_URL);
  } catch {
    return false;
  }
}

async function PaymentsMonitoringContent() {
  const rzp = await getRazorpayPublicSummary();

  let txns: {
    id: string;
    paymentNumber: string;
    gateway: string;
    gatewayOrderId: string | null;
    gatewayPaymentId: string | null;
    sourceOrderNumber: string | null;
    amount: string;
    status: string;
    settlementStatus: string;
    createdAt: Date;
  }[] = [];

  if (hasDb()) {
    const db = getDb();
    txns = await db
      .select({
        id: paymentTransactions.id,
        paymentNumber: paymentTransactions.paymentNumber,
        gateway: paymentTransactions.gateway,
        gatewayOrderId: paymentTransactions.gatewayOrderId,
        gatewayPaymentId: paymentTransactions.gatewayPaymentId,
        sourceOrderNumber: paymentTransactions.sourceOrderNumber,
        amount: paymentTransactions.amount,
        status: paymentTransactions.status,
        settlementStatus: paymentTransactions.settlementStatus,
        createdAt: paymentTransactions.createdAt,
      })
      .from(paymentTransactions)
      .orderBy(desc(paymentTransactions.createdAt))
      .limit(100);
  }

  let capturedRevenue = 0;
  let capturedCount = 0;
  let pendingCount = 0;
  let failedCount = 0;

  for (const t of txns) {
    if (t.status === "captured") {
      capturedCount += 1;
      capturedRevenue += Number(t.amount ?? 0);
    } else if (t.status === "pending") {
      pendingCount += 1;
    } else if (t.status === "failed") {
      failedCount += 1;
    }
  }

  return (
    <div className="space-y-6">
      {!rzp.enabled || !rzp.configured ? (
        <InlineAlert variant="warning" title="Razorpay Credentials Required">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              Configure your Razorpay Key ID &amp; Key Secret so Customer Portal checkout can accept
              online payments.
            </span>
            <Link href="/su/integrations">
              <Button size="sm">Configure Razorpay</Button>
            </Link>
          </div>
        </InlineAlert>
      ) : (
        <InlineAlert variant="success" title={`Razorpay Active (${rzp.mode.toUpperCase()} Mode)`}>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <span>
              Live key source:{" "}
              <strong>{rzp.source === "database" ? "Super Admin Settings" : "Environment"}</strong>{" "}
              · Key ID: <span className="font-mono">{rzp.keyId}</span>
            </span>
            <Link href="/su/integrations">
              <Button size="sm" variant="outline">
                Manage Gateway
              </Button>
            </Link>
          </div>
        </InlineAlert>
      )}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard label="Captured Revenue" value={formatINR(capturedRevenue.toFixed(2))} />
        <StatCard label="Captured Payments" value={capturedCount} />
        <StatCard label="Pending Payments" value={pendingCount} />
        <StatCard label="Failed Payments" value={failedCount} />
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Payment Transactions ({txns.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {txns.length === 0 ? (
            <EmptyState
              title="No Payment Transactions Yet"
              description="Customer checkout orders and verified Razorpay webhook payments will appear here in real time."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-4">Payment #</th>
                    <th className="py-2 pr-4">Order / Email</th>
                    <th className="py-2 pr-4">Gateway ID</th>
                    <th className="py-2 pr-4 text-right">Amount</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {txns.map((t) => (
                    <tr key={t.id}>
                      <td className="py-2.5 pr-4 font-mono text-xs font-medium">
                        {t.paymentNumber}
                      </td>
                      <td className="py-2.5 pr-4 text-xs text-muted-foreground">
                        {t.sourceOrderNumber ?? "—"}
                      </td>
                      <td className="py-2.5 pr-4 font-mono text-xs text-muted-foreground">
                        {t.gatewayPaymentId ?? t.gatewayOrderId ?? "—"}
                      </td>
                      <td className="py-2.5 pr-4 text-right font-semibold tabular-nums">
                        {formatINR(t.amount)}
                      </td>
                      <td className="py-2.5 pr-4">
                        <StatusBadge
                          status={
                            t.status === "captured"
                              ? "active"
                              : t.status === "failed"
                                ? "failed"
                                : "pending"
                          }
                          label={t.status}
                        />
                      </td>
                      <td className="py-2.5 font-mono text-xs text-muted-foreground">
                        {t.createdAt.toISOString().slice(0, 10)}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>
    </div>
  );
}

export default function SuperAdminPaymentsPage() {
  return (
    <SuperAdminShell pageTitle="Payments">
      <PaymentsMonitoringContent />
    </SuperAdminShell>
  );
}
