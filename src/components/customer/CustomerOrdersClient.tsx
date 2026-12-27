"use client";

import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  CreditCard,
  FileText,
  Filter,
  Loader2,
  Package,
  RotateCcw,
  Search,
  ShoppingBag,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { useCustomerCart } from "@/components/customer/CustomerCartContext";
import { OrderTrackingTimeline } from "@/components/customer/OrderTrackingTimeline";
import { formatCustomerDateTime, getOrderStatusMeta } from "@/components/customer/order-status";
import { ProductImage } from "@/components/shared/ProductImage";
import { Button } from "@/components/ui/Button";
import { cn, formatINR } from "@/lib/utils";
import type {
  CustomerOrderDateRange,
  CustomerOrderListItem,
  CustomerOrderTabCounts,
  CustomerOrderTabKey,
} from "@/modules/commerce/customer-orders-service";
import { getOrderTabForStatusClient } from "@/components/customer/order-tab-utils";

const STATUS_TABS: Array<{ key: CustomerOrderTabKey; label: string }> = [
  { key: "all", label: "All Orders" },
  { key: "pending_payment", label: "Pending Payment" },
  { key: "processing", label: "Processing" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
  { key: "returns", label: "Returns & Refunds" },
];

const DATE_RANGES: Array<{ key: CustomerOrderDateRange; label: string }> = [
  { key: "all", label: "All Time" },
  { key: "30d", label: "Last 30 Days" },
  { key: "90d", label: "Last 3 Months" },
  { key: "180d", label: "Last 6 Months" },
  { key: "year", label: "This Year" },
];

const CANCEL_REASONS = [
  "Ordered by mistake",
  "Found a better price or option",
  "Need to change delivery address or quantity",
  "Delivery taking longer than expected",
  "Other reason",
];

function getPillClass(status: string): string {
  switch (status.toLowerCase()) {
    case "delivered":
    case "refunded":
      return "bg-[#e8f8ee] text-[#15803d] border-[#bbf7d0]";
    case "cancelled":
    case "failed":
      return "bg-rose-50 text-rose-700 border-rose-200";
    case "shipped":
    case "dispatched":
    case "out_for_delivery":
    case "processing":
    case "packed":
    case "confirmed":
    case "placed":
      return "bg-sky-50 text-sky-700 border-sky-200";
    default:
      return "bg-[#fff7ed] text-[#c2410c] border-[#fed7aa]";
  }
}

function getDotClass(status: string): string {
  switch (status.toLowerCase()) {
    case "delivered":
    case "refunded":
      return "bg-[#16a34a]";
    case "cancelled":
    case "failed":
      return "bg-rose-500";
    case "shipped":
    case "dispatched":
    case "out_for_delivery":
    case "processing":
    case "packed":
    case "confirmed":
    case "placed":
      return "bg-sky-500";
    default:
      return "bg-[#ea580c]";
  }
}

interface RazorpayResponse {
  razorpay_order_id: string;
  razorpay_payment_id: string;
  razorpay_signature: string;
}

function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return Promise.resolve(false);
  if (window.Razorpay) return Promise.resolve(true);
  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export function CustomerOrdersClient({
  initialOrders,
  initialCounts,
}: {
  initialOrders: CustomerOrderListItem[];
  initialCounts: CustomerOrderTabCounts;
}) {
  const router = useRouter();
  const { addItem } = useCustomerCart();

  const [orders, setOrders] = useState<CustomerOrderListItem[]>(initialOrders);
  const [activeTab, setActiveTab] = useState<CustomerOrderTabKey>("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [dateRange, setDateRange] = useState<CustomerOrderDateRange>("all");
  const [showFilters, setShowFilters] = useState(false);
  const [expandedOrderIds, setExpandedOrderIds] = useState<Set<string>>(new Set());

  const [busyOrderId, setBusyOrderId] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: "success" | "error"; message: string } | null>(
    null
  );

  const [cancelTarget, setCancelTarget] = useState<CustomerOrderListItem | null>(null);
  const [cancelReason, setCancelReason] = useState(CANCEL_REASONS[0] ?? "");
  const [cancelNotes, setCancelNotes] = useState("");
  const [cancelling, setCancelling] = useState(false);

  const dateStartMs = useMemo(() => {
    const now = new Date();
    switch (dateRange) {
      case "30d":
        return now.getTime() - 30 * 24 * 60 * 60 * 1000;
      case "90d":
        return now.getTime() - 90 * 24 * 60 * 60 * 1000;
      case "180d":
        return now.getTime() - 180 * 24 * 60 * 60 * 1000;
      case "year":
        return new Date(now.getFullYear(), 0, 1).getTime();
      default:
        return null;
    }
  }, [dateRange]);

  const baseFiltered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return orders.filter((ord) => {
      if (dateStartMs !== null && new Date(ord.createdAt).getTime() < dateStartMs) return false;
      if (q) {
        const hitNum = ord.orderNumber.toLowerCase().includes(q);
        const hitPay = (ord.razorpayPaymentId ?? "").toLowerCase().includes(q);
        const hitItem = ord.items.some(
          (i) =>
            i.productName.toLowerCase().includes(q) ||
            i.sellerName.toLowerCase().includes(q) ||
            i.variantLabel.toLowerCase().includes(q)
        );
        if (!hitNum && !hitPay && !hitItem) return false;
      }
      return true;
    });
  }, [orders, searchQuery, dateStartMs]);

  const counts = useMemo<CustomerOrderTabCounts>(() => {
    if (!searchQuery.trim() && dateRange === "all" && orders === initialOrders) {
      return initialCounts;
    }
    const next: CustomerOrderTabCounts = {
      all: baseFiltered.length,
      pending_payment: 0,
      processing: 0,
      shipped: 0,
      delivered: 0,
      cancelled: 0,
      returns: 0,
    };
    for (const ord of baseFiltered) {
      next[getOrderTabForStatusClient(ord.status, ord.paymentStatus)] += 1;
    }
    return next;
  }, [baseFiltered, searchQuery, dateRange, orders, initialOrders, initialCounts]);

  const visibleOrders = useMemo(() => {
    if (activeTab === "all") return baseFiltered;
    return baseFiltered.filter(
      (ord) => getOrderTabForStatusClient(ord.status, ord.paymentStatus) === activeTab
    );
  }, [baseFiltered, activeTab]);

  function toggleExpanded(orderId: string) {
    setExpandedOrderIds((prev) => {
      const next = new Set(prev);
      if (next.has(orderId)) next.delete(orderId);
      else next.add(orderId);
      return next;
    });
  }

  async function handleRetryPayment(order: CustomerOrderListItem) {
    setFeedback(null);
    setBusyOrderId(order.id);
    try {
      const loaded = await loadRazorpayScript();
      if (!loaded || !window.Razorpay) {
        setFeedback({
          type: "error",
          message: "Could not load payment checkout. Please check your internet connection.",
        });
        return;
      }

      const res = await fetch(`/api/customer/orders/${order.id}/retry-payment`, {
        method: "POST",
      });
      const json = (await res.json()) as {
        ok?: boolean;
        keyId?: string;
        razorpayOrderId?: string;
        amountPaise?: number;
        currency?: string;
        orderNumber?: string;
        prefill?: { name: string; email: string; contact: string };
        error?: { message?: string };
      };

      if (!res.ok || !json.keyId || !json.razorpayOrderId) {
        setFeedback({
          type: "error",
          message: json.error?.message ?? "Unable to resume payment for this order.",
        });
        return;
      }

      const rzp = new window.Razorpay({
        key: json.keyId,
        amount: json.amountPaise ?? Math.round(Number(order.totalAmount) * 100),
        currency: json.currency ?? "INR",
        name: "PacknTry",
        description: `Payment for Order ${json.orderNumber ?? order.orderNumber}`,
        order_id: json.razorpayOrderId,
        prefill: json.prefill ?? { name: "", email: "", contact: "" },
        theme: { color: "#075532" },
        handler: async (response: RazorpayResponse) => {
          const verifyRes = await fetch("/api/customer/checkout/verify-payment", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
              orderNumber: order.orderNumber,
            }),
          });
          if (!verifyRes.ok) {
            setFeedback({
              type: "error",
              message: "Payment verification failed. Please contact support with your payment ID.",
            });
            return;
          }
          setOrders((prev) =>
            prev.map((o) =>
              o.id === order.id
                ? {
                    ...o,
                    status: o.status === "payment_pending" ? "confirmed" : o.status,
                    paymentStatus: "captured",
                    razorpayPaymentId: response.razorpay_payment_id,
                    canRetryPayment: false,
                  }
                : o
            )
          );
          setFeedback({
            type: "success",
            message: `Payment verified for ${order.orderNumber}!`,
          });
          router.refresh();
        },
      });
      rzp.open();
    } catch {
      setFeedback({
        type: "error",
        message: "Payment session could not be started. Please try again.",
      });
    } finally {
      setBusyOrderId(null);
    }
  }

  async function handleConfirmCancel() {
    if (!cancelTarget) return;
    const finalReason =
      cancelReason === "Other reason"
        ? cancelNotes.trim() || "Cancelled by customer"
        : cancelReason;
    setCancelling(true);
    setFeedback(null);
    try {
      const res = await fetch(`/api/customer/orders/${cancelTarget.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: finalReason }),
      });
      const json = (await res.json()) as { error?: { message?: string } };
      if (!res.ok) {
        setFeedback({
          type: "error",
          message: json.error?.message ?? "Could not cancel this order.",
        });
        return;
      }
      setOrders((prev) =>
        prev.map((o) =>
          o.id === cancelTarget.id
            ? {
                ...o,
                status: "cancelled",
                canCancel: false,
                canRetryPayment: false,
                events: [
                  ...o.events,
                  {
                    id: `cancel-${Date.now()}`,
                    status: "cancelled",
                    title: "Order Cancelled by Customer",
                    description: finalReason,
                    createdAt: new Date().toISOString(),
                  },
                ],
              }
            : o
        )
      );
      setFeedback({
        type: "success",
        message: `Order ${cancelTarget.orderNumber} has been cancelled.`,
      });
      setCancelTarget(null);
      setCancelNotes("");
      router.refresh();
    } catch {
      setFeedback({
        type: "error",
        message: "Network error while cancelling order.",
      });
    } finally {
      setCancelling(false);
    }
  }

  async function handleBuyAgain(order: CustomerOrderListItem) {
    const productItem = order.items.find((i) => i.productId);
    if (!productItem?.productId) {
      router.push("/customer/products");
      return;
    }
    setBusyOrderId(order.id);
    setFeedback(null);
    try {
      const res = await fetch("/api/customer/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: productItem.productId,
          historicalUnitPriceInr: Number(productItem.unitPrice),
        }),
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
            priceChanged: boolean;
          };
        };
      };
      if (!res.ok || !json.data?.available || !json.data.product) {
        setFeedback({
          type: "error",
          message: json.data?.reason ?? "This product is currently unavailable for reorder.",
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
      setFeedback({
        type: "success",
        message: json.data.product.priceChanged
          ? `${json.data.product.name} added to cart (price updated to ${formatINR(json.data.product.currentPriceInr)}).`
          : `${json.data.product.name} added to your cart.`,
      });
    } catch {
      setFeedback({ type: "error", message: "Could not verify product availability." });
    } finally {
      setBusyOrderId(null);
    }
  }

  function clearFilters() {
    setSearchQuery("");
    setDateRange("all");
    setActiveTab("all");
  }

  const hasActiveFilters =
    Boolean(searchQuery.trim()) || dateRange !== "all" || activeTab !== "all";

  return (
    <div className="space-y-4">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-xs text-muted-foreground"
      >
        <Link href="/customer" className="hover:text-foreground hover:underline">
          Customer Portal
        </Link>
        <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="font-semibold text-foreground">My Orders</span>
      </nav>

      {/* Page Heading */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-[28px]">
            My Orders
          </h1>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Track, manage and view your purchases ({counts.all} total).
          </p>
        </div>
        <Link href="/customer/products">
          <Button size="sm" leftIcon={<ShoppingBag className="h-4 w-4" aria-hidden="true" />}>
            Continue Shopping
          </Button>
        </Link>
      </div>

      {/* Feedback Banner */}
      {feedback && (
        <div
          role="status"
          className={cn(
            "flex items-center justify-between gap-3 rounded-xl border px-3.5 py-2.5 text-xs font-medium sm:text-sm",
            feedback.type === "success"
              ? "border-emerald-200 bg-emerald-50 text-emerald-800"
              : "border-rose-200 bg-rose-50 text-rose-800"
          )}
        >
          <span>{feedback.message}</span>
          <button
            type="button"
            onClick={() => setFeedback(null)}
            aria-label="Dismiss message"
            className="shrink-0 opacity-70 hover:opacity-100"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Search & Filter Row */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by Order ID, Product, or Seller..."
            aria-label="Search orders"
            className="h-10 w-full rounded-xl border border-border bg-surface pl-10 pr-4 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand-primary focus:outline-none focus:ring-1 focus:ring-brand-primary"
          />
        </div>
        <div className="flex items-center gap-2">
          <select
            value={dateRange}
            onChange={(e) => setDateRange(e.target.value as CustomerOrderDateRange)}
            aria-label="Filter orders by date range"
            className="h-10 rounded-xl border border-border bg-surface px-3 text-xs font-medium text-foreground focus:border-brand-primary focus:outline-none sm:text-sm"
          >
            {DATE_RANGES.map((r) => (
              <option key={r.key} value={r.key}>
                {r.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => setShowFilters((p) => !p)}
            className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-border bg-surface px-3 text-xs font-medium text-foreground hover:bg-muted-surface sm:hidden"
          >
            <Filter className="h-3.5 w-3.5" aria-hidden="true" />
            Status
          </button>
        </div>
      </div>

      {/* Horizontal Scrollable Pill Tabs */}
      <div
        className={cn(
          "-mx-3 overflow-x-auto px-3 pb-1 sm:mx-0 sm:px-0",
          showFilters ? "block" : "block"
        )}
      >
        <div
          role="tablist"
          aria-label="Order status filter"
          className="flex w-max items-center gap-2"
        >
          {STATUS_TABS.map((tab) => {
            const selected = activeTab === tab.key;
            const tabCount = counts[tab.key];
            return (
              <button
                key={tab.key}
                type="button"
                role="tab"
                aria-selected={selected}
                onClick={() => setActiveTab(tab.key)}
                className={cn(
                  "whitespace-nowrap rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors sm:text-[13px]",
                  selected
                    ? "border-brand-primary bg-brand-primary text-white shadow-sm"
                    : "border-border bg-surface text-foreground/80 hover:border-brand-primary/40 hover:text-foreground"
                )}
              >
                {tab.label} ({tabCount})
              </button>
            );
          })}
        </div>
      </div>

      {/* Order Cards List */}
      {visibleOrders.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface px-6 py-12 text-center shadow-sm">
          <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand-light-green text-brand-primary">
            <Package className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-heading text-base font-bold text-foreground sm:text-lg">
            {orders.length === 0 ? "No orders yet" : "No matching orders found"}
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground sm:text-sm">
            {orders.length === 0
              ? "Your purchases will appear here once you place an order."
              : "Try adjusting your search or status filter to view your orders."}
          </p>
          <div className="mt-4 flex flex-wrap justify-center gap-2">
            {hasActiveFilters && (
              <Button size="sm" variant="outline" onClick={clearFilters}>
                Clear Filters
              </Button>
            )}
            <Link href="/customer/products">
              <Button size="sm">Start Shopping</Button>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-3.5">
          {visibleOrders.map((order) => {
            const statusMeta = getOrderStatusMeta(order.status);
            const isExpanded = expandedOrderIds.has(order.id);
            const displayedItems = isExpanded ? order.items : order.items.slice(0, 1);
            const extraItemCount = Math.max(0, order.items.length - 1);
            const isBusy = busyOrderId === order.id;
            const detailHref = `/customer/orders/${order.id}`;

            return (
              <article
                key={order.id}
                className="overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition-colors hover:border-brand-primary/30"
              >
                {/* Card Header */}
                <div className="flex flex-wrap items-start justify-between gap-2 border-b border-border/70 px-4 py-3 sm:px-5">
                  <div className="min-w-0">
                    <Link
                      href={detailHref}
                      className="font-mono text-sm font-bold text-foreground hover:text-brand-primary sm:text-[15px]"
                    >
                      Order # {order.orderNumber}
                    </Link>
                    <p className="mt-0.5 text-[11px] text-muted-foreground sm:text-xs">
                      Placed on {formatCustomerDateTime(order.createdAt)}
                      {order.factoryCount > 1 && (
                        <span className="ml-2 rounded bg-muted-surface px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                          {order.factoryCount} sellers
                        </span>
                      )}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={cn(
                        "inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold",
                        getPillClass(order.status)
                      )}
                    >
                      <span
                        className={cn("h-1.5 w-1.5 rounded-full", getDotClass(order.status))}
                        aria-hidden="true"
                      />
                      {statusMeta.label}
                    </span>
                  </div>
                </div>

                {/* Product Row(s) */}
                <div className="divide-y divide-border/50 px-4 sm:px-5">
                  {displayedItems.length > 0 ? (
                    displayedItems.map((item) => (
                      <Link
                        key={item.id}
                        href={detailHref}
                        className="group flex items-center gap-3.5 py-3.5 sm:gap-4"
                      >
                        <div className="relative h-[68px] w-[68px] shrink-0 overflow-hidden rounded-xl border border-border bg-muted-surface sm:h-20 sm:w-20">
                          <ProductImage
                            src={item.imageUrl}
                            alt={item.productName}
                            sizes="80px"
                            iconClassName="h-6 w-6"
                          />
                        </div>
                        <div className="min-w-0 flex-1 space-y-1">
                          <p className="line-clamp-2 text-sm font-semibold leading-snug text-foreground group-hover:text-brand-primary sm:text-[15px]">
                            {item.productName}
                          </p>
                          <p className="truncate text-xs text-muted-foreground">
                            Qty: {item.quantity}
                            {item.variantLabel ? ` · ${item.variantLabel}` : ""}
                            {item.sellerName ? ` · ${item.sellerName}` : ""}
                          </p>
                          <p className="text-sm font-bold tabular-nums text-foreground sm:text-base">
                            {formatINR(item.lineTotal)}
                          </p>
                        </div>
                        <ChevronRight
                          className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-brand-primary"
                          aria-hidden="true"
                        />
                      </Link>
                    ))
                  ) : (
                    <Link href={detailHref} className="group flex items-center gap-3.5 py-3.5">
                      <div className="inline-flex h-[68px] w-[68px] shrink-0 items-center justify-center rounded-xl border border-border bg-muted-surface text-muted-foreground">
                        <Package className="h-6 w-6" aria-hidden="true" />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <p className="text-sm font-semibold text-foreground group-hover:text-brand-primary">
                          PacknTry Packaging Order
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {order.razorpayPaymentId
                            ? `Payment Ref: ${order.razorpayPaymentId}`
                            : "Payment transaction record"}
                        </p>
                        <p className="text-sm font-bold tabular-nums text-foreground sm:text-base">
                          {formatINR(order.totalAmount)}
                        </p>
                      </div>
                      <ChevronRight
                        className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-brand-primary"
                        aria-hidden="true"
                      />
                    </Link>
                  )}

                  {extraItemCount > 0 && (
                    <button
                      type="button"
                      onClick={() => toggleExpanded(order.id)}
                      className="flex w-full items-center justify-center gap-1 py-2 text-xs font-semibold text-brand-primary hover:bg-brand-light-green/40"
                    >
                      {isExpanded ? (
                        <>
                          Show fewer items <ChevronUp className="h-3.5 w-3.5" />
                        </>
                      ) : (
                        <>
                          + {extraItemCount} more {extraItemCount === 1 ? "item" : "items"} in this
                          order <ChevronDown className="h-3.5 w-3.5" />
                        </>
                      )}
                    </button>
                  )}
                </div>

                {/* Embedded 4-stage Tracking Timeline */}
                <div className="border-t border-border/60 bg-muted-surface/35 px-4 py-3 sm:px-5">
                  <OrderTrackingTimeline
                    status={order.status}
                    createdAt={order.createdAt}
                    events={order.events}
                    variant="compact"
                  />
                </div>

                {/* Dynamic Action Footer */}
                <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border/60 px-4 py-2.5 sm:px-5">
                  <p className="text-xs font-medium text-muted-foreground">
                    Total:{" "}
                    <span className="font-bold tabular-nums text-foreground">
                      {formatINR(order.totalAmount)}
                    </span>
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {order.canRetryPayment && (
                      <Button
                        size="sm"
                        disabled={isBusy}
                        onClick={() => handleRetryPayment(order)}
                        leftIcon={
                          isBusy ? (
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
                        disabled={isBusy}
                        onClick={() => {
                          setCancelTarget(order);
                          setCancelReason(CANCEL_REASONS[0] ?? "");
                        }}
                        leftIcon={<XCircle className="h-3.5 w-3.5" />}
                      >
                        Cancel
                      </Button>
                    )}

                    {(order.status === "delivered" || order.status === "cancelled") &&
                      order.items.some((i) => i.productId) && (
                        <Button
                          size="sm"
                          variant="outline"
                          disabled={isBusy}
                          onClick={() => handleBuyAgain(order)}
                          leftIcon={<RotateCcw className="h-3.5 w-3.5" />}
                        >
                          Buy Again
                        </Button>
                      )}

                    {order.paymentStatus === "captured" && (
                      <Link href={`${detailHref}?print=1`}>
                        <Button
                          size="sm"
                          variant="outline"
                          leftIcon={<FileText className="h-3.5 w-3.5" />}
                        >
                          Invoice
                        </Button>
                      </Link>
                    )}

                    {order.canReturn && (
                      <Link href={`/customer/returns?orderId=${order.id}`}>
                        <Button size="sm" variant="outline">
                          Return
                        </Button>
                      </Link>
                    )}

                    <Link href={detailHref}>
                      <Button size="sm" variant="ghost">
                        Details
                      </Button>
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Cancellation Confirmation Dialog */}
      {cancelTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-order-title"
          className="fixed inset-0 z-[var(--z-modal)] flex items-end justify-center bg-black/50 p-3 sm:items-center"
        >
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3">
              <div>
                <h2
                  id="cancel-order-title"
                  className="font-heading text-base font-bold text-foreground"
                >
                  Cancel Order #{cancelTarget.orderNumber}
                </h2>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  Please choose a reason for cancelling this order.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setCancelTarget(null)}
                aria-label="Close dialog"
                className="rounded-lg p-1 text-muted-foreground hover:bg-muted-surface"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="mt-4 space-y-2">
              {CANCEL_REASONS.map((reason) => (
                <label
                  key={reason}
                  className={cn(
                    "flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-xs font-medium transition-colors sm:text-sm",
                    cancelReason === reason
                      ? "border-brand-primary bg-brand-light-green/50 text-brand-primary"
                      : "border-border hover:bg-muted-surface"
                  )}
                >
                  <input
                    type="radio"
                    name="cancelReason"
                    checked={cancelReason === reason}
                    onChange={() => setCancelReason(reason)}
                    className="accent-brand-primary"
                  />
                  <span>{reason}</span>
                </label>
              ))}
              {cancelReason === "Other reason" && (
                <textarea
                  rows={2}
                  value={cancelNotes}
                  onChange={(e) => setCancelNotes(e.target.value)}
                  placeholder="Enter reason..."
                  className="mt-2 w-full rounded-xl border border-border bg-surface px-3 py-2 text-sm focus:border-brand-primary focus:outline-none"
                />
              )}
            </div>

            <div className="mt-5 flex justify-end gap-2">
              <Button size="sm" variant="outline" onClick={() => setCancelTarget(null)}>
                Keep Order
              </Button>
              <Button
                size="sm"
                disabled={cancelling}
                onClick={handleConfirmCancel}
                className="bg-rose-600 text-white hover:bg-rose-700"
              >
                {cancelling ? "Cancelling..." : "Confirm Cancellation"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
