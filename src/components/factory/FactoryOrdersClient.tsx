"use client";

import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  ClipboardList,
  Download,
  Eye,
  FileText,
  IndianRupee,
  LayoutGrid,
  List,
  MapPin,
  Package,
  Phone,
  RefreshCw,
  RotateCcw,
  Search,
  ShoppingCart,
  Truck,
  X,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useMemo, useState } from "react";
import { EmptyState, InlineAlert } from "@/components/feedback/Feedback";
import { Button } from "@/components/ui/Button";
import type {
  FactoryInvoiceRowDTO,
  FactoryOrderRowDTO,
  FactoryReturnRowDTO,
} from "@/modules/manufacturing/factory-orders-service";
import {
  computeOrderKpis,
  getNextAllowedStatuses,
  type OrderFulfillmentStatus,
} from "@/modules/manufacturing/order-state-machine";
import { cn, formatINR } from "@/lib/utils";

type OrdersTab = "marketplace" | "all" | "pending" | "returns" | "invoices" | "analytics";

export interface FactoryOrdersDashboardProps {
  initialOrders: FactoryOrderRowDTO[];
  initialReturns: FactoryReturnRowDTO[];
  initialInvoices: FactoryInvoiceRowDTO[];
  initialEventsByOrder: Record<
    string,
    Array<{ status: string; title: string; description: string | null; createdAt: string }>
  >;
}

const TIMELINE_STEPS = [
  { key: "pending", label: "Ordered" },
  { key: "processing", label: "Processing" },
  { key: "packed", label: "Packed" },
  { key: "dispatched", label: "Dispatched" },
  { key: "delivered", label: "Delivered" },
] as const;

function getStepIndex(status: string): number {
  if (status === "confirmed" || status === "pending") return 0;
  if (status === "processing") return 1;
  if (status === "packed") return 2;
  if (status === "dispatched" || status === "out_for_delivery") return 3;
  if (status === "delivered") return 4;
  return -1;
}

function statusPillClasses(status: string): string {
  switch (status) {
    case "delivered":
      return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
    case "dispatched":
    case "out_for_delivery":
      return "bg-violet-50 text-violet-700 ring-1 ring-violet-200";
    case "processing":
    case "packed":
      return "bg-sky-50 text-sky-700 ring-1 ring-sky-200";
    case "cancelled":
      return "bg-rose-50 text-rose-700 ring-1 ring-rose-200";
    default:
      return "bg-amber-50 text-amber-700 ring-1 ring-amber-200";
  }
}

