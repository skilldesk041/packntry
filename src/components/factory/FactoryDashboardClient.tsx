"use client";

import {
  AlertTriangle,
  ArrowRight,
  BarChart3,
  Box,
  Calendar,
  CheckCircle2,
  ChevronDown,
  Cog,
  Download,
  Factory,
  FileText,
  IndianRupee,
  Package,
  Plus,
  ShoppingCart,
  Truck,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { formatINR } from "@/lib/utils";
import type {
  DashboardRange,
  FactoryDashboardData,
} from "@/modules/manufacturing/factory-dashboard-service";

interface FactoryDashboardClientProps {
  initialData: FactoryDashboardData;
  userName: string;
}

const CREATE_NEW_ACTIONS = [
  { label: "Add Product", href: "/factory/products/new" },
  { label: "Create Manufacturing Order", href: "/factory/manufacturing/orders" },
  { label: "Create Purchase Order", href: "/factory/purchase/orders/new" },
  { label: "Receive Raw Material", href: "/factory/purchase/receipts" },
  { label: "Add Customer", href: "/factory/customers/new" },
  { label: "Open Dispatch", href: "/factory/warehouse/dispatch" },
  { label: "Accounts & Invoices", href: "/factory/accounts" },
];

function statusPillClasses(status: string): string {
  const s = status.toLowerCase();
  if (s === "delivered" || s === "confirmed" || s === "completed") {
    return "bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200";
  }
  if (s === "in_production" || s === "manufacturing" || s === "processing") {
    return "bg-violet-50 text-violet-700 ring-1 ring-violet-200";
  }
  if (s === "packed" || s === "ready_for_dispatch") {
    return "bg-amber-50 text-amber-700 ring-1 ring-amber-200";
  }
  if (s === "cancelled" || s === "failed") {
    return "bg-rose-50 text-rose-700 ring-1 ring-rose-200";
  }
  return "bg-sky-50 text-sky-700 ring-1 ring-sky-200";
}

export function FactoryDashboardClient({ initialData, userName }: FactoryDashboardClientProps) {
  const [data, setData] = useState<FactoryDashboardData>(initialData);
  const [range, setRange] = useState<DashboardRange>(initialData.range);
  const [loadingRange, setLoadingRange] = useState(false);
  const [createOpen, setCreateOpen] = useState(false);

  async function handleRangeChange(nextRange: DashboardRange) {
    setRange(nextRange);
    setLoadingRange(true);
    try {
      const res = await fetch(`/api/factory/dashboard?range=${nextRange}`);
      const json = (await res.json().catch(() => ({}))) as { data?: FactoryDashboardData };
      if (res.ok && json.data) {
        setData(json.data);
      }
    } finally {
      setLoadingRange(false);
    }
  }

  const todayStr = new Date().toLocaleDateString("en-IN", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    year: "numeric",
  });

  const kpiCards = [
    {
      label: "Total Orders",
      value: String(data.kpis.totalOrders),
      sub: "Marketplace & Fulfillment",
      href: "/factory/orders",
      icon: ShoppingCart,
      iconBg: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "In Production",
      value: String(data.kpis.inProduction),
      sub: "Active Manufacturing Orders",
      href: "/factory/manufacturing/orders",
      icon: Factory,
      iconBg: "bg-violet-50 text-violet-700",
    },
    {
      label: "To Dispatch",
      value: String(data.kpis.readyToDispatch),
      sub: "Ready for Dispatch",
      href: "/factory/warehouse/dispatch",
      icon: Truck,
      iconBg: "bg-sky-50 text-sky-700",
    },
    {
      label: "Delivered",
      value: String(data.kpis.delivered),
      sub: "Completed Shipments",
      href: "/factory/logistics/shipments",
      icon: CheckCircle2,
      iconBg: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Total Sales",
      value: formatINR(data.kpis.totalSalesInr.toFixed(2)),
      sub: `${data.kpis.totalProducts} Active Products`,
      href: "/factory/accounts",
      icon: IndianRupee,
      iconBg: "bg-amber-50 text-amber-700",
    },
  ];

  const quickActions = [
    {
      label: "Add Product",
      href: "/factory/products/new",
      icon: Package,
      tint: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Create MO",
      href: "/factory/manufacturing/orders",
      icon: Cog,
      tint: "bg-violet-50 text-violet-700",
    },
    {
      label: "Receive Material",
      href: "/factory/purchase/receipts",
      icon: Download,
      tint: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Dispatch Order",
      href: "/factory/warehouse/dispatch",
      icon: Truck,
      tint: "bg-indigo-50 text-indigo-700",
    },
    {
      label: "Manage Stock",
      href: "/factory/inventory/items",
      icon: Box,
      tint: "bg-amber-50 text-amber-700",
    },
    {
      label: "Purchase Orders",
      href: "/factory/purchase/orders",
      icon: FileText,
      tint: "bg-emerald-50 text-emerald-700",
    },
    {
      label: "Add Customer",
      href: "/factory/customers/new",
      icon: UserPlus,
      tint: "bg-sky-50 text-sky-700",
    },
    {
      label: "View Accounts",
      href: "/factory/accounts",
      icon: BarChart3,
      tint: "bg-emerald-50 text-emerald-700",
    },
  ];

  const pipelineSteps = [
    {
      label: "Order Received",
      count: data.pipeline.received,
      href: "/factory/orders",
      icon: ShoppingCart,
    },
    {
      label: "In Production",
      count: data.pipeline.inProduction,
      href: "/factory/manufacturing/orders",
      icon: Cog,
    },
    {
      label: "Packed",
      count: data.pipeline.packed,
      href: "/factory/warehouse/packing",
      icon: Package,
    },
    {
      label: "Dispatched",
      count: data.pipeline.dispatched,
      href: "/factory/warehouse/dispatch",
      icon: Truck,
    },
    {
      label: "Delivered",
      count: data.pipeline.delivered,
      href: "/factory/logistics/shipments",
      icon: CheckCircle2,
    },
  ];

  const maxSales = Math.max(1, ...data.trend.map((t) => t.salesInr));
  const maxOrders = Math.max(1, ...data.trend.map((t) => t.orders));

  return (
    <div className="space-y-5">
      {/* Welcome Banner */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-white p-4 shadow-sm sm:p-5">
        <div className="flex items-center gap-3.5 min-w-0">
          <div className="hidden h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-[#082B1B] text-emerald-200 sm:flex">
            <Factory className="h-6 w-6" aria-hidden="true" />
          </div>
          <div className="min-w-0">
            <h1 className="truncate text-lg font-bold tracking-tight text-foreground sm:text-xl">
              Welcome back, {userName}
            </h1>
            <p className="truncate text-xs text-muted-foreground sm:text-sm">
              {data.factoryProfile.factoryName} · {data.factoryProfile.businessCategory}
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <div className="inline-flex items-center gap-2 rounded-lg border border-border bg-[#F8FAF8] px-3 py-2 text-xs font-medium text-foreground">
            <Calendar className="h-3.5 w-3.5 text-muted-foreground" aria-hidden="true" />
            <span>{todayStr}</span>
          </div>

          <div className="relative">
            <button
              type="button"
              onClick={() => setCreateOpen((v) => !v)}
              onBlur={() => setTimeout(() => setCreateOpen(false), 180)}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0E5A36] px-4 py-2 text-xs font-semibold text-white shadow-sm transition-colors hover:bg-[#0B472B]"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>Create New</span>
              <ChevronDown className="h-3.5 w-3.5 opacity-80" aria-hidden="true" />
            </button>

            {createOpen && (
              <div className="absolute right-0 top-10 z-40 w-56 overflow-hidden rounded-lg border border-border bg-white py-1 shadow-lg">
                {CREATE_NEW_ACTIONS.map((act) => (
                  <Link
                    key={act.href}
                    href={act.href}
                    className="block px-3.5 py-2 text-xs font-medium text-foreground hover:bg-muted-surface"
                  >
                    {act.label}
                  </Link>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 5 Primary KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
        {kpiCards.map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="group rounded-xl border border-border bg-white p-4 shadow-sm transition-colors hover:border-brand-primary/40"
            >
              <div className="flex items-start gap-3">
                <span
                  className={`inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg ${card.iconBg}`}
                >
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                <div className="min-w-0 flex-1">
                  <p className="text-xs font-medium text-muted-foreground">{card.label}</p>
                  <p className="mt-1 truncate text-xl font-bold tabular-nums text-foreground">
                    {card.value}
                  </p>
                  <p className="mt-1 truncate text-[11px] text-muted-foreground">{card.sub}</p>
                </div>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Sales & Orders Overview Chart + Quick Actions */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        <div className="rounded-xl border border-border bg-white p-5 shadow-sm lg:col-span-8">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-sm font-bold text-foreground">Sales &amp; Orders Overview</h2>
            <div className="flex items-center gap-4">
              <div className="hidden items-center gap-3 text-[11px] text-muted-foreground sm:flex">
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#1F9D55]" /> Sales (₹)
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <span className="h-2.5 w-2.5 rounded-full bg-[#0B3B24]" /> Orders
                </span>
              </div>
              <select
                aria-label="Select date range"
                value={range}
                disabled={loadingRange}
                onChange={(e) => handleRangeChange(e.target.value as DashboardRange)}
                className="h-8 rounded-lg border border-border bg-[#F8FAF8] px-2.5 text-xs font-medium text-foreground"
              >
                <option value="7">Last 7 Days</option>
                <option value="30">Last 30 Days</option>
                <option value="90">Last 90 Days</option>
              </select>
            </div>
          </div>

          <div className="mt-4">
            {data.trend.length === 0 ? (
              <div className="flex h-52 flex-col items-center justify-center rounded-lg border border-dashed border-border bg-[#F8FAF8] px-4 text-center">
                <BarChart3 className="h-8 w-8 text-muted-foreground/50" aria-hidden="true" />
                <p className="mt-2 text-sm font-semibold text-foreground">
                  No Sales Data in Selected Range
                </p>
                <p className="mt-1 max-w-sm text-xs text-muted-foreground">
                  Issued invoices and marketplace sales will automatically populate this chart.
                </p>
              </div>
            ) : (
              <div className="h-52 w-full">
                <svg viewBox="0 0 600 180" className="h-full w-full" preserveAspectRatio="none">
                  {[0, 45, 90, 135, 165].map((y) => (
                    <line
                      key={y}
                      x1="0"
                      x2="600"
                      y1={y}
                      y2={y}
                      stroke="#E5E7EB"
                      strokeDasharray="3 3"
                    />
                  ))}
                  {data.trend.map((pt, i) => {
                    const step = 580 / Math.max(1, data.trend.length);
                    const barW = Math.min(20, step * 0.55);
                    const x = 10 + i * step + (step - barW) / 2;
                    const barH = Math.max(4, (pt.salesInr / maxSales) * 140);
                    return (
                      <rect
                        key={pt.date}
                        x={x}
                        y={165 - barH}
                        width={barW}
                        height={barH}
                        rx="3"
                        fill="#34A853"
                        fillOpacity="0.82"
                      >
                        <title>{`${pt.date}: ${formatINR(pt.salesInr.toFixed(2))} (${pt.orders} orders)`}</title>
                      </rect>
                    );
                  })}
                  <polyline
                    fill="none"
                    stroke="#0B3B24"
                    strokeWidth="2.2"
                    points={data.trend
                      .map((pt, i) => {
                        const step = 580 / Math.max(1, data.trend.length);
                        const cx = 10 + i * step + step / 2;
                        const cy = 165 - (pt.orders / maxOrders) * 135;
                        return `${cx},${cy}`;
                      })
                      .join(" ")}
                  />
                </svg>
              </div>
            )}
          </div>
        </div>

        {/* Quick Actions */}
        <div className="rounded-xl border border-border bg-white p-5 shadow-sm lg:col-span-4">
          <div className="flex items-center gap-2">
            <Cog className="h-4 w-4 text-brand-primary" aria-hidden="true" />
            <h2 className="text-sm font-bold text-foreground">Quick Actions</h2>
          </div>
          <div className="mt-4 grid grid-cols-2 gap-2.5">
            {quickActions.map((qa) => {
              const Icon = qa.icon;
              return (
                <Link
                  key={qa.href}
                  href={qa.href}
                  className="flex flex-col items-center justify-center gap-1.5 rounded-lg border border-border/80 bg-[#FAFBF9] px-2 py-3 text-center transition-colors hover:border-brand-primary/40 hover:bg-emerald-50/40"
                >
                  <span
                    className={`inline-flex h-8 w-8 items-center justify-center rounded-md ${qa.tint}`}
                  >
                    <Icon className="h-4 w-4" aria-hidden="true" />
                  </span>
                  <span className="text-[11px] font-semibold text-foreground">{qa.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* 3-Column Operational Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Recent Orders */}
        <div className="rounded-xl border border-border bg-white p-5 shadow-sm lg:col-span-5">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-foreground">Recent Orders</h2>
            <Link
              href="/factory/orders"
              className="text-xs font-semibold text-brand-primary hover:underline"
            >
              View All →
            </Link>
          </div>
          {data.recentOrders.length === 0 ? (
            <div className="mt-4 rounded-lg border border-dashed border-border py-10 text-center">
              <p className="text-xs font-semibold text-foreground">No orders yet</p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Customer marketplace &amp; fulfillment orders will appear here.
              </p>
            </div>
          ) : (
            <div className="mt-3 overflow-x-auto">
              <table className="w-full border-collapse text-left text-xs">
                <thead className="border-b border-border text-[10px] uppercase tracking-wider text-muted-foreground">
                  <tr>
                    <th className="py-2 pr-2">Order ID</th>
                    <th className="py-2 pr-2">Amount</th>
                    <th className="py-2 pr-2">Items</th>
                    <th className="py-2">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {data.recentOrders.map((ord) => (
                    <tr key={ord.id} className="hover:bg-[#F8FAF8]">
                      <td className="py-2.5 pr-2 font-mono font-semibold text-foreground">
                        {ord.orderNumber}
                      </td>
                      <td className="py-2.5 pr-2 tabular-nums text-foreground">
                        {ord.amountInr > 0 ? formatINR(ord.amountInr.toFixed(0)) : "—"}
                      </td>
                      <td className="py-2.5 pr-2 tabular-nums text-muted-foreground">
                        {ord.itemsCount}
                      </td>
                      <td className="py-2.5">
                        <span
                          className={`inline-flex rounded-full px-2 py-0.5 text-[10px] font-semibold capitalize ${statusPillClasses(ord.status)}`}
                        >
                          {ord.status.replaceAll("_", " ")}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        {/* Production Status */}
        <div className="rounded-xl border border-border bg-white p-5 shadow-sm lg:col-span-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-foreground">Production Status</h2>
            <Link
              href="/factory/manufacturing/orders"
              className="text-xs font-semibold text-brand-primary hover:underline"
            >
              View Planning →
            </Link>
          </div>
          {data.productionItems.length === 0 ? (
            <div className="mt-4 rounded-lg border border-dashed border-border py-10 text-center">
              <p className="text-xs font-semibold text-foreground">
                No active manufacturing orders
              </p>
              <p className="mt-1 text-[11px] text-muted-foreground">
                Create an MO to track real-time output progress.
              </p>
            </div>
          ) : (
            <ul className="mt-4 space-y-3.5">
              {data.productionItems.map((mo) => (
                <li key={mo.id}>
                  <Link href={`/factory/manufacturing/orders/${mo.id}`} className="block group">
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="truncate font-semibold text-foreground group-hover:text-brand-primary">
                        {mo.productName}
                      </span>
                      <span className="shrink-0 font-mono text-[11px] text-muted-foreground">
                        {mo.completedQty} / {mo.plannedQty}
                      </span>
                    </div>
                    <div className="mt-1.5 flex items-center gap-2">
                      <div className="h-2 flex-1 overflow-hidden rounded-full bg-emerald-100">
                        <div
                          className="h-full rounded-full bg-[#0E6A3E] transition-all"
                          style={{ width: `${mo.progressPercent}%` }}
                        />
                      </div>
                      <span className="w-8 text-right text-[11px] font-semibold tabular-nums text-foreground">
                        {mo.progressPercent}%
                      </span>
                    </div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>

        {/* Inventory Alert */}
        <div className="rounded-xl border border-border bg-white p-5 shadow-sm lg:col-span-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-foreground">Inventory Alert</h2>
            <Link
              href="/factory/inventory/items"
              className="text-xs font-semibold text-brand-primary hover:underline"
            >
              View Stock →
            </Link>
          </div>
          {data.inventoryAlerts.length === 0 ? (
            <div className="mt-4 rounded-lg border border-dashed border-border py-10 text-center">
              <CheckCircle2 className="mx-auto h-6 w-6 text-emerald-500" aria-hidden="true" />
              <p className="mt-1.5 text-xs font-semibold text-foreground">Stock levels healthy</p>
              <p className="mt-0.5 text-[11px] text-muted-foreground">
                No items below reorder threshold.
              </p>
            </div>
          ) : (
            <ul className="mt-3 divide-y divide-border">
              {data.inventoryAlerts.map((item) => (
                <li
                  key={item.id}
                  className="flex items-center justify-between gap-2 py-2.5 text-xs"
                >
                  <div className="flex min-w-0 items-center gap-2">
                    <AlertTriangle
                      className={`h-3.5 w-3.5 shrink-0 ${
                        item.severity === "critical" ? "text-rose-600" : "text-amber-500"
                      }`}
                      aria-hidden="true"
                    />
                    <span className="truncate font-medium text-foreground">{item.itemName}</span>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="font-mono text-[11px] text-muted-foreground">
                      {item.availableQty}
                    </span>
                    <span
                      className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                        item.severity === "critical"
                          ? "bg-rose-50 text-rose-700"
                          : "bg-amber-50 text-amber-700"
                      }`}
                    >
                      {item.severity === "critical" ? "Critical" : "Low"}
                    </span>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Bottom 2-Column Row */}
      <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
        {/* Today's Summary */}
        <div className="rounded-xl border border-border bg-white p-5 shadow-sm lg:col-span-5">
          <h2 className="text-sm font-bold text-foreground">Today&apos;s Summary</h2>
          <div className="mt-4 grid grid-cols-2 gap-4 sm:grid-cols-4">
            <div>
              <p className="text-xl font-bold tabular-nums text-foreground">
                {data.todaySummary.newOrders}
              </p>
              <p className="text-[11px] text-muted-foreground">New Orders</p>
            </div>
            <div>
              <p className="text-xl font-bold tabular-nums text-foreground">
                {data.todaySummary.manufacturing}
              </p>
              <p className="text-[11px] text-muted-foreground">Manufacturing</p>
            </div>
            <div>
              <p className="text-xl font-bold tabular-nums text-foreground">
                {data.todaySummary.dispatched}
              </p>
              <p className="text-[11px] text-muted-foreground">Dispatched</p>
            </div>
            <div>
              <p className="truncate text-xl font-bold tabular-nums text-[#0E5A36]">
                {formatINR(data.todaySummary.todaySalesInr.toFixed(0))}
              </p>
              <p className="text-[11px] text-muted-foreground">Today&apos;s Sales</p>
            </div>
          </div>
        </div>

        {/* Order Fulfillment Flow */}
        <div className="rounded-xl border border-border bg-white p-5 shadow-sm lg:col-span-7">
          <h2 className="text-sm font-bold text-foreground">Order Fulfillment Flow</h2>
          <div className="mt-4 flex flex-wrap items-center justify-between gap-3">
            {pipelineSteps.map((step, idx) => {
              const Icon = step.icon;
              return (
                <div key={step.label} className="flex items-center gap-2 sm:gap-3">
                  <Link
                    href={step.href}
                    className="flex flex-col items-center gap-1.5 text-center group"
                  >
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-[#0E5A36] ring-1 ring-emerald-200 transition-colors group-hover:bg-[#0E5A36] group-hover:text-white">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="text-[10px] font-medium text-muted-foreground">
                      {step.label}
                    </span>
                    <span className="inline-flex min-w-[34px] items-center justify-center rounded-full bg-[#0E5A36] px-2 py-0.5 text-[11px] font-bold tabular-nums text-white">
                      {step.count}
                    </span>
                  </Link>
                  {idx < pipelineSteps.length - 1 && (
                    <ArrowRight
                      className="hidden h-4 w-4 text-muted-foreground/50 sm:block"
                      aria-hidden="true"
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
}
