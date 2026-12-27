"use client";

import {
  ArrowLeft,
  Building2,
  CreditCard,
  HeadphonesIcon,
  Loader2,
  MapPin,
  Package,
  Printer,
  RotateCcw,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { useCustomerCart } from "@/components/customer/CustomerCartContext";
import { OrderTrackingTimeline } from "@/components/customer/OrderTrackingTimeline";
import {
  formatCustomerDateTime,
  getOrderStatusMeta,
  getPaymentStatusMeta,
} from "@/components/customer/order-status";
import { ProductImage } from "@/components/shared/ProductImage";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { cn, formatINR } from "@/lib/utils";
import type { CustomerOrderDetail } from "@/modules/commerce/customer-orders-service";

export function CustomerOrderDetailClient({
  initialOrder,
  autoPrint = false,
}: {
  initialOrder: CustomerOrderDetail;
  autoPrint?: boolean;
}) {
  const router = useRouter();
  const { addItem } = useCustomerCart();
  const [order, setOrder] = useState(initialOrder);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ type: "success" | "error"; text: string } | null>(null);

  useEffect(() => {
    if (autoPrint) {
      const timer = setTimeout(() => window.print(), 400);
      return () => clearTimeout(timer);
    }
    return undefined;
  }, [autoPrint]);

  const statusMeta = getOrderStatusMeta(order.status);
  const paymentMeta = getPaymentStatusMeta(order.paymentStatus);

  async function handleCancel() {
    if (!window.confirm(`Cancel order ${order.orderNumber}?`)) return;
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/customer/orders/${order.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: "Cancelled by customer from order details" }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setMessage({ type: "error", text: json.error?.message ?? "Unable to cancel order." });
        return;
      }
      setOrder((prev) => ({
        ...prev,
        status: "cancelled",
        canCancel: false,
        canRetryPayment: false,
        events: [
          ...prev.events,
          {
            id: `cancel-${Date.now()}`,
            status: "cancelled",
            title: "Order Cancelled by Customer",
            description: "Cancelled by customer from order details",
            createdAt: new Date().toISOString(),
          },
        ],
      }));
      setMessage({ type: "success", text: "Your order has been cancelled." });
      router.refresh();
    } catch {
      setMessage({ type: "error", text: "Could not cancel order right now." });
    } finally {
      setBusy(false);
    }
  }

  async function handleBuyAgain(productId: string, unitPrice: string) {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch("/api/customer/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId, historicalUnitPriceInr: Number(unitPrice) }),
      });
      const json = (await res.json()) as {
        data?: {
          available: boolean;
          reason?: string;
          product?: {
            id: string;
            slug: string;
            name: string;
            currentPriceInr: number;
            imageUrl: string | null;
          };
        };
      };
      if (!res.ok || !json.data?.available || !json.data.product) {
        setMessage({
          type: "error",
          text: json.data?.reason ?? "Product is currently unavailable.",
        });
        return;
      }
      addItem(
        {
          productId: json.data.product.id,
          slug: json.data.product.slug,
          name: json.data.product.name,
          priceInr: json.data.product.currentPriceInr,
          imageUrl: json.data.product.imageUrl ?? undefined,
        },
        1
      );
      setMessage({ type: "success", text: `${json.data.product.name} added to your cart.` });
    } catch {
      setMessage({ type: "error", text: "Failed to check product availability." });
    } finally {
      setBusy(false);
    }
  }

  async function handleRetryPayment() {
    setBusy(true);
    setMessage(null);
    try {
      const res = await fetch(`/api/customer/orders/${order.id}/retry-payment`, {
        method: "POST",
      });
      const json = (await res.json()) as {
        error?: { message?: string };
      };
      if (!res.ok) {
        setMessage({
          type: "error",
          text: json.error?.message ?? "Payment gateway unavailable.",
        });
        return;
      }
      router.push("/customer/orders");
    } catch {
      setMessage({ type: "error", text: "Could not initialize payment session." });
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-5">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 print:hidden">
        <Link
          href="/customer/orders"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-muted-foreground hover:text-brand-primary"
        >
          <ArrowLeft className="h-4 w-4" aria-hidden="true" />
          Back to My Orders
        </Link>
        <div className="flex flex-wrap items-center gap-2">
          {order.paymentStatus === "captured" && (
            <Button
              size="sm"
              variant="outline"
              onClick={() => window.print()}
              leftIcon={<Printer className="h-4 w-4" />}
            >
              Print Invoice
            </Button>
          )}
          <Link href="/customer/support">
            <Button size="sm" variant="outline" leftIcon={<HeadphonesIcon className="h-4 w-4" />}>
              Support
            </Button>
          </Link>
        </div>
      </div>

      {message && (
        <div
          role="status"
          className={cn(
            "rounded-xl border px-4 py-2.5 text-sm font-medium print:hidden",
            message.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          )}
        >
          {message.text}
        </div>
      )}

      {/* Order Header Card */}
      <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-6">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
              PacknTry Order Receipt
            </p>
            <h1 className="mt-0.5 font-mono text-xl font-bold text-foreground sm:text-2xl">
              #{order.orderNumber}
            </h1>
            <p className="mt-1 text-xs text-muted-foreground sm:text-sm">
              Placed on {formatCustomerDateTime(order.createdAt)}
            </p>
          </div>
          <div className="flex flex-col items-end gap-1.5">
            <StatusBadge status={statusMeta.variant} label={statusMeta.label} />
            <span className="text-xs font-medium text-muted-foreground">
              Payment: <strong className="text-foreground">{paymentMeta.label}</strong>
            </span>
          </div>
        </div>

        {/* Action Strip */}
        {(order.canRetryPayment || order.canCancel || order.canReturn) && (
          <div className="mt-4 flex flex-wrap gap-2 border-t border-border pt-4 print:hidden">
            {order.canRetryPayment && (
              <Button
                size="sm"
                disabled={busy}
                onClick={handleRetryPayment}
                leftIcon={
                  busy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <CreditCard className="h-3.5 w-3.5" />
                  )
                }
              >
                Complete Payment
              </Button>
            )}
            {order.canCancel && (
              <Button
                size="sm"
                variant="outline"
                disabled={busy}
                onClick={handleCancel}
                leftIcon={<XCircle className="h-3.5 w-3.5" />}
              >
                Cancel Order
              </Button>
            )}
            {order.canReturn && (
              <Link href={`/customer/returns?orderId=${order.id}`}>
                <Button size="sm" variant="outline">
                  Request Return / Replace
                </Button>
              </Link>
            )}
          </div>
        )}
      </section>

      <div className="grid gap-5 lg:grid-cols-3">
        {/* Left: Items + Tracking Timeline */}
        <div className="space-y-5 lg:col-span-2">
          {/* Items Grouped by Seller */}
          <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
            <h2 className="mb-3 font-heading text-base font-bold text-foreground">
              Order Items ({order.itemCount})
            </h2>

            {order.sellerGroups.length > 0 ? (
              <div className="space-y-4">
                {order.sellerGroups.map((group) => (
                  <div
                    key={group.organizationId ?? "default"}
                    className="overflow-hidden rounded-xl border border-border"
                  >
                    <div className="flex items-center gap-2 border-b border-border bg-muted-surface/60 px-3.5 py-2 text-xs font-semibold text-foreground">
                      <Building2 className="h-3.5 w-3.5 text-brand-primary" aria-hidden="true" />
                      <span>Sold &amp; fulfilled by {group.sellerName}</span>
                    </div>
                    <ul className="divide-y divide-border/70">
                      {group.items.map((item) => (
                        <li key={item.id} className="flex items-start gap-3.5 p-3.5">
                          <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-border bg-muted-surface">
                            <ProductImage
                              src={item.imageUrl}
                              alt={item.productName}
                              sizes="64px"
                              iconClassName="h-6 w-6"
                            />
                          </div>
                          <div className="min-w-0 flex-1 space-y-1">
                            <p className="text-sm font-semibold text-foreground">
                              {item.productName}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              Qty: {item.quantity} × {formatINR(item.unitPrice)}
                              {item.variantLabel ? ` · ${item.variantLabel}` : ""}
                            </p>
                            <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                              <span className="text-sm font-bold tabular-nums text-foreground">
                                {formatINR(item.lineTotal)}
                              </span>
                              {item.productId && (
                                <button
                                  type="button"
                                  disabled={busy}
                                  onClick={() => handleBuyAgain(item.productId!, item.unitPrice)}
                                  className="inline-flex items-center gap-1 rounded-lg border border-border px-2.5 py-1 text-xs font-semibold text-brand-primary hover:bg-brand-light-green/60 print:hidden"
                                >
                                  <RotateCcw className="h-3 w-3" />
                                  Buy Again
                                </button>
                              )}
                            </div>
                          </div>
                        </li>
                      ))}
                    </ul>
                  </div>
                ))}
              </div>
            ) : (
              <div className="flex items-center gap-3 rounded-xl border border-border p-4 text-sm text-muted-foreground">
                <Package className="h-5 w-5 shrink-0" aria-hidden="true" />
                <span>PacknTry order payment record (#{order.orderNumber}).</span>
              </div>
            )}
          </section>

          {/* Tracking Timeline */}
          <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
            <h2 className="mb-4 font-heading text-base font-bold text-foreground">
              Delivery Progress &amp; Timeline
            </h2>
            <OrderTrackingTimeline
              status={order.status}
              createdAt={order.createdAt}
              events={order.events}
              variant="detailed"
            />
          </section>

          {/* Returns & Refunds */}
          {order.returns.length > 0 && (
            <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
              <h2 className="mb-3 font-heading text-base font-bold text-foreground">
                Returns &amp; Refunds
              </h2>
              <div className="space-y-2.5">
                {order.returns.map((ret) => (
                  <div
                    key={ret.id}
                    className="rounded-xl border border-border bg-muted-surface/40 p-3.5 text-xs sm:text-sm"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono font-semibold text-foreground">
                        {ret.returnNumber}
                      </span>
                      <StatusBadge status="pending" label={ret.status.replaceAll("_", " ")} />
                    </div>
                    <p className="mt-1 text-muted-foreground">
                      Reason: {ret.reason.replaceAll("_", " ")}
                    </p>
                    {ret.refundAmount && (
                      <p className="mt-0.5 font-medium text-foreground">
                        Refund Amount: {formatINR(ret.refundAmount)}
                      </p>
                    )}
                    {ret.adminNotes && (
                      <p className="mt-1 text-xs text-muted-foreground">Note: {ret.adminNotes}</p>
                    )}
                  </div>
                ))}
              </div>
            </section>
          )}
        </div>

        {/* Right: Price Breakdown + Shipping Address + Payment */}
        <div className="space-y-5">
          <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
            <h2 className="mb-3 font-heading text-base font-bold text-foreground">Price Summary</h2>
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between gap-2 text-muted-foreground">
                <dt>Subtotal</dt>
                <dd className="tabular-nums text-foreground">{formatINR(order.subtotalAmount)}</dd>
              </div>
              <div className="flex justify-between gap-2 text-muted-foreground">
                <dt>GST / Tax</dt>
                <dd className="tabular-nums text-foreground">{formatINR(order.taxAmount)}</dd>
              </div>
              <div className="flex justify-between gap-2 text-muted-foreground">
                <dt>Shipping</dt>
                <dd className="tabular-nums text-foreground">
                  {Number(order.shippingAmount) > 0 ? formatINR(order.shippingAmount) : "Free"}
                </dd>
              </div>
              <div className="flex justify-between gap-2 border-t border-border pt-2.5 text-base font-bold text-foreground">
                <dt>Grand Total</dt>
                <dd className="tabular-nums">{formatINR(order.totalAmount)}</dd>
              </div>
            </dl>
            <div className="mt-4 space-y-1 border-t border-border pt-3 text-xs text-muted-foreground">
              <p>
                Method:{" "}
                <span className="font-medium capitalize text-foreground">
                  {order.paymentMethod}
                </span>
              </p>
              {order.razorpayPaymentId && (
                <p>
                  Payment ID:{" "}
                  <span className="font-mono text-foreground">{order.razorpayPaymentId}</span>
                </p>
              )}
              {order.razorpayOrderId && (
                <p>
                  Gateway Order:{" "}
                  <span className="font-mono text-foreground">{order.razorpayOrderId}</span>
                </p>
              )}
            </div>
          </section>

          {order.shippingAddress && (
            <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
              <div className="mb-2.5 flex items-center gap-2">
                <MapPin className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                <h2 className="font-heading text-base font-bold text-foreground">
                  Shipping Address
                </h2>
              </div>
              <div className="space-y-0.5 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                <p className="font-semibold text-foreground">
                  {order.shippingAddress.recipientName}
                </p>
                <p>{order.shippingAddress.addressLine1}</p>
                {order.shippingAddress.addressLine2 && <p>{order.shippingAddress.addressLine2}</p>}
                {order.shippingAddress.landmark && <p>{order.shippingAddress.landmark}</p>}
                <p>
                  {order.shippingAddress.city}, {order.shippingAddress.state} –{" "}
                  {order.shippingAddress.pincode}
                </p>
                <p className="pt-1 font-mono text-xs text-foreground">
                  {order.shippingAddress.phone}
                </p>
              </div>
            </section>
          )}
        </div>
      </div>
    </div>
  );
}
