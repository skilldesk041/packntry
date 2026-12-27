"use client";

import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Calendar,
  Check,
  CheckCircle2,
  CreditCard,
  FileText,
  Headphones,
  Heart,
  Home,
  MapPin,
  Package,
  RefreshCw,
  RotateCcw,
  ShoppingBag,
  ShoppingCart,
  Trash2,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { useState, type ReactNode } from "react";
import { useCustomerCart } from "@/components/customer/CustomerCartContext";
import { CustomerOrderCard } from "@/components/customer/CustomerOrderCard";
import { useCustomerPortal } from "@/components/customer/CustomerPortalContext";
import {
  FULFILLMENT_STAGES,
  formatCustomerDate,
  formatRelativeTime,
  getFulfillmentStageIndex,
  getOrderStatusMeta,
  getPaymentStatusMeta,
  getQuotationStatusMeta,
  maskPhoneNumber,
} from "@/components/customer/order-status";
import { EmptyState, InlineAlert } from "@/components/feedback/Feedback";
import { ProductImage } from "@/components/shared/ProductImage";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { cn, formatINR } from "@/lib/utils";
import { PERIOD_OPTIONS } from "@/modules/commerce/customer-dashboard-dates";
import type { DashboardPeriod } from "@/validations/customer";

/** Serialized version of CustomerDashboardSummary safe for Client Component props. */
export interface SerializedDashboardData {
  configured: boolean;
  period: DashboardPeriod;
  periodLabel: string;
  totalOrders: number;
  activeOrders: number;
  unpaidOrders: number;
  confirmedAwaitingDelivery: number;
  deliveredOrders: number;
  wishlistCount: number;
  unreadNotifications: number;
  pendingPaymentsCount: number;
  pendingPaymentsAmountInr: number;
  completedSpendInr: number;
  activeReturnsCount: number;
  refundsProcessingCount: number;
  refundsReceivedInr: number;
  pendingQuotationsCount: number;
  ordersRequiringAttention: Array<{
    id: string;
    type: "payment_pending" | "payment_failed" | "return_review";
    referenceNumber: string;
    title: string;
    description: string;
    amount: string | null;
    imageUrl: string | null;
    actionLabel: string;
    actionHref: string;
    createdAt: string;
  }>;
  activeOrderList: Array<{
    id: string;
    orderNumber: string;
    status: string;
    paymentStatus: string;
    totalAmount: string;
    createdAt: string;
    itemCount: number;
    primaryProductName: string | null;
    primaryProductImageUrl: string | null;
    factoryCount: number;
    latestEventTitle: string | null;
    latestEventAt: string | null;
    events: Array<{
      status: string;
      title: string;
      description: string | null;
      createdAt: string;
    }>;
  }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    status: string;
    paymentStatus: string;
    totalAmount: string;
    createdAt: string;
    itemCount: number;
    primaryProductName: string | null;
    primaryProductImageUrl: string | null;
    factoryCount: number;
    source: "marketplace" | "payment_legacy";
  }>;
  buyAgainProducts: Array<{
    id: string;
    slug: string;
    name: string;
    categoryName: string;
    imageUrl: string | null;
    currentPriceInr: string | null;
    lastOrderPriceInr: string;
    priceChanged: boolean;
    lastOrderedAt: string;
  }>;
  wishlistPreview: Array<{
    wishlistId: string;
    id: string;
    slug: string;
    name: string;
    categoryName: string;
    publicPriceInr: string | null;
    imageUrl: string | null;
  }>;
  recommendedProducts: Array<{
    id: string;
    slug: string;
    name: string;
    shortDescription: string;
    publicPriceInr: string | null;
    categoryName: string;
    imageUrl: string | null;
  }>;
  recentEnquiries: Array<{
    id: string;
    referenceNumber: string;
    subject: string | null;
    status: string;
    createdAt: string;
  }>;
  recentNotifications: Array<{
    id: string;
    title: string;
    message: string;
    type: string;
    linkHref: string | null;
    isRead: boolean;
    createdAt: string;
  }>;
  recentPayments: Array<{
    id: string;
    paymentNumber: string;
    gateway: string;
    amount: string;
    status: string;
    createdAt: string;
  }>;
  defaultAddress: {
    id: string;
    label: string;
    recipientName: string;
    phone: string;
    city: string;
    state: string;
    pincode: string;
    isDefault: boolean;
  } | null;
  publishedProductsCount: number;
}