export function FactoryOrdersClient({
  initialOrders,
  initialReturns,
  initialInvoices,
  initialEventsByOrder,
}: FactoryOrdersDashboardProps) {
  const [orders, setOrders] = useState(initialOrders);
  const [returns, setReturns] = useState(initialReturns);
  const [invoicesList, setInvoicesList] = useState(initialInvoices);
  const [eventsByOrder, setEventsByOrder] = useState(initialEventsByOrder);

  const [activeTab, setActiveTab] = useState<OrdersTab>("marketplace");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [selectedOrder, setSelectedOrder] = useState<FactoryOrderRowDTO | null>(null);

  const [syncing, setSyncing] = useState(false);
  const [updatingId, setUpdatingId] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const kpis = useMemo(() => computeOrderKpis(orders, returns.length), [orders, returns.length]);

  const handleSync = useCallback(async () => {
    setSyncing(true);
    setBanner(null);
    try {
      const res = await fetch("/api/factory/orders", { cache: "no-store" });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        data?: {
          orders: FactoryOrderRowDTO[];
          returns: FactoryReturnRowDTO[];
          invoicesList: FactoryInvoiceRowDTO[];
          eventsByOrder: typeof eventsByOrder;
        };
      };
      if (!res.ok || !json.data) throw new Error("Failed to sync orders.");
      setOrders(json.data.orders);
      setReturns(json.data.returns);
      setInvoicesList(json.data.invoicesList);
      setEventsByOrder(json.data.eventsByOrder);
      setBanner({ type: "success", text: `Synced ${json.data.orders.length} order record(s).` });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Unable to sync orders.",
      });
    } finally {
      setSyncing(false);
    }
  }, []);

  async function handleStatusTransition(
    order: FactoryOrderRowDTO,
    nextStatus: OrderFulfillmentStatus
  ) {
    setUpdatingId(order.orderItemId);
    setBanner(null);
    try {
      const res = await fetch("/api/factory/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ orderItemId: order.orderItemId, fulfillmentStatus: nextStatus }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: { message?: string };
      };
      if (!res.ok || !json.ok) {
        throw new Error(json.error?.message || "Failed to update order status.");
      }
      setOrders((prev) =>
        prev.map((row) =>
          row.orderItemId === order.orderItemId ? { ...row, fulfillmentStatus: nextStatus } : row
        )
      );
      setSelectedOrder((prev) =>
        prev && prev.orderItemId === order.orderItemId
          ? { ...prev, fulfillmentStatus: nextStatus }
          : prev
      );
      setBanner({
        type: "success",
        text: `Order ${order.orderNumber} updated to ${nextStatus.replaceAll("_", " ")}.`,
      });
    } catch (err) {
      setBanner({
        type: "error",
        text: err instanceof Error ? err.message : "Status update failed.",
      });
    } finally {
      setUpdatingId(null);
    }
  }

  const filteredOrders = useMemo(() => {
    return orders.filter((o) => {
      if (
        activeTab === "pending" &&
        o.fulfillmentStatus !== "pending" &&
        o.fulfillmentStatus !== "confirmed"
      ) {
        return false;
      }
      if (statusFilter && o.fulfillmentStatus !== statusFilter) return false;
      if (paymentFilter && o.paymentStatus !== paymentFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return (
          o.orderNumber.toLowerCase().includes(q) ||
          o.customerName.toLowerCase().includes(q) ||
          o.customerPhone.toLowerCase().includes(q) ||
          o.productName.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [orders, activeTab, statusFilter, paymentFilter, search]);

  const completedPct =
    kpis.totalOrders > 0 ? ((kpis.completed / kpis.totalOrders) * 100).toFixed(1) : "0.0";
  const returnsPct =
    kpis.totalOrders > 0 ? ((kpis.returns / kpis.totalOrders) * 100).toFixed(1) : "0.0";

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#075532]">
            <ShoppingCart className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-2xl font-bold leading-tight text-foreground">
              Marketplace Orders &amp; Sales
            </h1>
            <p className="text-xs text-muted-foreground">
              Manage assigned marketplace orders, fulfillment, dispatch, returns, and invoicing.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            size="sm"
            variant="outline"
            loading={syncing}
            onClick={handleSync}
            className="h-9 gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sync Orders</span>
          </Button>
          <a
            href="/api/factory/orders/export"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-white px-3 text-xs font-semibold text-foreground hover:bg-muted-surface"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export CSV</span>
          </a>
          <Link
            href="/factory/accounts/invoices"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#075532] px-3.5 text-xs font-semibold text-white hover:bg-[#086B3E]"
          >
            <FileText className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Invoices</span>
          </Link>
        </div>
      </div>

      {/* Tabs */}
      <div
        role="tablist"
        aria-label="Orders & Sales views"
        className="flex gap-1.5 overflow-x-auto rounded-xl border border-border bg-white p-1.5 shadow-sm [scrollbar-width:none]"
      >
        {[
          { id: "marketplace" as OrdersTab, label: "Marketplace Orders", icon: ShoppingCart },
          { id: "all" as OrdersTab, label: "All Orders", icon: ClipboardList },
          {
            id: "pending" as OrdersTab,
            label: "Pending Actions",
            icon: AlertCircle,
            badge: kpis.pending,
          },
          { id: "returns" as OrdersTab, label: "Returns & Refunds", icon: RotateCcw },
          { id: "invoices" as OrdersTab, label: "Invoices", icon: FileText },
          { id: "analytics" as OrdersTab, label: "Analytics", icon: BarChart3 },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              role="tab"
              aria-selected={active}
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                active
                  ? "bg-[#075532] text-white"
                  : "text-[#475467] hover:bg-[#F6F8F7] hover:text-foreground"
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
              {tab.badge && tab.badge > 0 ? (
                <span className="ml-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-rose-600 px-1 text-[10px] font-bold text-white">
                  {tab.badge}
                </span>
              ) : null}
            </button>
          );
        })}
      </div>

      {banner && (
        <InlineAlert variant={banner.type === "success" ? "success" : "error"}>
          {banner.text}
        </InlineAlert>
      )}

      {/* 7 KPI Cards matching reference */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 xl:grid-cols-7">
        {[
          {
            label: "Total Orders",
            value: String(kpis.totalOrders),
            sub: "Assigned",
            tone: "bg-[#EEF8F1] border-[#CBE8D3]",
            icon: <ShoppingCart className="h-4 w-4 text-[#075532]" aria-hidden="true" />,
            filter: "",
          },
          {
            label: "Pending",
            value: String(kpis.pending),
            sub: "Action needed",
            tone: "bg-[#EFF6FF] border-[#DBEAFE]",
            icon: <AlertCircle className="h-4 w-4 text-blue-600" aria-hidden="true" />,
            filter: "pending",
          },
          {
            label: "Processing",
            value: String(kpis.processing),
            sub: "Prep & packing",
            tone: "bg-[#FFFBEB] border-[#FEF3C7]",
            icon: <Package className="h-4 w-4 text-amber-600" aria-hidden="true" />,
            filter: "processing",
          },
          {
            label: "In Dispatch",
            value: String(kpis.inDispatch),
            sub: "On the way",
            tone: "bg-[#F5F3FF] border-[#EDE9FE]",
            icon: <Truck className="h-4 w-4 text-violet-600" aria-hidden="true" />,
            filter: "dispatched",
          },
          {
            label: "Completed",
            value: String(kpis.completed),
            sub: `${completedPct}%`,
            tone: "bg-[#ECFDF5] border-[#D1FAE5]",
            icon: <CheckCircle2 className="h-4 w-4 text-emerald-700" aria-hidden="true" />,
            filter: "delivered",
          },
          {
            label: "Returns",
            value: String(kpis.returns),
            sub: `${returnsPct}%`,
            tone: "bg-[#FEF2F2] border-[#FEE2E2]",
            icon: <RotateCcw className="h-4 w-4 text-rose-600" aria-hidden="true" />,
            filter: null,
          },
          {
            label: "Net Order Value",
            value: formatINR(kpis.netSales.toFixed(0)),
            sub: "Excl. cancelled",
            tone: "bg-[#F5F3FF] border-[#DDD6FE]",
            icon: <IndianRupee className="h-4 w-4 text-violet-700" aria-hidden="true" />,
            filter: "",
          },
        ].map((card) => (
          <button
            key={card.label}
            type="button"
            onClick={() => {
              if (card.filter === null) {
                setActiveTab("returns");
              } else {
                setStatusFilter(card.filter);
                setActiveTab("all");
              }
            }}
            className={cn(
              "flex flex-col gap-1 rounded-xl border p-3 text-left transition-shadow hover:shadow-sm",
              card.tone
            )}
          >
            <div className="flex items-center gap-1.5">
              {card.icon}
              <span className="truncate text-[11px] font-semibold text-muted-foreground">
                {card.label}
              </span>
            </div>
            <p className="text-lg font-extrabold tabular-nums text-foreground">{card.value}</p>
            <p className="text-[10px] text-muted-foreground">{card.sub}</p>
          </button>
        ))}
      </div>

      {/* Main Content Area + Collapsible Right Drawer */}
      {(activeTab === "marketplace" || activeTab === "all" || activeTab === "pending") && (
        <div className="flex flex-col gap-4 lg:flex-row">
          <div className="min-w-0 flex-1 space-y-3 rounded-xl border border-border bg-white p-4">
            {/* Search & Filters Bar */}
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="relative min-w-[200px] flex-1 max-w-sm">
                <Search
                  className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Search Order ID, Customer, Mobile..."
                  className="h-9 w-full rounded-lg border border-border bg-background pl-8 pr-3 text-xs focus:border-[#075532] focus:outline-none"
                />
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <select
                  value={statusFilter}
                  onChange={(e) => setStatusFilter(e.target.value)}
                  aria-label="Filter by status"
                  className="h-9 rounded-lg border border-border bg-background px-2.5 text-xs"
                >
                  <option value="">All Status</option>
                  <option value="pending">Pending</option>
                  <option value="confirmed">Confirmed</option>
                  <option value="processing">Processing</option>
                  <option value="packed">Packed</option>
                  <option value="dispatched">Dispatched</option>
                  <option value="delivered">Delivered</option>
                  <option value="cancelled">Cancelled</option>
                </select>
                <select
                  value={paymentFilter}
                  onChange={(e) => setPaymentFilter(e.target.value)}
                  aria-label="Filter by payment"
                  className="h-9 rounded-lg border border-border bg-background px-2.5 text-xs"
                >
                  <option value="">All Payment</option>
                  <option value="paid">Paid</option>
                  <option value="pending">Pending</option>
                  <option value="cod">COD</option>
                </select>
                <div className="inline-flex overflow-hidden rounded-lg border border-border">
                  <button
                    type="button"
                    aria-label="Table view"
                    onClick={() => setViewMode("table")}
                    className={cn(
                      "p-2",
                      viewMode === "table"
                        ? "bg-[#075532] text-white"
                        : "bg-white text-muted-foreground"
                    )}
                  >
                    <List className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="Grid view"
                    onClick={() => setViewMode("grid")}
                    className={cn(
                      "p-2",
                      viewMode === "grid"
                        ? "bg-[#075532] text-white"
                        : "bg-white text-muted-foreground"
                    )}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {filteredOrders.length === 0 ? (
              <EmptyState
                title="No Orders Found"
                description="When customers purchase your published products from the Packntry marketplace, fulfillment orders appear here automatically."
              />
            ) : viewMode === "grid" ? (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {filteredOrders.map((ord) => (
                  <button
                    key={ord.orderItemId}
                    type="button"
                    onClick={() => setSelectedOrder(ord)}
                    className={cn(
                      "rounded-xl border p-3.5 text-left transition-colors hover:border-[#075532]",
                      selectedOrder?.orderItemId === ord.orderItemId
                        ? "border-[#075532] bg-[#F2FBF5]"
                        : "border-border bg-white"
                    )}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-mono text-xs font-bold">{ord.orderNumber}</span>
                      <span
                        className={cn(
                          "rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize",
                          statusPillClasses(ord.fulfillmentStatus)
                        )}
                      >
                        {ord.fulfillmentStatus.replaceAll("_", " ")}
                      </span>
                    </div>
                    <p className="mt-1.5 truncate text-xs font-semibold text-foreground">
                      {ord.productName} × {ord.quantity}
                    </p>
                    <div className="mt-2 flex items-center justify-between text-xs">
                      <span className="text-muted-foreground">{ord.customerName}</span>
                      <span className="font-bold tabular-nums text-[#075532]">
                        {formatINR(ord.lineTotal)}
                      </span>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-xs">
                  <thead className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
                    <tr>
                      <th className="whitespace-nowrap py-2.5 pr-3">Order ID</th>
                      <th className="whitespace-nowrap py-2.5 pr-3">Customer</th>
                      <th className="whitespace-nowrap py-2.5 pr-3">Product</th>
                      <th className="whitespace-nowrap py-2.5 pr-3">Amount</th>
                      <th className="whitespace-nowrap py-2.5 pr-3">Payment</th>
                      <th className="whitespace-nowrap py-2.5 pr-3">Status</th>
                      <th className="whitespace-nowrap py-2.5 pr-3">Date</th>
                      <th className="whitespace-nowrap py-2.5">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredOrders.map((ord) => (
                      <tr
                        key={ord.orderItemId}
                        onClick={() => setSelectedOrder(ord)}
                        className={cn(
                          "cursor-pointer transition-colors hover:bg-[#F8FAF9]",
                          selectedOrder?.orderItemId === ord.orderItemId && "bg-[#EEF8F1]"
                        )}
                      >
                        <td className="whitespace-nowrap py-2.5 pr-3">
                          <p className="font-mono font-bold text-foreground">{ord.orderNumber}</p>
                          <span className="inline-flex rounded bg-[#E8F5EC] px-1.5 py-0.5 text-[10px] font-semibold text-[#075532]">
                            {ord.source}
                          </span>
                        </td>
                        <td className="whitespace-nowrap py-2.5 pr-3">
                          <p className="font-semibold text-foreground">{ord.customerName}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {ord.customerPhone || ord.shippingCity || "—"}
                          </p>
                        </td>
                        <td className="py-2.5 pr-3">
                          <p className="line-clamp-1 font-medium text-foreground">
                            {ord.productName}
                          </p>
                          <p className="text-[11px] text-muted-foreground">Qty: {ord.quantity}</p>
                        </td>
                        <td className="whitespace-nowrap py-2.5 pr-3 font-bold tabular-nums">
                          {formatINR(ord.lineTotal)}
                        </td>
                        <td className="whitespace-nowrap py-2.5 pr-3">
                          <span
                            className={cn(
                              "rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize",
                              ord.paymentStatus === "paid" || ord.paymentStatus === "captured"
                                ? "bg-emerald-50 text-emerald-700"
                                : "bg-amber-50 text-amber-700"
                            )}
                          >
                            {ord.paymentStatus.replaceAll("_", " ")}
                          </span>
                        </td>
                        <td className="whitespace-nowrap py-2.5 pr-3">
                          <span
                            className={cn(
                              "rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize",
                              statusPillClasses(ord.fulfillmentStatus)
                            )}
                          >
                            {ord.fulfillmentStatus.replaceAll("_", " ")}
                          </span>
                        </td>
                        <td className="whitespace-nowrap py-2.5 pr-3 text-[11px] text-muted-foreground">
                          {new Date(ord.createdAt).toLocaleDateString("en-IN", {
                            day: "2-digit",
                            month: "short",
                            year: "numeric",
                          })}
                        </td>
                        <td className="whitespace-nowrap py-2.5">
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedOrder(ord);
                            }}
                            className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-semibold text-[#075532] hover:bg-[#E8F5EC]"
                          >
                            <Eye className="h-3 w-3" aria-hidden="true" />
                            View
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>

          {/* Right-side collapsible Order Details Drawer (closed by default!) */}
          {selectedOrder && (
            <aside
              aria-label="Order details drawer"
              className="w-full shrink-0 space-y-4 rounded-xl border border-border bg-white p-4 shadow-md lg:w-[360px]"
            >
              <div className="flex items-start justify-between gap-2 border-b border-border pb-3">
                <div>
                  <div className="flex items-center gap-2">
                    <h2 className="font-mono text-base font-bold text-foreground">
                      {selectedOrder.orderNumber}
                    </h2>
                    <span className="rounded bg-[#E8F5EC] px-1.5 py-0.5 text-[10px] font-semibold text-[#075532]">
                      {selectedOrder.source}
                    </span>
                  </div>
                  <p className="mt-0.5 text-[11px] text-muted-foreground">
                    Placed {new Date(selectedOrder.createdAt).toLocaleString("en-IN")}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedOrder(null)}
                  aria-label="Close order drawer"
                  className="rounded-full p-1 text-muted-foreground hover:bg-muted-surface hover:text-foreground"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              {/* Order Progress Timeline */}
              <div>
                <div className="flex items-center justify-between">
                  {TIMELINE_STEPS.map((step, idx) => {
                    const activeIdx = getStepIndex(selectedOrder.fulfillmentStatus);
                    const done = activeIdx >= idx;
                    return (
                      <div key={step.key} className="flex flex-1 flex-col items-center">
                        <span
                          className={cn(
                            "inline-flex h-6 w-6 items-center justify-center rounded-full text-[10px] font-bold",
                            done ? "bg-[#075532] text-white" : "bg-slate-200 text-slate-500"
                          )}
                        >
                          {idx + 1}
                        </span>
                        <span className="mt-1 text-[9px] font-semibold text-muted-foreground">
                          {step.label}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Customer Details */}
              <div className="rounded-lg border border-border bg-[#F8FAF9] p-3 text-xs space-y-1">
                <p className="font-bold text-foreground">{selectedOrder.customerName}</p>
                {selectedOrder.customerPhone && (
                  <p className="flex items-center gap-1.5 text-muted-foreground">
                    <Phone className="h-3.5 w-3.5 text-[#075532]" aria-hidden="true" />
                    {selectedOrder.customerPhone}
                  </p>
                )}
                <p className="flex items-start gap-1.5 text-muted-foreground">
                  <MapPin
                    className="mt-0.5 h-3.5 w-3.5 shrink-0 text-[#075532]"
                    aria-hidden="true"
                  />
                  <span>{selectedOrder.shippingAddressText}</span>
                </p>
              </div>

              {/* Order Item */}
              <div className="rounded-lg border border-border p-3 text-xs">
                <p className="font-bold text-foreground">Order Item</p>
                <div className="mt-2 flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-foreground">{selectedOrder.productName}</p>
                    <p className="text-muted-foreground">
                      {selectedOrder.quantity} × {formatINR(selectedOrder.unitPrice)}
                    </p>
                  </div>
                  <p className="font-bold tabular-nums text-[#075532]">
                    {formatINR(selectedOrder.lineTotal)}
                  </p>
                </div>
              </div>

              {/* Financial Summary */}
              <div className="space-y-1.5 rounded-lg border border-border bg-[#EEF8F1] p-3 text-xs">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Payment Status</span>
                  <span className="font-semibold capitalize">
                    {selectedOrder.paymentStatus.replaceAll("_", " ")}
                  </span>
                </div>
                <div className="flex justify-between border-t border-[#CBE8D3] pt-1.5 text-sm font-bold text-[#075532]">
                  <span>Total Amount</span>
                  <span className="tabular-nums">{formatINR(selectedOrder.lineTotal)}</span>
                </div>
              </div>

              {/* Valid State-Machine Actions */}
              <div className="space-y-2">
                <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                  Fulfillment Actions
                </p>
                {getNextAllowedStatuses(selectedOrder.fulfillmentStatus).length === 0 ? (
                  <p className="text-xs text-muted-foreground">
                    Order is in a final state ({selectedOrder.fulfillmentStatus}).
                  </p>
                ) : (
                  <div className="grid grid-cols-2 gap-2">
                    {getNextAllowedStatuses(selectedOrder.fulfillmentStatus).map((nextSt) => (
                      <Button
                        key={nextSt}
                        size="sm"
                        loading={updatingId === selectedOrder.orderItemId}
                        variant={nextSt === "cancelled" ? "outline" : "primary"}
                        onClick={() => handleStatusTransition(selectedOrder, nextSt)}
                        className="capitalize"
                      >
                        {nextSt.replaceAll("_", " ")}
                      </Button>
                    ))}
                  </div>
                )}

                <div className="grid grid-cols-3 gap-1.5 pt-1 text-[10px]">
                  <Link
                    href="/factory/warehouse/picking"
                    className="rounded-md border border-border bg-white py-1.5 text-center font-semibold hover:bg-muted-surface"
                  >
                    Picking
                  </Link>
                  <Link
                    href="/factory/logistics/shipments"
                    className="rounded-md border border-border bg-white py-1.5 text-center font-semibold hover:bg-muted-surface"
                  >
                    Dispatch
                  </Link>
                  <Link
                    href="/factory/accounts/invoices"
                    className="rounded-md border border-border bg-white py-1.5 text-center font-semibold hover:bg-muted-surface"
                  >
                    Invoice
                  </Link>
                </div>
              </div>

              {/* Events Log */}
              {(eventsByOrder[selectedOrder.orderId] ?? []).length > 0 && (
                <div className="space-y-2 border-t border-border pt-3">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
                    Activity Timeline
                  </p>
                  <ul className="space-y-2 text-[11px]">
                    {(eventsByOrder[selectedOrder.orderId] ?? []).slice(0, 5).map((ev, idx) => (
                      <li key={idx} className="border-l-2 border-[#075532] pl-2.5">
                        <p className="font-semibold text-foreground">{ev.title}</p>
                        {ev.description && (
                          <p className="text-muted-foreground">{ev.description}</p>
                        )}
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </aside>
          )}
        </div>
      )}

      {activeTab === "returns" && (
        <div className="rounded-xl border border-border bg-white p-5">
          <h2 className="text-base font-bold text-foreground">Returns &amp; Refunds</h2>
          {returns.length === 0 ? (
            <EmptyState
              title="No Return Requests"
              description="Customer return and refund requests will appear here automatically."
            />
          ) : (
            <div className="mt-3 divide-y divide-border text-xs">
              {returns.map((r) => (
                <div key={r.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="font-semibold">{r.reason}</p>
                    <p className="text-muted-foreground">
                      {new Date(r.requestedAt).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 font-semibold capitalize">
                    {r.status}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "invoices" && (
        <div className="rounded-xl border border-border bg-white p-5">
          <div className="flex items-center justify-between">
            <h2 className="text-base font-bold text-foreground">
              Issued Invoices ({invoicesList.length})
            </h2>
            <Link
              href="/factory/accounts/invoices"
              className="text-xs font-semibold text-[#075532] hover:underline"
            >
              Open Full Billing →
            </Link>
          </div>
          {invoicesList.length === 0 ? (
            <EmptyState
              title="No Invoices Issued Yet"
              description="Invoices generated from Finance & Accounts will appear here."
            />
          ) : (
            <div className="mt-3 divide-y divide-border text-xs">
              {invoicesList.map((inv) => (
                <div key={inv.id} className="flex items-center justify-between py-2.5">
                  <div>
                    <p className="font-mono font-bold">{inv.invoiceNumber}</p>
                    <p className="text-muted-foreground">
                      {new Date(inv.issuedAt).toLocaleDateString("en-IN")}
                    </p>
                  </div>
                  <div className="text-right">
                    <p className="font-bold tabular-nums">{formatINR(inv.totalAmount)}</p>
                    <p className="capitalize text-muted-foreground">{inv.status}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {activeTab === "analytics" && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
          <div className="rounded-xl border border-border bg-white p-5">
            <p className="text-xs font-semibold text-muted-foreground">Gross Order Value</p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums">
              {formatINR(kpis.grossValue.toFixed(2))}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-white p-5">
            <p className="text-xs font-semibold text-muted-foreground">
              Net Sales (Excl. Cancelled)
            </p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums text-[#075532]">
              {formatINR(kpis.netSales.toFixed(2))}
            </p>
          </div>
          <div className="rounded-xl border border-border bg-white p-5">
            <p className="text-xs font-semibold text-muted-foreground">Outstanding Payments</p>
            <p className="mt-1 text-2xl font-extrabold tabular-nums text-amber-700">
              {formatINR(kpis.outstanding.toFixed(2))}
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
