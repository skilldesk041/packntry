"use client";

import {
  ExternalLink,
  Headphones,
  Home,
  RefreshCw,
  Search,
  ShoppingBag,
  SlidersHorizontal,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState } from "react";
import {
  OrderTrackingCard,
  type SerializedTrackedOrder,
} from "@/components/customer/OrderTrackingCard";
import { EmptyState, InlineAlert } from "@/components/feedback/Feedback";
import { Button } from "@/components/ui/Button";
import { cn, formatINR } from "@/lib/utils";
import { CANCELLATION_REASONS, type TrackingTab } from "@/validations/tracking";

export interface SerializedTrackingResult {
  configured: boolean;
  items: SerializedTrackedOrder[];
  totalCount: number;
  page: number;
  pageSize: number;
  hasNextPage: boolean;
  counts: {
    all: number;
    pending: number;
    processing: number;
    shipped: number;
    delivered: number;
    cancelled: number;
    returns: number;
  };
  lastSyncedAt: string;
}

const TAB_ITEMS: Array<{ key: TrackingTab; label: string }> = [
  { key: "all", label: "All Orders" },
  { key: "pending", label: "Pending" },
  { key: "processing", label: "Processing" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
  { key: "cancelled", label: "Cancelled" },
  { key: "returns", label: "Returns" },
];

type PaymentFilter = "all" | "pending" | "captured" | "failed" | "refunded" | "cod_pending";

export function CustomerTrackClient({ initialData }: { initialData: SerializedTrackingResult }) {
  const router = useRouter();
  const [data, setData] = useState<SerializedTrackingResult>(initialData);
  const [tab, setTab] = useState<TrackingTab>("all");
  const [searchInput, setSearchInput] = useState("");
  const [debouncedQuery, setDebouncedQuery] = useState("");
  const [paymentStatus, setPaymentStatus] = useState<PaymentFilter>("all");
  const [dateFrom, setDateFrom] = useState("");
  const [dateTo, setDateTo] = useState("");
  const [page, setPage] = useState(1);

  const [filtersOpen, setFiltersOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    type: "success" | "warning" | "error";
    text: string;
  } | null>(null);

  const [payingOrderId, setPayingOrderId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<SerializedTrackedOrder | null>(null);
  const [cancelReason, setCancelReason] = useState<string>(CANCELLATION_REASONS[0]);
  const [cancelling, setCancelling] = useState(false);

  const abortRef = useRef<AbortController | null>(null);
  const isFirstRender = useRef(true);

  const fetchTracking = useCallback(
    async (params: {
      tab: TrackingTab;
      q: string;
      paymentStatus: PaymentFilter;
      from: string;
      to: string;
      page: number;
    }) => {
      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setError(null);
      try {
        const sp = new URLSearchParams({
          tab: params.tab,
          page: String(params.page),
          pageSize: "10",
        });
        if (params.q.trim()) sp.set("q", params.q.trim());
        if (params.paymentStatus !== "all") sp.set("paymentStatus", params.paymentStatus);
        if (params.from) sp.set("from", params.from);
        if (params.to) sp.set("to", params.to);

        const res = await fetch(`/api/customer/tracking?${sp.toString()}`, {
          cache: "no-store",
          signal: controller.signal,
        });
        if (!res.ok) throw new Error("Tracking request failed.");
        const json = (await res.json()) as { ok?: boolean; data?: SerializedTrackingResult };
        if (json.ok && json.data) {
          setData(json.data);
        }
      } catch (err) {
        if ((err as Error).name !== "AbortError") {
          setError("Unable to load tracking updates right now. Please retry.");
        }
      } finally {
        setLoading(false);
      }
    },
    []
  );

  // Debounce search input
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedQuery(searchInput);
      setPage(1);
    }, 300);
    return () => clearTimeout(timer);
  }, [searchInput]);

  // Refetch on filter/tab/search/page change (skip initial SSR hydration render)
  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    void fetchTracking({
      tab,
      q: debouncedQuery,
      paymentStatus,
      from: dateFrom,
      to: dateTo,
      page,
    });
  }, [tab, debouncedQuery, paymentStatus, dateFrom, dateTo, page, fetchTracking]);

  const activeFilterCount =
    (paymentStatus !== "all" ? 1 : 0) + (dateFrom ? 1 : 0) + (dateTo ? 1 : 0);

  function clearAllFilters() {
    setSearchInput("");
    setDebouncedQuery("");
    setPaymentStatus("all");
    setDateFrom("");
    setDateTo("");
    setTab("all");
    setPage(1);
    setFiltersOpen(false);
  }

  async function handlePayOrder(order: SerializedTrackedOrder) {
    setPayingOrderId(order.id);
    setNotice(null);
    try {
      const res = await fetch(`/api/customer/orders/${order.id}/retry-payment`, {
        method: "POST",
      });
      const json = (await res.json()) as {
        ok?: boolean;
        error?: { message?: string };
        keyId?: string;
        razorpayOrderId?: string;
        amountPaise?: number;
        currency?: string;
        orderNumber?: string;
        prefill?: { name: string; email: string; contact: string };
      };
      if (!res.ok || !json.ok || !json.razorpayOrderId) {
        setNotice({
          type: "warning",
          text:
            json.error?.message ??
            "Could not open online payment right now. Open order details or contact support.",
        });
        return;
      }
      // Navigate to the dedicated order details page where Razorpay Checkout SDK is managed
      router.push(`/customer/orders/${order.id}`);
    } catch {
      setNotice({
        type: "error",
        text: "Network error while checking payment eligibility. Please try again.",
      });
    } finally {
      setPayingOrderId(null);
    }
  }

  async function handleConfirmCancel() {
    if (!cancelTarget) return;
    setCancelling(true);
    setNotice(null);
    try {
      const res = await fetch(`/api/customer/orders/${cancelTarget.id}/cancel`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ reason: cancelReason }),
      });
      const json = (await res.json()) as { ok?: boolean; error?: { message?: string } };
      if (!res.ok || !json.ok) {
        setNotice({
          type: "error",
          text: json.error?.message ?? "This order could not be cancelled.",
        });
        return;
      }
      const cancelledNum = cancelTarget.orderNumber;
      setCancelTarget(null);
      setNotice({
        type: "success",
        text: `Order ${cancelledNum} has been cancelled.`,
      });
      void fetchTracking({
        tab,
        q: debouncedQuery,
        paymentStatus,
        from: dateFrom,
        to: dateTo,
        page,
      });
    } catch {
      setNotice({
        type: "error",
        text: "Network error while cancelling order. Please try again.",
      });
    } finally {
      setCancelling(false);
    }
  }

  const hasActiveFilters = Boolean(debouncedQuery.trim() || activeFilterCount > 0 || tab !== "all");

  return (
    <div className="space-y-4">
      {/* Compact Breadcrumb + Page Heading */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="space-y-0.5">
          <nav
            aria-label="Breadcrumb"
            className="hidden items-center gap-1.5 text-xs text-muted-foreground sm:flex"
          >
            <Link href="/" className="hover:text-foreground">
              <Home className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="sr-only">Home</span>
            </Link>
            <span aria-hidden="true">›</span>
            <Link href="/customer" className="hover:text-foreground">
              Customer Portal
            </Link>
            <span aria-hidden="true">›</span>
            <span className="font-semibold text-foreground">Track Orders</span>
          </nav>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-[26px]">
            Track Orders
          </h1>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Track the real-time status of your orders and deliveries.
          </p>
        </div>

        <Button
          size="sm"
          variant="outline"
          disabled={loading}
          onClick={() =>
            void fetchTracking({
              tab,
              q: debouncedQuery,
              paymentStatus,
              from: dateFrom,
              to: dateTo,
              page,
            })
          }
          leftIcon={
            <RefreshCw
              className={cn("h-3.5 w-3.5", loading && "animate-spin")}
              aria-hidden="true"
            />
          }
        >
          Refresh
        </Button>
      </div>

      {/* Search + Filters Bar */}
      <div className="flex items-center gap-2">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by Order ID, Product or Tracking No..."
            aria-label="Search orders by order number, product name, or tracking number"
            className="h-10 w-full rounded-xl border border-border bg-surface pl-9 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand-primary focus:outline-none"
          />
          {searchInput && (
            <button
              type="button"
              onClick={() => setSearchInput("")}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <button
          type="button"
          onClick={() => setFiltersOpen((prev) => !prev)}
          aria-expanded={filtersOpen}
          className={cn(
            "inline-flex h-10 shrink-0 items-center gap-2 rounded-xl border px-3.5 text-sm font-medium transition-colors",
            filtersOpen || activeFilterCount > 0
              ? "border-brand-primary bg-brand-light-green text-brand-primary"
              : "border-border bg-surface text-foreground hover:bg-muted-surface"
          )}
        >
          <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
          <span>Filters</span>
          {activeFilterCount > 0 && (
            <span className="inline-flex h-5 min-w-5 items-center justify-center rounded-full bg-brand-primary px-1 text-[11px] font-bold text-white">
              {activeFilterCount}
            </span>
          )}
        </button>
      </div>

      {/* Collapsible Filter Panel */}
      {filtersOpen && (
        <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
            <div className="space-y-1">
              <label className="block text-xs font-medium text-muted-foreground">
                Payment Status
              </label>
              <select
                value={paymentStatus}
                onChange={(e) => {
                  setPaymentStatus(e.target.value as PaymentFilter);
                  setPage(1);
                }}
                className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus:border-brand-primary focus:outline-none"
              >
                <option value="all">All Payment Statuses</option>
                <option value="pending">Pending Payment</option>
                <option value="captured">Paid</option>
                <option value="failed">Payment Failed</option>
                <option value="cod_pending">Pay on Delivery</option>
                <option value="refunded">Refunded</option>
              </select>
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-muted-foreground">From Date</label>
              <input
                type="date"
                value={dateFrom}
                onChange={(e) => {
                  setDateFrom(e.target.value);
                  setPage(1);
                }}
                className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus:border-brand-primary focus:outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-xs font-medium text-muted-foreground">To Date</label>
              <input
                type="date"
                value={dateTo}
                onChange={(e) => {
                  setDateTo(e.target.value);
                  setPage(1);
                }}
                className="h-9 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus:border-brand-primary focus:outline-none"
              />
            </div>
          </div>
          <div className="mt-3 flex items-center justify-end gap-2">
            <Button size="sm" variant="ghost" onClick={clearAllFilters}>
              Clear All
            </Button>
            <Button size="sm" onClick={() => setFiltersOpen(false)}>
              Done
            </Button>
          </div>
        </div>
      )}

      {/* Horizontal Status Tabs */}
      <div
        role="tablist"
        aria-label="Filter orders by status"
        className="flex gap-2 overflow-x-auto pb-1"
      >
        {TAB_ITEMS.map((item) => {
          const isActive = tab === item.key;
          const tabCount = data.counts[item.key];
          return (
            <button
              key={item.key}
              type="button"
              role="tab"
              aria-selected={isActive}
              onClick={() => {
                setTab(item.key);
                setPage(1);
              }}
              className={cn(
                "relative shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-semibold whitespace-nowrap transition-colors sm:text-sm",
                isActive
                  ? "border-brand-primary bg-brand-primary text-white shadow-xs"
                  : "border-border bg-surface text-foreground hover:border-brand-primary/40 hover:bg-brand-light-green/40"
              )}
            >
              {item.label} ({tabCount})
            </button>
          );
        })}
      </div>

      {/* Removable Active Filter Chips */}
      {activeFilterCount > 0 && (
        <div className="flex flex-wrap items-center gap-2 text-xs">
          {paymentStatus !== "all" && (
            <button
              type="button"
              onClick={() => setPaymentStatus("all")}
              className="inline-flex items-center gap-1 rounded-full bg-brand-light-green px-2.5 py-1 font-medium text-brand-primary"
            >
              Payment: {paymentStatus} <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
          {dateFrom && (
            <button
              type="button"
              onClick={() => setDateFrom("")}
              className="inline-flex items-center gap-1 rounded-full bg-brand-light-green px-2.5 py-1 font-medium text-brand-primary"
            >
              From: {dateFrom} <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
          {dateTo && (
            <button
              type="button"
              onClick={() => setDateTo("")}
              className="inline-flex items-center gap-1 rounded-full bg-brand-light-green px-2.5 py-1 font-medium text-brand-primary"
            >
              To: {dateTo} <X className="h-3 w-3" aria-hidden="true" />
            </button>
          )}
        </div>
      )}

      {!data.configured && (
        <InlineAlert variant="warning" title="Database Connection Unavailable">
          Unable to retrieve live order tracking data right now. Please try again shortly.
        </InlineAlert>
      )}

      {error && (
        <InlineAlert variant="error" title="Tracking Error">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{error}</span>
            <Button
              size="sm"
              variant="outline"
              onClick={() =>
                void fetchTracking({
                  tab,
                  q: debouncedQuery,
                  paymentStatus,
                  from: dateFrom,
                  to: dateTo,
                  page,
                })
              }
            >
              Retry
            </Button>
          </div>
        </InlineAlert>
      )}

      {notice && (
        <InlineAlert
          variant={notice.type === "error" ? "error" : notice.type}
          title={
            notice.type === "success"
              ? "Order Updated"
              : notice.type === "warning"
                ? "Action Required"
                : "Could Not Complete Action"
          }
        >
          {notice.text}
        </InlineAlert>
      )}

      {/* Tracking Order Cards */}
      <div className={cn("space-y-3.5 transition-opacity", loading && "opacity-60")}>
        {data.items.length === 0 ? (
          <div className="rounded-2xl border border-border bg-surface p-8 shadow-sm">
            <EmptyState
              title={
                hasActiveFilters ? "No orders match your current filters" : "No orders to track yet"
              }
              description={
                hasActiveFilters
                  ? "Try clearing your search or status filter to view all orders."
                  : "Once you place an order, live payment and fulfillment tracking will appear here."
              }
              action={
                hasActiveFilters ? (
                  <Button size="sm" variant="outline" onClick={clearAllFilters}>
                    Clear Filters
                  </Button>
                ) : (
                  <Link href="/customer/products">
                    <Button
                      size="sm"
                      leftIcon={<ShoppingBag className="h-4 w-4" aria-hidden="true" />}
                    >
                      Continue Shopping
                    </Button>
                  </Link>
                )
              }
            />
          </div>
        ) : (
          data.items.map((ord) => (
            <OrderTrackingCard
              key={ord.id}
              order={ord}
              onPayClick={(o) => void handlePayOrder(o)}
              onCancelClick={(o) => {
                setCancelReason(CANCELLATION_REASONS[0]);
                setCancelTarget(o);
              }}
              payingOrderId={payingOrderId}
            />
          ))
        )}
      </div>

      {/* Pagination */}
      {(page > 1 || data.hasNextPage) && (
        <div className="flex items-center justify-between rounded-xl border border-border bg-surface px-4 py-2.5 text-xs">
          <span className="text-muted-foreground">
            Page {page} · {data.totalCount} matching orders
          </span>
          <div className="flex gap-2">
            <Button
              size="sm"
              variant="outline"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
            >
              Previous
            </Button>
            <Button
              size="sm"
              variant="outline"
              disabled={!data.hasNextPage || loading}
              onClick={() => setPage((p) => p + 1)}
            >
              Next
            </Button>
          </div>
        </div>
      )}

      {/* Need Help with Tracking? Support Card — matching reference image */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#d6eadc] bg-[#eef8f1] p-4 shadow-sm sm:p-5">
        <div className="flex items-center gap-3 min-w-0">
          <span className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full bg-white text-brand-primary shadow-xs">
            <Headphones className="h-5 w-5" aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <h2 className="font-heading text-sm font-bold text-foreground sm:text-base">
              Need Help with Tracking?
            </h2>
            <p className="text-xs text-muted-foreground">
              Get support for your order, delivery or payment.
            </p>
          </div>
        </div>
        <Link href="/customer/support">
          <Button
            size="sm"
            variant="outline"
            className="border-brand-primary/30 bg-white text-brand-primary hover:bg-white/90"
            rightIcon={<ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />}
          >
            Contact Support
          </Button>
        </Link>
      </section>

      {/* Cancel Order Confirmation Dialog */}
      {cancelTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="cancel-order-title"
          className="fixed inset-0 z-[var(--z-modal)] flex items-center justify-center bg-[var(--overlay-bg)] p-4"
        >
          <div className="w-full max-w-md rounded-2xl border border-border bg-surface p-5 shadow-xl">
            <h3 id="cancel-order-title" className="font-heading text-lg font-bold text-foreground">
              Cancel Order {cancelTarget.orderNumber}?
            </h3>
            <p className="mt-1 text-xs text-muted-foreground">
              Order amount:{" "}
              <strong className="tabular-nums text-foreground">
                {formatINR(cancelTarget.totalAmount)}
              </strong>
              . Eligible refunds will be processed after backend verification.
            </p>

            <div className="mt-4 space-y-1.5">
              <label
                htmlFor="cancel-reason-select"
                className="block text-xs font-medium text-foreground"
              >
                Reason for cancellation
              </label>
              <select
                id="cancel-reason-select"
                value={cancelReason}
                onChange={(e) => setCancelReason(e.target.value)}
                className="h-10 w-full rounded-lg border border-border bg-surface px-3 text-sm text-foreground focus:border-brand-primary focus:outline-none"
              >
                {CANCELLATION_REASONS.map((r) => (
                  <option key={r} value={r}>
                    {r}
                  </option>
                ))}
              </select>
            </div>

            <div className="mt-5 flex items-center justify-end gap-2">
              <Button
                size="sm"
                variant="outline"
                disabled={cancelling}
                onClick={() => setCancelTarget(null)}
              >
                Keep Order
              </Button>
              <Button
                size="sm"
                disabled={cancelling}
                onClick={() => void handleConfirmCancel()}
                className="bg-danger text-white hover:bg-danger/90"
              >
                {cancelling ? "Cancelling..." : "Confirm Cancel"}
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
