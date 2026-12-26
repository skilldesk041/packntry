"use client";

import { useState, type FormEvent } from "react";
import { EmptyState, InlineAlert } from "@/components/feedback/Feedback";
import { FormField } from "@/components/forms/FormField";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatINR } from "@/lib/utils";

export interface ReturnRecord {
  id: string;
  returnNumber: string;
  orderNumber: string;
  reason: string;
  status: string;
  refundAmount: string | null;
  createdAt: string;
}

export interface EligibleOrder {
  id: string;
  orderNumber: string;
  totalAmount: string;
}

export function CustomerReturnsClient({
  initialReturns,
  eligibleOrders,
}: {
  initialReturns: ReturnRecord[];
  eligibleOrders: EligibleOrder[];
}) {
  const [returns, setReturns] = useState(initialReturns);
  const [orderId, setOrderId] = useState(eligibleOrders[0]?.id ?? "");
  const [reason, setReason] = useState("damaged_in_transit");
  const [details, setDetails] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    if (!orderId) return;
    setBusy(true);
    setError(null);
    setSuccess(null);
    try {
      const res = await fetch("/api/customer/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderId, reason, details: details.trim() || undefined }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      if (!res.ok) throw new Error(json.error?.message || "Failed to submit return request.");
      setSuccess("Return request submitted for review.");
      setDetails("");
      const listRes = await fetch("/api/customer/returns");
      const listJson = (await listRes.json().catch(() => ({}))) as { data?: ReturnRecord[] };
      if (Array.isArray(listJson.data)) setReturns(listJson.data);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to submit return request.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {eligibleOrders.length > 0 && (
        <Card>
          <CardHeader>
            <CardTitle>Request a Return or Refund</CardTitle>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              {error && <InlineAlert variant="error">{error}</InlineAlert>}
              {success && <InlineAlert variant="success">{success}</InlineAlert>}
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <FormField label="Delivered Order" required>
                  {(p) => (
                    <select
                      {...p}
                      value={orderId}
                      onChange={(e) => setOrderId(e.target.value)}
                      className="h-10 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 text-sm text-foreground"
                    >
                      {eligibleOrders.map((o) => (
                        <option key={o.id} value={o.id}>
                          {o.orderNumber} — {formatINR(o.totalAmount)}
                        </option>
                      ))}
                    </select>
                  )}
                </FormField>
                <FormField label="Reason" required>
                  {(p) => (
                    <select
                      {...p}
                      value={reason}
                      onChange={(e) => setReason(e.target.value)}
                      className="h-10 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 text-sm text-foreground"
                    >
                      <option value="damaged_in_transit">Damaged in Transit</option>
                      <option value="wrong_item_delivered">Wrong Item Delivered</option>
                      <option value="quantity_mismatch">Quantity Mismatch</option>
                      <option value="quality_issue">Quality Issue</option>
                      <option value="other">Other</option>
                    </select>
                  )}
                </FormField>
              </div>
              <FormField label="Additional Details">
                {(p) => (
                  <textarea
                    {...p}
                    rows={3}
                    value={details}
                    onChange={(e) => setDetails(e.target.value)}
                    placeholder="Provide details to help our team review your request."
                    className="w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 py-2 text-sm text-foreground"
                  />
                )}
              </FormField>
              <Button type="submit" loading={busy}>
                Submit Return Request
              </Button>
            </form>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle>My Returns &amp; Refunds ({returns.length})</CardTitle>
        </CardHeader>
        <CardContent>
          {returns.length === 0 ? (
            <EmptyState
              title="No Return Requests"
              description="Returns can be requested for delivered orders. Submitted requests and refund statuses appear here."
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left text-sm">
                <thead className="border-b border-border text-xs uppercase text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-4">Return #</th>
                    <th className="py-2 pr-4">Order #</th>
                    <th className="py-2 pr-4">Reason</th>
                    <th className="py-2 pr-4 text-right">Amount</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2">Date</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {returns.map((r) => (
                    <tr key={r.id}>
                      <td className="py-2.5 pr-4 font-mono text-xs">{r.returnNumber}</td>
                      <td className="py-2.5 pr-4 font-mono text-xs">{r.orderNumber}</td>
                      <td className="py-2.5 pr-4 capitalize">{r.reason.replaceAll("_", " ")}</td>
                      <td className="py-2.5 pr-4 text-right tabular-nums">
                        {r.refundAmount ? formatINR(r.refundAmount) : "—"}
                      </td>
                      <td className="py-2.5 pr-4">
                        <StatusBadge
                          status={
                            r.status === "refunded" || r.status === "approved"
                              ? "active"
                              : r.status === "rejected"
                                ? "failed"
                                : "pending"
                          }
                          label={r.status.replaceAll("_", " ")}
                        />
                      </td>
                      <td className="py-2.5 font-mono text-xs text-muted-foreground">
                        {r.createdAt.slice(0, 10)}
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