function PackagingBannerIllustration() {
  return (
    <svg
      viewBox="0 0 220 140"
      fill="none"
      aria-hidden="true"
      className="h-28 w-44 shrink-0 sm:h-32 sm:w-52 lg:h-36 lg:w-56"
    >
      {/* Subtle organic leaves */}
      <path
        d="M168 30C178 18 196 18 196 18C196 18 194 36 180 42C170 46 160 39 168 30Z"
        fill="#4ade80"
        fillOpacity="0.65"
      />
      <path
        d="M168 41C176 32 186 27 192 22"
        stroke="#15803d"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M36 96C26 88 22 72 22 72C22 72 38 72 44 84C48 92 43 101 36 96Z"
        fill="#22c55e"
        fillOpacity="0.55"
      />
      <path d="M44 96C36 88 30 81 26 76" stroke="#166534" strokeWidth="1.5" strokeLinecap="round" />

      {/* Ground shadow */}
      <ellipse cx="115" cy="122" rx="84" ry="11" fill="#14532d" fillOpacity="0.08" />

      {/* Stacked kraft paper cups (back) */}
      <path d="M88 32L96 98H126L134 32H88Z" fill="#d4a373" stroke="#b07d4f" strokeWidth="1.2" />
      <ellipse cx="111" cy="32" rx="23" ry="5" fill="#e6ccb2" stroke="#b07d4f" strokeWidth="1.2" />
      <path d="M90 42C98 46 124 46 132 42" stroke="#b07d4f" strokeWidth="1.2" />
      <path d="M91 52C99 56 123 56 131 52" stroke="#b07d4f" strokeWidth="1.2" />
      {/* Leaf emblem on cup */}
      <path
        d="M107 74C107 67 115 65 115 65C115 65 117 73 111 76C109 77 107 76 107 74Z"
        fill="#15803d"
      />

      {/* Clamshell takeaway box (right) */}
      <path d="M134 74L142 54H188L196 74H134Z" fill="#f5f0e6" stroke="#d6ccb8" strokeWidth="1.2" />
      <path d="M131 74H199L193 102H137L131 74Z" fill="#ebe3d2" stroke="#cfc3ab" strokeWidth="1.2" />
      <line x1="131" y1="74" x2="199" y2="74" stroke="#b8ab92" strokeWidth="1.5" />

      {/* Stacked eco plates (left front) */}
      <ellipse cx="70" cy="110" rx="34" ry="8" fill="#e7dfd1" stroke="#cfc4b0" strokeWidth="1.2" />
      <ellipse cx="70" cy="104" rx="34" ry="8" fill="#efe9dc" stroke="#cfc4b0" strokeWidth="1.2" />
      <ellipse cx="70" cy="98" rx="34" ry="8" fill="#f5f1e7" stroke="#d6cbb7" strokeWidth="1.2" />
      <ellipse cx="70" cy="92" rx="34" ry="8" fill="#fcfaf5" stroke="#d8cebc" strokeWidth="1.2" />
      <ellipse cx="70" cy="92" rx="22" ry="4.5" fill="none" stroke="#e4dccb" strokeWidth="1" />

      {/* Eco bowl (front center-right) */}
      <path
        d="M104 95C104 114 116 122 132 122C148 122 160 114 160 95H104Z"
        fill="#f5efe2"
        stroke="#d4c9b4"
        strokeWidth="1.2"
      />
      <ellipse
        cx="132"
        cy="95"
        rx="28"
        ry="6.5"
        fill="#fffdf8"
        stroke="#d4c9b4"
        strokeWidth="1.2"
      />
      <ellipse cx="132" cy="95" rx="21" ry="4" fill="#efe7d6" />
    </svg>
  );
}

