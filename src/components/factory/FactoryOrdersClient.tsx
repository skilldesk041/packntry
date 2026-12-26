"use client";

import { useState } from "react";
import { EmptyState, InlineAlert } from "@/components/feedback/Feedback";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { formatINR } from "@/lib/utils";

export interface FactoryOrderItemRow {
  orderItemId: string;
  orderNumber: string;
  productName: string;
  quantity: number;
  unitPrice: string;
  lineTotal: string;
  fulfillmentStatus: string;
  paymentStatus: string;
  createdAt: string;
}

const NEXT_STATUSES = [
  "confirmed",
  "processing",
  "packed",
  "dispatched",
  "out_for_delivery",
  "delivered",
  "cancelled",
] as const;

export function FactoryOrdersClient({ initialOrders }: { initialOrders: FactoryOrderItemRow[] }) {
  const [orders, setOrders] = useState(initialOrders);
  const [error, setError] = useState<string | null>(null);
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  async function handleStatusChange(orderItemId: string, fulfillmentStatus: string) {
    setError(null);
    setUpdatingId(orderItemId);
    try {
      const res = await fetch("/api/factory/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderItemId, fulfillmentStatus }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      if (!res.ok) {
        throw new Error(json.error?.message || "Failed to update order status.");
      }
      setOrders((prev) =>
        prev.map((row) => (row.orderItemId === orderItemId ? { ...row, fulfillmentStatus } : row))
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to update order status.");
    } finally {
      setUpdatingId(null);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Marketplace &amp; Assigned Orders ({orders.length})</CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {error && <InlineAlert variant="error">{error}</InlineAlert>}
        {orders.length === 0 ? (
          <EmptyState
            title="No Assigned Orders Yet"
            description="When customers purchase your published products from the Packntry marketplace, their fulfillment orders appear here automatically."
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                <tr>
                  <th className="py-2 pr-4">Order #</th>
                  <th className="py-2 pr-4">Product</th>
                  <th className="py-2 pr-4 text-right">Qty</th>
                  <th className="py-2 pr-4 text-right">Amount</th>
                  <th className="py-2 pr-4">Payment</th>
                  <th className="py-2 pr-4">Fulfillment Status</th>
                  <th className="py-2">Date</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {orders.map((ord) => (
                  <tr key={ord.orderItemId}>
                    <td className="py-2.5 pr-4 font-mono text-xs font-semibold">
                      {ord.orderNumber}
                    </td>
                    <td className="py-2.5 pr-4 text-foreground">{ord.productName}</td>
                    <td className="py-2.5 pr-4 text-right tabular-nums">{ord.quantity}</td>
                    <td className="py-2.5 pr-4 text-right font-semibold tabular-nums">
                      {formatINR(ord.lineTotal)}
                    </td>
                    <td className="py-2.5 pr-4 text-xs capitalize text-muted-foreground">
                      {ord.paymentStatus.replaceAll("_", " ")}
                    </td>
                    <td className="py-2.5 pr-4">
                      <select
                        aria-label={`Update status for ${ord.orderNumber}`}
                        value={ord.fulfillmentStatus}
                        disabled={updatingId === ord.orderItemId}
                        onChange={(e) => handleStatusChange(ord.orderItemId, e.target.value)}
                        className="h-8 rounded-md border border-border bg-surface px-2 text-xs font-medium capitalize text-foreground"
                      >
                        <option value="pending">Pending</option>
                        {NEXT_STATUSES.map((st) => (
                          <option key={st} value={st}>
                            {st.replaceAll("_", " ")}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="py-2.5 font-mono text-xs text-muted-foreground">
                      {ord.createdAt.slice(0, 10)}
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