export function CustomerOverviewClient({
  initialData,
  greetingName,
  promoSlot,
}: {
  initialData: SerializedDashboardData;
  greetingName: string;
  promoSlot?: ReactNode;
}) {
  const { addItem } = useCustomerCart();
  const {
    wishlistCount: ctxWishlistCount,
    unreadNotifications: ctxUnreadCount,
    setWishlistCount,
    setUnreadNotifications,
    adjustWishlistCount,
    adjustUnreadNotifications,
  } = useCustomerPortal();

  const [data, setData] = useState<SerializedDashboardData>(initialData);
  const [period, setPeriod] = useState<DashboardPeriod>(initialData.period);
  const [customFrom, setCustomFrom] = useState("");
  const [customTo, setCustomTo] = useState("");
  const [loadingFilter, setLoadingFilter] = useState(false);
  const [filterError, setFilterError] = useState<string | null>(null);
  const [reorderMessage, setReorderMessage] = useState<{
    type: "success" | "warning" | "error";
    text: string;
  } | null>(null);
  const [busyProductId, setBusyProductId] = useState<string | null>(null);

  const liveWishlistCount = ctxWishlistCount ?? data.wishlistCount;
  const liveUnreadCount = ctxUnreadCount ?? data.unreadNotifications;

  async function fetchOverview(nextPeriod: DashboardPeriod, from?: string, to?: string) {
    setLoadingFilter(true);
    setFilterError(null);
    try {
      const params = new URLSearchParams({ period: nextPeriod });
      if (nextPeriod === "custom") {
        if (from) params.set("from", from);
        if (to) params.set("to", to);
      }
      const res = await fetch(`/api/customer/overview?${params.toString()}`, {
        cache: "no-store",
      });
      if (!res.ok) {
        throw new Error("Could not refresh dashboard statistics.");
      }
      const json = (await res.json()) as { ok?: boolean; data?: SerializedDashboardData };
      if (json.ok && json.data) {
        setData(json.data);
        setWishlistCount(json.data.wishlistCount);
        setUnreadNotifications(json.data.unreadNotifications);
      }
    } catch {
      setFilterError("Unable to update metrics for the selected period. Please retry.");
    } finally {
      setLoadingFilter(false);
    }
  }

  function handlePeriodChange(next: DashboardPeriod) {
    setPeriod(next);
    if (next !== "custom") {
      void fetchOverview(next);
    }
  }

  async function handleBuyAgain(product: SerializedDashboardData["buyAgainProducts"][number]) {
    setBusyProductId(product.id);
    setReorderMessage(null);
    try {
      const res = await fetch("/api/customer/reorder", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: product.id,
          historicalUnitPriceInr: Number(product.lastOrderPriceInr),
          quantity: 1,
        }),
      });
      const json = (await res.json()) as {
        ok?: boolean;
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
            historicalUnitPriceInr: number | null;
          };
        };
      };
      if (!res.ok || !json.ok || !json.data) {
        setReorderMessage({ type: "error", text: "Could not verify product availability." });
        return;
      }
      if (!json.data.available || !json.data.product) {
        setReorderMessage({
          type: "warning",
          text: json.data.reason ?? "This product is currently unavailable.",
        });
        return;
      }
      const p = json.data.product;
      addItem({
        productId: p.id,
        slug: p.slug,
        name: p.name,
        priceInr: p.currentPriceInr,
        imageUrl: p.imageUrl,
      });
      setReorderMessage({
        type: p.priceChanged ? "warning" : "success",
        text: p.priceChanged
          ? `Added ${p.name} to cart at the current price of ${formatINR(p.currentPriceInr)} (previous order was ${formatINR(p.historicalUnitPriceInr ?? 0)}).`
          : `Added ${p.name} to your cart at ${formatINR(p.currentPriceInr)}.`,
      });
    } catch {
      setReorderMessage({ type: "error", text: "Network error while checking availability." });
    } finally {
      setBusyProductId(null);
    }
  }

  async function handleRemoveWishlist(productId: string) {
    setBusyProductId(productId);
    try {
      const res = await fetch("/api/customer/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId }),
      });
      if (res.ok) {
        setData((prev) => ({
          ...prev,
          wishlistCount: Math.max(0, prev.wishlistCount - 1),
          wishlistPreview: prev.wishlistPreview.filter((i) => i.id !== productId),
        }));
        adjustWishlistCount(-1);
      }
    } finally {
      setBusyProductId(null);
    }
  }

  function handleAddWishlistToCart(item: SerializedDashboardData["wishlistPreview"][number]) {
    const price = Number(item.publicPriceInr ?? 0);
    if (!Number.isFinite(price) || price <= 0) return;
    addItem({
      productId: item.id,
      slug: item.slug,
      name: item.name,
      priceInr: price,
      imageUrl: item.imageUrl,
    });
    setReorderMessage({
      type: "success",
      text: `Added ${item.name} to your cart.`,
    });
  }

  async function handleMarkNotificationRead(notificationId?: string, markAll = false) {
    const res = await fetch("/api/customer/notifications", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(markAll ? { markAll: true } : { notificationId }),
    });
    if (!res.ok) return;
    if (markAll) {
      setData((prev) => ({
        ...prev,
        unreadNotifications: 0,
        recentNotifications: prev.recentNotifications.map((n) => ({ ...n, isRead: true })),
      }));
      setUnreadNotifications(0);
    } else if (notificationId) {
      setData((prev) => ({
        ...prev,
        unreadNotifications: Math.max(0, prev.unreadNotifications - 1),
        recentNotifications: prev.recentNotifications.map((n) =>
          n.id === notificationId ? { ...n, isRead: true } : n
        ),
      }));
      adjustUnreadNotifications(-1);
    }
  }

  const quickActions = [
    {
      label: "My Orders",
      href: "/customer/orders",
      icon: Package,
      tint: "bg-[#e8f5ec] text-brand-primary",
      badge: 0,
    },
    {
      label: "Wishlist",
      href: "/customer/wishlist",
      icon: Heart,
      tint: "bg-[#eef7f0] text-[#15803d]",
      badge: liveWishlistCount,
    },
    {
      label: "Addresses",
      href: "/customer/addresses",
      icon: MapPin,
      tint: "bg-[#e8f5ec] text-brand-primary",
      badge: 0,
    },
    {
      label: "Bulk Quote",
      href: "/customer/enquiries",
      icon: FileText,
      tint: "bg-[#e8f5ec] text-brand-primary",
      badge: data.pendingQuotationsCount,
    },
    {
      label: "Notifications",
      href: "/customer/notifications",
      icon: Bell,
      tint: "bg-[#e8f5ec] text-brand-primary",
      badge: liveUnreadCount,
      dot: liveUnreadCount > 0,
    },
    {
      label: "Payments",
      href: "/customer/payments",
      icon: CreditCard,
      tint: "bg-[#eff6ff] text-[#1d4ed8]",
      badge: 0,
    },
    {
      label: "Support",
      href: "/customer/support",
      icon: Headphones,
      tint: "bg-[#fef3c7]/70 text-[#92400e]",
      badge: 0,
    },
  ];

  const hasSecondaryStats =
    data.pendingPaymentsCount > 0 ||
    data.completedSpendInr > 0 ||
    data.activeReturnsCount > 0 ||
    data.refundsProcessingCount > 0 ||
    data.pendingQuotationsCount > 0;

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Compact Breadcrumb + Page Heading */}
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
          <span className="text-muted-foreground">Customer Portal</span>
          <span aria-hidden="true">›</span>
          <span className="font-semibold text-foreground">Overview</span>
        </nav>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-[26px]">
          Overview
        </h1>
        <p className="text-xs text-muted-foreground sm:text-sm">
          Manage your orders, purchases and PacknTry account.
        </p>
      </div>

      {/* Personalized Welcome Banner */}
      <section className="relative overflow-hidden rounded-2xl border border-[#cde6d5] bg-gradient-to-r from-[#eef8f1] via-[#f4fbf6] to-[#d9f0e0] px-4 py-4 shadow-sm sm:px-6 sm:py-5">
        <div className="flex flex-col items-start justify-between gap-4 sm:flex-row sm:items-center">
          <div className="max-w-lg space-y-2.5">
            <div>
              <h2 className="font-heading text-xl font-extrabold leading-tight text-foreground sm:text-2xl">
                Welcome back, <span className="text-brand-primary">{greetingName}</span>
              </h2>
              <p className="mt-1 text-xs leading-relaxed text-muted-foreground sm:text-sm">
                Track your orders, reorder packaging supplies, manage addresses and request bulk
                quotations.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2 pt-0.5">
              <Link href="/customer/products">
                <Button
                  size="sm"
                  className="rounded-full bg-brand-primary px-5 text-white hover:bg-brand-primary-hover"
                  leftIcon={<ShoppingBag className="h-4 w-4" aria-hidden="true" />}
                  rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
                >
                  Continue Shopping
                </Button>
              </Link>
              <Link href="/customer/enquiries">
                <Button
                  size="sm"
                  variant="outline"
                  className="rounded-full border-brand-primary/30 bg-white/80 text-brand-primary hover:bg-white"
                >
                  Request Bulk Quote
                </Button>
              </Link>
            </div>
          </div>

          <div className="hidden self-end sm:block">
            <PackagingBannerIllustration />
          </div>
        </div>
      </section>

      {/* Quick Access Navigation */}
      <section
        aria-label="Quick actions"
        className="rounded-2xl border border-border bg-surface p-2.5 shadow-sm sm:p-3"
      >
        <div className="flex gap-1.5 overflow-x-auto pb-0.5 sm:grid sm:grid-cols-7 sm:gap-2 sm:overflow-visible sm:pb-0">
          {quickActions.map((action) => {
            const Icon = action.icon;
            return (
              <Link
                key={action.href}
                href={action.href}
                className="group flex min-w-[74px] flex-1 flex-col items-center gap-1.5 rounded-xl px-1.5 py-2 text-center transition-colors hover:bg-muted-surface/70 sm:min-w-0"
              >
                <span
                  className={cn(
                    "relative inline-flex h-11 w-11 items-center justify-center rounded-xl transition-transform group-hover:scale-105",
                    action.tint
                  )}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {action.dot ? (
                    <span className="absolute right-2 top-2 h-2 w-2 rounded-full bg-rose-500 ring-2 ring-white" />
                  ) : action.badge > 0 ? (
                    <span className="absolute -right-1 -top-1 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-primary px-1 text-[10px] font-bold leading-none text-white tabular-nums">
                      {action.badge > 9 ? "9+" : action.badge}
                    </span>
                  ) : null}
                </span>
                <span className="w-full truncate text-[11px] font-medium text-foreground">
                  {action.label}
                </span>
              </Link>
            );
          })}
        </div>
      </section>

      {!data.configured && (
        <InlineAlert variant="warning" title="Database Connection Unavailable">
          Unable to load your live account metrics right now. Please try again shortly.
        </InlineAlert>
      )}

      {filterError && (
        <InlineAlert variant="warning" title="Could Not Refresh Summary">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span>{filterError}</span>
            <Button
              size="sm"
              variant="outline"
              onClick={() => void fetchOverview(period, customFrom, customTo)}
            >
              Retry
            </Button>
          </div>
        </InlineAlert>
      )}

      {reorderMessage && (
        <InlineAlert
          variant={reorderMessage.type === "error" ? "error" : reorderMessage.type}
          title={reorderMessage.type === "success" ? "Added to Cart" : "Reorder Notice"}
        >
          {reorderMessage.text}
        </InlineAlert>
      )}

      {/* Orders Requiring Attention (conditional — only when real actionable records exist) */}
      {data.ordersRequiringAttention.length > 0 && (
        <section className="rounded-2xl border border-amber-200 bg-amber-50/60 p-4 shadow-sm sm:p-5">
          <div className="mb-3 flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 text-amber-700" aria-hidden="true" />
            <h2 className="font-heading text-sm font-bold text-foreground sm:text-base">
              Orders Requiring Attention ({data.ordersRequiringAttention.length})
            </h2>
          </div>
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {data.ordersRequiringAttention.map((item) => (
              <div
                key={item.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-amber-200/80 bg-white p-3"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-bold text-foreground">
                      {item.referenceNumber}
                    </span>
                    <StatusBadge
                      status={item.type === "payment_failed" ? "failed" : "pending"}
                      label={item.title}
                    />
                  </div>
                  <p className="mt-1 truncate text-xs text-muted-foreground">{item.description}</p>
                  {item.amount && (
                    <p className="mt-0.5 text-xs font-semibold tabular-nums text-foreground">
                      {formatINR(item.amount)}
                    </p>
                  )}
                </div>
                <Link href={item.actionHref}>
                  <Button size="sm" variant="outline">
                    {item.actionLabel}
                  </Button>
                </Link>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* My Account Summary */}
      <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <div className="mb-3.5 flex flex-wrap items-center justify-between gap-2.5">
          <div className="flex items-center gap-2">
            <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-brand-light-green text-brand-primary">
              <Package className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="font-heading text-base font-bold text-foreground">
                My Account Summary
              </h2>
              <p className="hidden text-[11px] text-muted-foreground sm:block">
                Order metrics reflect{" "}
                <span className="font-medium text-foreground">{data.periodLabel}</span>. Wishlist
                shows current saved items.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <label className="relative inline-flex items-center">
              <Calendar
                className="pointer-events-none absolute left-2.5 h-3.5 w-3.5 text-muted-foreground"
                aria-hidden="true"
              />
              <select
                value={period}
                onChange={(e) => handlePeriodChange(e.target.value as DashboardPeriod)}
                aria-label="Filter account summary date range"
                className="h-8 rounded-lg border border-border bg-surface pl-8 pr-3 text-xs font-medium text-foreground focus:border-brand-primary focus:outline-none"
              >
                {PERIOD_OPTIONS.map((opt) => (
                  <option key={opt.value} value={opt.value}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {period === "custom" && (
          <div className="mb-3.5 flex flex-wrap items-end gap-2 rounded-xl border border-border bg-muted-surface/40 p-3">
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-muted-foreground">From</label>
              <input
                type="date"
                value={customFrom}
                onChange={(e) => setCustomFrom(e.target.value)}
                className="h-8 rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground"
              />
            </div>
            <div className="space-y-1">
              <label className="block text-[11px] font-medium text-muted-foreground">To</label>
              <input
                type="date"
                value={customTo}
                onChange={(e) => setCustomTo(e.target.value)}
                className="h-8 rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground"
              />
            </div>
            <Button
              size="sm"
              disabled={!customFrom || !customTo || loadingFilter}
              onClick={() => void fetchOverview("custom", customFrom, customTo)}
            >
              Apply
            </Button>
          </div>
        )}

        {/* Primary 4 KPI Tiles — 2x2 mobile, 4-col desktop */}
        <div
          className={cn(
            "grid grid-cols-2 gap-2.5 transition-opacity sm:gap-3 lg:grid-cols-4",
            loadingFilter && "opacity-60"
          )}
        >
          <Link
            href="/customer/orders"
            className="flex items-center gap-3 rounded-xl border border-[#d6eadc] bg-[#eef8f1] p-3 transition-colors hover:border-brand-primary/40 sm:p-4"
          >
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/80 text-brand-primary shadow-xs">
              <Package className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-muted-foreground sm:text-xs">
                Total Orders
              </p>
              <p className="font-heading text-xl font-extrabold tabular-nums text-foreground sm:text-2xl">
                {data.configured ? data.totalOrders : "—"}
              </p>
            </div>
          </Link>

          <Link
            href="/customer/orders"
            className="flex items-center gap-3 rounded-xl border border-[#d5e5fb] bg-[#eff5ff] p-3 transition-colors hover:border-blue-400/50 sm:p-4"
          >
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/80 text-[#2563eb] shadow-xs">
              <RefreshCw className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-muted-foreground sm:text-xs">
                Active Orders
              </p>
              <p className="font-heading text-xl font-extrabold tabular-nums text-foreground sm:text-2xl">
                {data.configured ? data.activeOrders : "—"}
              </p>
              {data.unpaidOrders > 0 && (
                <p className="truncate text-[10px] text-amber-700">
                  {data.unpaidOrders} awaiting payment
                </p>
              )}
            </div>
          </Link>

          <Link
            href="/customer/orders"
            className="flex items-center gap-3 rounded-xl border border-[#d6eadc] bg-[#eef9f2] p-3 transition-colors hover:border-brand-primary/40 sm:p-4"
          >
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/80 text-[#16a34a] shadow-xs">
              <Truck className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-muted-foreground sm:text-xs">
                Delivered Orders
              </p>
              <p className="font-heading text-xl font-extrabold tabular-nums text-foreground sm:text-2xl">
                {data.configured ? data.deliveredOrders : "—"}
              </p>
            </div>
          </Link>

          <Link
            href="/customer/wishlist"
            className="flex items-center gap-3 rounded-xl border border-[#f5d5db] bg-[#fff1f3] p-3 transition-colors hover:border-rose-300 sm:p-4"
          >
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white/80 text-rose-500 shadow-xs">
              <Heart className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-[11px] font-medium text-muted-foreground sm:text-xs">
                Wishlist Items
              </p>
              <p className="font-heading text-xl font-extrabold tabular-nums text-foreground sm:text-2xl">
                {data.configured ? liveWishlistCount : "—"}
              </p>
            </div>
          </Link>
        </div>

        {/* Conditional Secondary Stats Row */}
        {hasSecondaryStats && (
          <div className="mt-3 flex flex-wrap gap-2 border-t border-border pt-3">
            {data.completedSpendInr > 0 && (
              <Link
                href="/customer/payments"
                className="inline-flex items-center gap-1.5 rounded-full bg-muted-surface px-3 py-1 text-xs font-medium text-foreground hover:bg-brand-light-green"
              >
                <span>Total Paid:</span>
                <strong className="tabular-nums">{formatINR(data.completedSpendInr)}</strong>
              </Link>
            )}
            {data.pendingPaymentsCount > 0 && (
              <Link
                href="/customer/payments"
                className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-medium text-amber-800 hover:bg-amber-100"
              >
                <span>Pending Payments:</span>
                <strong className="tabular-nums">{data.pendingPaymentsCount}</strong>
              </Link>
            )}
            {data.activeReturnsCount > 0 && (
              <Link
                href="/customer/returns"
                className="inline-flex items-center gap-1.5 rounded-full bg-muted-surface px-3 py-1 text-xs font-medium text-foreground hover:bg-brand-light-green"
              >
                <RotateCcw className="h-3 w-3" aria-hidden="true" />
                <span>Active Returns:</span>
                <strong className="tabular-nums">{data.activeReturnsCount}</strong>
              </Link>
            )}
            {data.pendingQuotationsCount > 0 && (
              <Link
                href="/customer/enquiries"
                className="inline-flex items-center gap-1.5 rounded-full bg-muted-surface px-3 py-1 text-xs font-medium text-foreground hover:bg-brand-light-green"
              >
                <span>Pending Quotations:</span>
                <strong className="tabular-nums">{data.pendingQuotationsCount}</strong>
              </Link>
            )}
          </div>
        )}
      </section>

      {/* Main Content Grid: Orders + Tracking (Left 2 cols) & Address + Notifications (Right 1 col) */}
      <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-3">
        <div className="space-y-4 sm:space-y-5 lg:col-span-2">
          {/* Active Delivery Tracking (conditional) */}
          {data.activeOrderList.length > 0 && (
            <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
              <div className="mb-3.5 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Truck className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                  <h2 className="font-heading text-base font-bold text-foreground">
                    Active Delivery Tracking
                  </h2>
                </div>
                <Link
                  href="/customer/track"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-primary hover:underline"
                >
                  Track All <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
              <div className="space-y-3">
                {data.activeOrderList.slice(0, 2).map((ord) => {
                  const stageIdx = getFulfillmentStageIndex(ord.status);
                  const meta = getOrderStatusMeta(ord.status);
                  return (
                    <div
                      key={ord.id}
                      className="rounded-xl border border-border bg-background/60 p-3.5"
                    >
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="relative h-11 w-11 shrink-0 overflow-hidden rounded-lg border border-border bg-surface">
                            <ProductImage
                              src={ord.primaryProductImageUrl}
                              alt={ord.primaryProductName ?? ord.orderNumber}
                              sizes="44px"
                              iconClassName="h-5 w-5"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="truncate font-mono text-xs font-bold text-foreground">
                              {ord.orderNumber}
                            </p>
                            <p className="truncate text-xs text-muted-foreground">
                              {ord.primaryProductName ?? `${ord.itemCount} item(s)`}
                              {ord.factoryCount > 1 ? ` · ${ord.factoryCount} factories` : ""}
                            </p>
                          </div>
                        </div>
                        <StatusBadge status={meta.variant} label={meta.label} />
                      </div>

                      {/* Real Fulfillment Stage Timeline */}
                      <div className="mt-3.5 grid grid-cols-6 gap-1">
                        {FULFILLMENT_STAGES.map((stage, idx) => {
                          const done = stageIdx >= idx;
                          return (
                            <div key={stage.key} className="flex flex-col items-center gap-1">
                              <span
                                className={cn(
                                  "h-1.5 w-full rounded-full transition-colors",
                                  done ? "bg-brand-primary" : "bg-border"
                                )}
                              />
                              <span
                                className={cn(
                                  "hidden text-center text-[10px] leading-tight sm:block",
                                  done
                                    ? "font-semibold text-brand-primary"
                                    : "text-muted-foreground"
                                )}
                              >
                                {stage.label}
                              </span>
                            </div>
                          );
                        })}
                      </div>

                      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                        <span className="text-muted-foreground">
                          {ord.latestEventTitle
                            ? `${ord.latestEventTitle}${ord.latestEventAt ? ` · ${formatRelativeTime(ord.latestEventAt)}` : ""}`
                            : `Updated ${formatCustomerDate(ord.createdAt)}`}
                        </span>
                        <Link
                          href="/customer/track"
                          className="font-semibold text-brand-primary hover:underline"
                        >
                          Track Order →
                        </Link>
                      </div>
                    </div>
                  );
                })}
              </div>
            </section>
          )}

          {/* Recent Orders Section — E-commerce cards matching reference image */}
          <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
            <div className="mb-3.5 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-brand-light-green text-brand-primary">
                  <Package className="h-4 w-4" aria-hidden="true" />
                </span>
                <h2 className="font-heading text-base font-bold text-foreground">Recent Orders</h2>
              </div>
              {data.recentOrders.length > 0 && (
                <Link
                  href="/customer/orders"
                  className="inline-flex items-center gap-1 text-xs font-semibold text-brand-primary hover:underline"
                >
                  View All Orders <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              )}
            </div>

            {data.recentOrders.length === 0 ? (
              <EmptyState
                title="No orders placed yet"
                description="Explore our published eco-friendly paper cups, plates, bowls, and packaging products to place your first order."
                action={
                  <Link href="/customer/products">
                    <Button
                      size="sm"
                      leftIcon={<ShoppingBag className="h-4 w-4" aria-hidden="true" />}
                    >
                      Start Shopping
                    </Button>
                  </Link>
                }
              />
            ) : (
              <div className="space-y-2.5">
                {data.recentOrders.map((ord) => (
                  <CustomerOrderCard key={ord.id} order={ord} href="/customer/orders" />
                ))}
              </div>
            )}
          </section>
        </div>

        {/* Right Column: Saved Address, Notifications, Payments Summary */}
        <div className="space-y-4 sm:space-y-5">
          {/* Saved Address Preview */}
          <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <MapPin className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                <h2 className="font-heading text-sm font-bold text-foreground sm:text-base">
                  Default Address
                </h2>
              </div>
              <Link
                href="/customer/addresses"
                className="text-xs font-semibold text-brand-primary hover:underline"
              >
                Manage
              </Link>
            </div>
            {data.defaultAddress ? (
              <div className="space-y-1 text-xs text-muted-foreground">
                <div className="flex items-center gap-2">
                  <span className="font-semibold text-foreground">
                    {data.defaultAddress.recipientName}
                  </span>
                  <span className="rounded-full bg-brand-light-green px-2 py-0.5 text-[10px] font-semibold text-brand-primary">
                    {data.defaultAddress.label}
                  </span>
                </div>
                <p>
                  {data.defaultAddress.city}, {data.defaultAddress.state} —{" "}
                  <span className="font-mono">{data.defaultAddress.pincode}</span>
                </p>
                <p className="font-mono">{maskPhoneNumber(data.defaultAddress.phone)}</p>
              </div>
            ) : (
              <div className="space-y-2">
                <p className="text-xs text-muted-foreground">
                  No saved delivery address yet. Add one for faster checkout.
                </p>
                <Link href="/customer/addresses">
                  <Button size="sm" variant="outline">
                    Add Address
                  </Button>
                </Link>
              </div>
            )}
          </section>

          {/* Notifications Preview */}
          <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
            <div className="mb-3 flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Bell className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                <h2 className="font-heading text-sm font-bold text-foreground sm:text-base">
                  Notifications
                </h2>
                {liveUnreadCount > 0 && (
                  <span className="rounded-full bg-rose-500 px-1.5 py-0.5 text-[10px] font-bold leading-none text-white tabular-nums">
                    {liveUnreadCount}
                  </span>
                )}
              </div>
              {liveUnreadCount > 0 && (
                <button
                  type="button"
                  onClick={() => void handleMarkNotificationRead(undefined, true)}
                  className="text-xs font-semibold text-brand-primary hover:underline"
                >
                  Mark all read
                </button>
              )}
            </div>

            {data.recentNotifications.length === 0 ? (
              <p className="text-xs text-muted-foreground">
                You&apos;re all caught up. Order and quote updates will appear here.
              </p>
            ) : (
              <ul className="divide-y divide-border">
                {data.recentNotifications.slice(0, 4).map((n) => (
                  <li key={n.id} className="flex items-start gap-2.5 py-2.5 first:pt-0 last:pb-0">
                    <span
                      className={cn(
                        "mt-1.5 h-2 w-2 shrink-0 rounded-full",
                        n.isRead ? "bg-border" : "bg-brand-primary"
                      )}
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-xs font-semibold text-foreground">{n.title}</p>
                      <p className="line-clamp-2 text-[11px] text-muted-foreground">{n.message}</p>
                      <div className="mt-1 flex items-center gap-2 text-[10px] text-muted-foreground">
                        <span>{formatRelativeTime(n.createdAt)}</span>
                        {!n.isRead && (
                          <button
                            type="button"
                            onClick={() => void handleMarkNotificationRead(n.id)}
                            className="inline-flex items-center gap-0.5 font-semibold text-brand-primary hover:underline"
                          >
                            <Check className="h-3 w-3" aria-hidden="true" />
                            Read
                          </button>
                        )}
                      </div>
                    </div>
                  </li>
                ))}
              </ul>
            )}

            <Link
              href="/customer/notifications"
              className="mt-3 inline-flex items-center gap-1 text-xs font-semibold text-brand-primary hover:underline"
            >
              View All Notifications <ArrowRight className="h-3 w-3" aria-hidden="true" />
            </Link>
          </section>

          {/* Compact Payments Summary */}
          {(data.completedSpendInr > 0 || data.recentPayments.length > 0) && (
            <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CreditCard className="h-4 w-4 text-brand-primary" aria-hidden="true" />
                  <h2 className="font-heading text-sm font-bold text-foreground sm:text-base">
                    Payments &amp; Refunds
                  </h2>
                </div>
                <Link
                  href="/customer/payments"
                  className="text-xs font-semibold text-brand-primary hover:underline"
                >
                  View All
                </Link>
              </div>
              <div className="grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-lg bg-brand-light-green/60 p-2.5">
                  <p className="text-[11px] text-muted-foreground">Total Paid</p>
                  <p className="font-bold tabular-nums text-foreground">
                    {formatINR(data.completedSpendInr)}
                  </p>
                </div>
                <div className="rounded-lg bg-muted-surface/70 p-2.5">
                  <p className="text-[11px] text-muted-foreground">Refunds Received</p>
                  <p className="font-bold tabular-nums text-foreground">
                    {formatINR(data.refundsReceivedInr)}
                  </p>
                </div>
              </div>
              {data.recentPayments.length > 0 && (
                <ul className="mt-3 space-y-1.5">
                  {data.recentPayments.slice(0, 3).map((p) => {
                    const pm = getPaymentStatusMeta(p.status);
                    return (
                      <li key={p.id} className="flex items-center justify-between text-xs">
                        <span className="truncate font-mono text-muted-foreground">
                          {p.paymentNumber}
                        </span>
                        <span className="flex items-center gap-2 shrink-0">
                          <strong className="tabular-nums">{formatINR(p.amount)}</strong>
                          <StatusBadge status={pm.variant} label={pm.label} />
                        </span>
                      </li>
                    );
                  })}
                </ul>
              )}
            </section>
          )}
        </div>
      </div>

      {/* Buy Again (conditional — only when eligible previous purchases exist) */}
      {data.buyAgainProducts.length > 0 && (
        <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <h2 className="font-heading text-base font-bold text-foreground">Buy Again</h2>
            <Link
              href="/customer/products"
              className="text-xs font-semibold text-brand-primary hover:underline"
            >
              Browse Catalogue →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {data.buyAgainProducts.map((p) => (
              <div
                key={p.id}
                className="flex flex-col overflow-hidden rounded-xl border border-border bg-surface"
              >
                <div className="relative h-28 bg-muted-surface">
                  <ProductImage
                    src={p.imageUrl}
                    alt={p.name}
                    sizes="(max-width: 640px) 50vw, 240px"
                    iconClassName="h-7 w-7"
                  />
                </div>
                <div className="flex flex-1 flex-col justify-between gap-2 p-3">
                  <div>
                    <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-brand-primary">
                      {p.categoryName}
                    </p>
                    <p className="line-clamp-1 text-xs font-semibold text-foreground sm:text-sm">
                      {p.name}
                    </p>
                    <p className="mt-0.5 text-sm font-bold tabular-nums text-foreground">
                      {Number(p.currentPriceInr ?? 0) > 0
                        ? formatINR(p.currentPriceInr)
                        : "Request Quote"}
                    </p>
                    {p.priceChanged && (
                      <p className="text-[10px] text-amber-700">
                        Price updated from {formatINR(p.lastOrderPriceInr)}
                      </p>
                    )}
                  </div>
                  <Button
                    size="sm"
                    fullWidth
                    disabled={busyProductId === p.id}
                    onClick={() => void handleBuyAgain(p)}
                    leftIcon={<ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />}
                  >
                    Buy Again
                  </Button>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Wishlist Preview (conditional when items exist) */}
      {data.wishlistPreview.length > 0 && (
        <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
          <div className="mb-3.5 flex items-center justify-between gap-2">
            <h2 className="font-heading text-base font-bold text-foreground">
              Wishlist Preview ({liveWishlistCount})
            </h2>
            <Link
              href="/customer/wishlist"
              className="text-xs font-semibold text-brand-primary hover:underline"
            >
              View All Wishlist →
            </Link>
          </div>
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
            {data.wishlistPreview.map((item) => {
              const price = Number(item.publicPriceInr ?? 0);
              const hasPrice = Number.isFinite(price) && price > 0;
              return (
                <div
                  key={item.wishlistId}
                  className="flex flex-col overflow-hidden rounded-xl border border-border bg-surface"
                >
                  <div className="relative h-28 bg-muted-surface">
                    <ProductImage
                      src={item.imageUrl}
                      alt={item.name}
                      sizes="(max-width: 640px) 50vw, 240px"
                      iconClassName="h-7 w-7"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between gap-2 p-3">
                    <div>
                      <p className="line-clamp-1 text-xs font-semibold text-foreground sm:text-sm">
                        {item.name}
                      </p>
                      <p className="mt-0.5 text-sm font-bold tabular-nums text-foreground">
                        {hasPrice ? formatINR(item.publicPriceInr) : "Request Quote"}
                      </p>
                    </div>
                    <div className="flex gap-1.5">
                      {hasPrice ? (
                        <Button
                          size="sm"
                          className="flex-1 text-xs"
                          onClick={() => handleAddWishlistToCart(item)}
                        >
                          Add to Cart
                        </Button>
                      ) : (
                        <Link href="/customer/enquiries" className="flex-1">
                          <Button size="sm" variant="outline" fullWidth className="text-xs">
                            Quote
                          </Button>
                        </Link>
                      )}
                      <Button
                        size="sm"
                        variant="outline"
                        disabled={busyProductId === item.id}
                        onClick={() => void handleRemoveWishlist(item.id)}
                        aria-label={`Remove ${item.name} from wishlist`}
                      >
                        <Trash2 className="h-3.5 w-3.5 text-danger" aria-hidden="true" />
                      </Button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Bulk Quotations + Customer Support */}
      <div className="grid grid-cols-1 gap-4 sm:gap-5 lg:grid-cols-3">
        <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5 lg:col-span-2">
          <div className="mb-3 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <FileText className="h-4 w-4 text-brand-primary" aria-hidden="true" />
              <h2 className="font-heading text-base font-bold text-foreground">Bulk Quotations</h2>
            </div>
            <Link
              href="/customer/enquiries"
              className="text-xs font-semibold text-brand-primary hover:underline"
            >
              Request Bulk Quote →
            </Link>
          </div>
          {data.recentEnquiries.length === 0 ? (
            <p className="text-xs text-muted-foreground">
              Need custom printing or wholesale cartons? Submit a bulk quotation request for
              factory-direct pricing.
            </p>
          ) : (
            <ul className="divide-y divide-border">
              {data.recentEnquiries.slice(0, 4).map((enq) => {
                const qMeta = getQuotationStatusMeta(enq.status);
                return (
                  <li
                    key={enq.id}
                    className="flex items-center justify-between gap-3 py-2.5 first:pt-0 last:pb-0 text-xs"
                  >
                    <div className="min-w-0">
                      <p className="truncate font-mono font-semibold text-foreground">
                        {enq.referenceNumber}
                      </p>
                      <p className="truncate text-muted-foreground">
                        {enq.subject || "Bulk Packaging Enquiry"} ·{" "}
                        {formatCustomerDate(enq.createdAt)}
                      </p>
                    </div>
                    <StatusBadge status={qMeta.variant} label={qMeta.label} />
                  </li>
                );
              })}
            </ul>
          )}
        </section>

        <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
          <div className="mb-3 flex items-center gap-2">
            <Headphones className="h-4 w-4 text-brand-primary" aria-hidden="true" />
            <h2 className="font-heading text-base font-bold text-foreground">Help &amp; Support</h2>
          </div>
          <div className="space-y-1.5 text-xs">
            <Link
              href="/customer/support"
              className="flex items-center justify-between rounded-lg border border-border px-3 py-2 font-medium text-foreground hover:bg-muted-surface"
            >
              <span>My Support Tickets</span>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            </Link>
            <Link
              href="/customer/returns"
              className="flex items-center justify-between rounded-lg border border-border px-3 py-2 font-medium text-foreground hover:bg-muted-surface"
            >
              <span>Returns &amp; Refunds</span>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            </Link>
            <Link
              href="/faq"
              className="flex items-center justify-between rounded-lg border border-border px-3 py-2 font-medium text-foreground hover:bg-muted-surface"
            >
              <span>Help Center &amp; FAQ</span>
              <ArrowRight className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            </Link>
          </div>
        </section>
      </div>

      {/* Published Packaging Products (accurately labeled — never fake personalization) */}
      <section className="rounded-2xl border border-border bg-surface p-4 shadow-sm sm:p-5">
        <div className="mb-3.5 flex items-center justify-between gap-2">
          <div>
            <h2 className="font-heading text-base font-bold text-foreground">
              Latest Packaging Products ({data.publishedProductsCount})
            </h2>
            <p className="text-[11px] text-muted-foreground">
              Published products available from verified PacknTry factories.
            </p>
          </div>
          <Link
            href="/customer/products"
            className="text-xs font-semibold text-brand-primary hover:underline"
          >
            Browse All →
          </Link>
        </div>

        {data.recommendedProducts.length === 0 ? (
          <EmptyState
            title="No published products available yet"
            description="As soon as verified products are published to the PacknTry marketplace, they will appear here."
          />
        ) : (
          <div className="grid grid-cols-2 gap-3 lg:grid-cols-3">
            {data.recommendedProducts.map((p) => {
              const price = Number(p.publicPriceInr ?? 0);
              const hasPrice = Number.isFinite(price) && price > 0;
              return (
                <Link
                  key={p.id}
                  href={`/customer/products?q=${encodeURIComponent(p.name)}`}
                  className="group flex flex-col overflow-hidden rounded-xl border border-border bg-surface transition-colors hover:border-brand-primary/40"
                >
                  <div className="relative h-28 bg-muted-surface sm:h-32">
                    <ProductImage
                      src={p.imageUrl}
                      alt={p.name}
                      sizes="(max-width: 640px) 50vw, 320px"
                      iconClassName="h-8 w-8"
                    />
                  </div>
                  <div className="flex flex-1 flex-col justify-between gap-1.5 p-3">
                    <div>
                      <p className="truncate text-[10px] font-semibold uppercase tracking-wider text-brand-primary">
                        {p.categoryName}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-xs font-semibold text-foreground sm:text-sm">
                        {p.name}
                      </p>
                    </div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold tabular-nums text-foreground sm:text-sm">
                        {hasPrice ? formatINR(p.publicPriceInr) : "Request Quote"}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-brand-primary group-hover:underline">
                        <CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" />
                        View
                      </span>
                    </div>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </section>

      {promoSlot}
    </div>
  );
}
