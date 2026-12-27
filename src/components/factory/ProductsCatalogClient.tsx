"use client";

import {
  Box,
  CheckCircle2,
  CloudUpload,
  DollarSign,
  Download,
  ExternalLink,
  Eye,
  FolderTree,
  Globe,
  Layers,
  LayoutGrid,
  List,
  Package,
  Plus,
  Receipt,
  Ruler,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { EmptyState } from "@/components/feedback/Feedback";
import { ProductImage } from "@/components/shared/ProductImage";
import { Button } from "@/components/ui/Button";
import { cn, formatINR } from "@/lib/utils";
import type {
  CatalogProductItem,
  ProductsCatalogData,
} from "@/modules/manufacturing/products-catalog-service";

const SUB_TABS = [
  { label: "All Products", href: "/factory/products", icon: Package, active: true },
  { label: "Add Product", href: "/factory/products/new", icon: Plus },
  { label: "Categories", href: "/factory/products/categories", icon: FolderTree },
  { label: "Units & Conversion", href: "/factory/products/units", icon: Ruler },
  { label: "Attributes", href: "/factory/products/attributes", icon: SlidersHorizontal },
  { label: "Pricing & Costing", href: "/factory/products/pricing", icon: DollarSign },
  { label: "Taxes & HSN", href: "/factory/products/taxes", icon: Receipt },
  { label: "Packaging", href: "/factory/products/packaging", icon: Box },
  { label: "Bulk Import", href: "/factory/products/import", icon: CloudUpload },
] as const;

const PRODUCT_TYPE_LABELS: Record<string, string> = {
  raw_material: "Raw Material",
  semi_finished: "Semi-Finished",
  finished_good: "Finished Goods",
  packaging_material: "Packaging",
  consumable: "Consumable",
  spare_part: "Spare Part",
  trading_good: "Trading Goods",
  service: "Service",
};

function computeMarginPct(retail: string | null, cost: string | null): number | null {
  const r = Number(retail ?? 0);
  const c = Number(cost ?? 0);
  if (!Number.isFinite(r) || !Number.isFinite(c) || r <= 0 || c <= 0) return null;
  return Number((((r - c) / r) * 100).toFixed(1));
}

export function ProductsCatalogClient({
  data,
  search = "",
  categoryId = "",
  productType = "",
  status = "",
  marketplace = "",
  sort = "newest",
}: {
  data: ProductsCatalogData;
  search?: string;
  categoryId?: string;
  productType?: string;
  status?: string;
  marketplace?: string;
  sort?: string;
}) {
  const router = useRouter();
  const [searchDraft, setSearchDraft] = useState(search);
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");
  const [selectedItem, setSelectedItem] = useState<CatalogProductItem | null>(null);
  const [selectedIds, setSelectedIds] = useState<Set<string>>(() => new Set());
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function buildUrl(overrides: {
    search?: string | null;
    categoryId?: string | null;
    productType?: string | null;
    status?: string | null;
    marketplace?: string | null;
    sort?: string | null;
    page?: number;
  }): string {
    const params = new URLSearchParams();
    const s = overrides.search === undefined ? search : overrides.search;
    const c = overrides.categoryId === undefined ? categoryId : overrides.categoryId;
    const t = overrides.productType === undefined ? productType : overrides.productType;
    const st = overrides.status === undefined ? status : overrides.status;
    const mp = overrides.marketplace === undefined ? marketplace : overrides.marketplace;
    const so = overrides.sort === undefined ? sort : overrides.sort;
    const p = overrides.page ?? 1;

    if (s) params.set("search", s);
    if (c) params.set("categoryId", c);
    if (t) params.set("productType", t);
    if (st) params.set("status", st);
    if (mp) params.set("marketplace", mp);
    if (so && so !== "newest") params.set("sort", so);
    if (p > 1) params.set("page", String(p));

    const qs = params.toString();
    return qs ? `/factory/products?${qs}` : "/factory/products";
  }

  function handleSearchChange(val: string) {
    setSearchDraft(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      router.push(buildUrl({ search: val.trim() || null, page: 1 }));
    }, 350);
  }

  function toggleSelectAll() {
    if (selectedIds.size === data.items.length) {
      setSelectedIds(new Set());
    } else {
      setSelectedIds(new Set(data.items.map((i) => i.id)));
    }
  }

  function toggleRow(id: string) {
    setSelectedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const startIdx = data.totalCount === 0 ? 0 : (data.page - 1) * data.pageSize + 1;
  const endIdx = Math.min(data.page * data.pageSize, data.totalCount);
  const totalPages = Math.max(1, Math.ceil(data.totalCount / data.pageSize));
  const hasActiveFilters = Boolean(search || categoryId || productType || status || marketplace);

  return (
    <div className="space-y-4">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#075532]">
            <Package className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Products &amp; Catalog
            </h1>
            <p className="text-xs text-muted-foreground">
              Manage your products, categories, variants, pricing, taxes, units and marketplace
              listings
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Link href="/factory/products/import">
            <Button variant="outline" size="sm" className="gap-1.5">
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Import / Export</span>
            </Button>
          </Link>
          <Link href="/products" target="_blank" rel="noopener noreferrer">
            <Button variant="outline" size="sm" className="gap-1.5">
              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
              <span>View Store</span>
            </Button>
          </Link>
          <Link href="/factory/products/new">
            <Button size="sm" className="gap-1.5 bg-[#075532] hover:bg-[#043B25]">
              <Plus className="h-4 w-4" aria-hidden="true" />
              <span>New Product</span>
            </Button>
          </Link>
        </div>
      </div>

      {/* Internal Navigation Tabs (wired to all existing real subpages) */}
      <nav
        aria-label="Products catalog sections"
        className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {SUB_TABS.map((tab) => {
          const Icon = tab.icon;
          const isActive = "active" in tab && tab.active;
          return (
            <Link
              key={tab.href}
              href={tab.href}
              className={cn(
                "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap transition-colors",
                isActive
                  ? "border-[#075532] bg-[#075532] text-white"
                  : "border-border bg-white text-muted-foreground hover:border-[#075532]/50 hover:text-foreground"
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
            </Link>
          );
        })}
      </nav>

      {/* KPI Summary Cards (100% Real PostgreSQL Counts) */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {[
          {
            label: "Total Products",
            val: data.stats.totalProducts,
            icon: Package,
            bg: "bg-emerald-50 text-emerald-700",
            href: "/factory/products",
          },
          {
            label: "Active",
            val: data.stats.activeProducts,
            icon: CheckCircle2,
            bg: "bg-blue-50 text-blue-600",
            href: buildUrl({ status: "active", marketplace: null, page: 1 }),
          },
          {
            label: "Drafts",
            val: data.stats.draftProducts,
            icon: SlidersHorizontal,
            bg: "bg-amber-50 text-amber-600",
            href: buildUrl({ status: "draft", marketplace: null, page: 1 }),
          },
          {
            label: "Published",
            val: data.stats.publishedProducts,
            icon: Globe,
            bg: "bg-emerald-50 text-[#075532]",
            href: buildUrl({ marketplace: "published", status: null, page: 1 }),
          },
          {
            label: "Categories",
            val: data.stats.totalCategories,
            icon: FolderTree,
            bg: "bg-purple-50 text-purple-600",
            href: "/factory/products/categories",
          },
          {
            label: "Variants",
            val: data.stats.totalVariants,
            icon: Layers,
            bg: "bg-indigo-50 text-indigo-600",
            href: "/factory/products",
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <Link
              key={card.label}
              href={card.href}
              className="flex items-center gap-3 rounded-xl border border-border bg-white p-3.5 shadow-xs transition-colors hover:border-[#075532]"
            >
              <span
                className={cn(
                  "inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg",
                  card.bg
                )}
              >
                <Icon className="h-4 w-4" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <p className="truncate text-[11px] font-medium text-muted-foreground">
                  {card.label}
                </p>
                <p className="text-xl font-extrabold tabular-nums text-foreground">{card.val}</p>
              </div>
            </Link>
          );
        })}
      </div>

      {/* Main Split Area (Drawer closed by default) */}
      <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
        <div className={cn("space-y-4", selectedItem ? "xl:col-span-9" : "xl:col-span-12")}>
          {/* Search & Filter Toolbar */}
          <div className="flex flex-col gap-2.5 rounded-xl border border-border bg-white p-3 shadow-xs lg:flex-row lg:items-center">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
              <input
                type="search"
                value={searchDraft}
                onChange={(e) => handleSearchChange(e.target.value)}
                placeholder="Search by name, SKU, barcode, HSN or brand..."
                aria-label="Search products"
                className="h-9 w-full rounded-lg border border-border bg-background pl-9 pr-3 text-xs focus:border-[#075532] focus:bg-white focus:outline-none sm:text-sm"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <select
                aria-label="Filter by category"
                value={categoryId}
                onChange={(e) =>
                  router.push(buildUrl({ categoryId: e.target.value || null, page: 1 }))
                }
                className="h-9 rounded-lg border border-border bg-white px-2.5 text-xs"
              >
                <option value="">All Categories</option>
                {data.categories.map((c) => (
                  <option key={c.id} value={c.id}>
                    {c.name}
                  </option>
                ))}
              </select>

              <select
                aria-label="Filter by status"
                value={status}
                onChange={(e) => router.push(buildUrl({ status: e.target.value || null, page: 1 }))}
                className="h-9 rounded-lg border border-border bg-white px-2.5 text-xs"
              >
                <option value="">All Status</option>
                <option value="active">Active</option>
                <option value="draft">Draft</option>
                <option value="inactive">Inactive</option>
                <option value="archived">Archived</option>
              </select>

              <select
                aria-label="Filter by product type"
                value={productType}
                onChange={(e) =>
                  router.push(buildUrl({ productType: e.target.value || null, page: 1 }))
                }
                className="h-9 rounded-lg border border-border bg-white px-2.5 text-xs"
              >
                <option value="">All Types</option>
                {Object.entries(PRODUCT_TYPE_LABELS).map(([k, lbl]) => (
                  <option key={k} value={k}>
                    {lbl}
                  </option>
                ))}
              </select>

              <div className="inline-flex items-center rounded-lg border border-border bg-white p-0.5">
                <button
                  type="button"
                  aria-label="Table view"
                  onClick={() => setViewMode("table")}
                  className={cn(
                    "inline-flex h-7 w-7 items-center justify-center rounded-md",
                    viewMode === "table" ? "bg-[#075532] text-white" : "text-muted-foreground"
                  )}
                >
                  <List className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  aria-label="Grid view"
                  onClick={() => setViewMode("grid")}
                  className={cn(
                    "inline-flex h-7 w-7 items-center justify-center rounded-md",
                    viewMode === "grid" ? "bg-[#075532] text-white" : "text-muted-foreground"
                  )}
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>

              {hasActiveFilters && (
                <button
                  type="button"
                  onClick={() => {
                    setSearchDraft("");
                    router.push("/factory/products");
                  }}
                  className="h-9 rounded-lg border border-border px-2.5 text-xs font-semibold text-rose-600 hover:bg-rose-50"
                >
                  Clear
                </button>
              )}
            </div>
          </div>

          {/* Table / Grid Container */}
          <div className="overflow-hidden rounded-xl border border-border bg-white shadow-xs">
            <div className="flex items-center justify-between border-b border-border px-4 py-2.5 text-xs text-muted-foreground">
              <span>
                Showing{" "}
                <strong className="font-semibold text-foreground">
                  {startIdx}–{endIdx}
                </strong>{" "}
                of <strong className="font-semibold text-foreground">{data.totalCount}</strong>{" "}
                products
              </span>
              <a
                href="/api/factory/products/export"
                className="inline-flex items-center gap-1 font-semibold text-[#075532] hover:underline"
              >
                <Download className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Export CSV</span>
              </a>
            </div>

            {data.items.length === 0 ? (
              <div className="p-8">
                <EmptyState
                  title="No Products Found"
                  description={
                    hasActiveFilters
                      ? "No products match your active filters. Try clearing them."
                      : "Create raw materials, semi-finished goods, finished paper products, or packaging items."
                  }
                  action={
                    <Link href={hasActiveFilters ? "/factory/products" : "/factory/products/new"}>
                      <Button>{hasActiveFilters ? "Clear Filters" : "Create First Product"}</Button>
                    </Link>
                  }
                />
              </div>
            ) : viewMode === "grid" ? (
              <div className="grid grid-cols-2 gap-3 p-4 sm:grid-cols-3 lg:grid-cols-4">
                {data.items.map((item) => (
                  <button
                    key={`${item.id}-${item.sku}`}
                    type="button"
                    onClick={() => setSelectedItem(item)}
                    className="group flex flex-col overflow-hidden rounded-xl border border-border bg-white text-left transition-colors hover:border-[#075532]"
                  >
                    <div className="relative aspect-[4/3] w-full bg-white">
                      <ProductImage
                        src={item.imageUrl}
                        alt={item.name}
                        sizes="240px"
                        className="object-contain p-2"
                      />
                    </div>
                    <div className="border-t border-border p-3">
                      <p className="truncate font-mono text-[10px] text-muted-foreground">
                        {item.sku}
                      </p>
                      <p className="mt-0.5 line-clamp-1 text-xs font-bold text-foreground">
                        {item.name}
                      </p>
                      <p className="mt-1 text-xs font-bold text-[#075532]">
                        {item.retailPrice ? formatINR(item.retailPrice) : "—"}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full min-w-[820px] border-collapse text-left text-xs">
                  <thead className="border-b border-border bg-[#F8FAF8] font-semibold uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="w-10 px-4 py-2.5">
                        <input
                          type="checkbox"
                          aria-label="Select all products on page"
                          checked={data.items.length > 0 && selectedIds.size === data.items.length}
                          onChange={toggleSelectAll}
                          className="h-4 w-4 rounded accent-[#075532]"
                        />
                      </th>
                      <th className="px-3 py-2.5">Product</th>
                      <th className="px-3 py-2.5">SKU</th>
                      <th className="px-3 py-2.5">Category</th>
                      <th className="px-3 py-2.5">Unit</th>
                      {data.includeCosts && <th className="px-3 py-2.5 text-right">Ref Cost</th>}
                      <th className="px-3 py-2.5 text-right">Retail</th>
                      <th className="px-3 py-2.5 text-right">Wholesale</th>
                      <th className="px-3 py-2.5">Marketplace</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {data.items.map((item) => {
                      const isSelected = selectedItem?.id === item.id;
                      return (
                        <tr
                          key={`${item.id}-${item.sku}`}
                          onClick={() => setSelectedItem(item)}
                          className={cn(
                            "cursor-pointer transition-colors hover:bg-[#F8FAF8]",
                            isSelected && "bg-[#E8F5EC]/50"
                          )}
                        >
                          <td className="px-4 py-2.5" onClick={(e) => e.stopPropagation()}>
                            <input
                              type="checkbox"
                              aria-label={`Select ${item.name}`}
                              checked={selectedIds.has(item.id)}
                              onChange={() => toggleRow(item.id)}
                              className="h-4 w-4 rounded accent-[#075532]"
                            />
                          </td>
                          <td className="px-3 py-2.5">
                            <div className="flex items-center gap-2.5">
                              <div className="relative h-10 w-10 shrink-0 overflow-hidden rounded-lg border border-border bg-white">
                                <ProductImage
                                  src={item.imageUrl}
                                  alt={item.name}
                                  sizes="40px"
                                  className="object-contain p-0.5"
                                />
                              </div>
                              <div className="min-w-0">
                                <p className="truncate font-semibold text-foreground">
                                  {item.name}
                                </p>
                                <p className="text-[10px] text-muted-foreground">
                                  {PRODUCT_TYPE_LABELS[item.productType] ?? item.productType}
                                </p>
                              </div>
                            </div>
                          </td>
                          <td className="px-3 py-2.5 font-mono text-muted-foreground">
                            {item.sku}
                          </td>
                          <td className="px-3 py-2.5">
                            <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-700">
                              {item.categoryName}
                            </span>
                          </td>
                          <td className="px-3 py-2.5 font-medium text-muted-foreground">
                            {item.unitCode}
                          </td>
                          {data.includeCosts && (
                            <td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">
                              {item.referencePurchaseCost
                                ? formatINR(item.referencePurchaseCost)
                                : "—"}
                            </td>
                          )}
                          <td className="px-3 py-2.5 text-right font-semibold tabular-nums text-foreground">
                            {item.retailPrice ? formatINR(item.retailPrice) : "—"}
                          </td>
                          <td className="px-3 py-2.5 text-right tabular-nums text-muted-foreground">
                            {item.wholesalePrice ? formatINR(item.wholesalePrice) : "—"}
                          </td>
                          <td className="px-3 py-2.5">
                            {item.marketplaceStatus === "published" ? (
                              <span className="inline-flex rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                                Published
                              </span>
                            ) : (
                              <span className="inline-flex rounded-full bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                                Private
                              </span>
                            )}
                          </td>
                          <td className="px-3 py-2.5">
                            <span
                              className={cn(
                                "inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold capitalize",
                                item.status === "active"
                                  ? "bg-emerald-50 text-emerald-700"
                                  : item.status === "draft"
                                    ? "bg-amber-50 text-amber-700"
                                    : "bg-slate-100 text-slate-600"
                              )}
                            >
                              {item.status}
                            </span>
                          </td>
                          <td
                            className="px-3 py-2.5 text-right"
                            onClick={(e) => e.stopPropagation()}
                          >
                            <div className="inline-flex items-center gap-1">
                              <button
                                type="button"
                                aria-label={`Quick view ${item.name}`}
                                onClick={() => setSelectedItem(item)}
                                className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-border bg-white text-muted-foreground hover:border-[#075532] hover:text-[#075532]"
                              >
                                <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                              <Link
                                href={`/factory/products/${item.id}`}
                                className="inline-flex h-7 items-center rounded-md border border-border bg-white px-2 text-[11px] font-semibold text-[#075532] hover:border-[#075532]"
                              >
                                View
                              </Link>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}

            {/* Pagination Footer */}
            {(data.page > 1 || data.hasNextPage) && (
              <div className="flex items-center justify-between border-t border-border px-4 py-3 text-xs">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={data.page <= 1}
                  onClick={() => router.push(buildUrl({ page: data.page - 1 }))}
                >
                  Prev
                </Button>
                <span className="font-semibold text-foreground">
                  Page {data.page} of {totalPages}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={!data.hasNextPage}
                  onClick={() => router.push(buildUrl({ page: data.page + 1 }))}
                >
                  Next
                </Button>
              </div>
            )}
          </div>
        </div>

        {/* Right-Side Collapsible Product Quick View Drawer */}
        {selectedItem && (
          <aside className="rounded-xl border border-border bg-white p-4 shadow-sm xl:col-span-3 xl:self-start">
            <div className="flex items-center justify-between border-b border-border pb-3">
              <h2 className="text-sm font-bold text-foreground">Product Details</h2>
              <button
                type="button"
                aria-label="Close product quick view"
                onClick={() => setSelectedItem(null)}
                className="rounded-full p-1 text-muted-foreground hover:bg-muted-surface"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="relative mt-3 aspect-[4/3] w-full overflow-hidden rounded-lg border border-border bg-white">
              <ProductImage
                src={selectedItem.imageUrl}
                alt={selectedItem.name}
                sizes="300px"
                className="object-contain p-3"
              />
            </div>

            <h3 className="mt-3 text-base font-bold text-foreground">{selectedItem.name}</h3>
            <p className="font-mono text-[11px] text-muted-foreground">SKU: {selectedItem.sku}</p>

            <div className="mt-3 grid grid-cols-3 gap-2 rounded-lg border border-border bg-[#F8FAF8] p-2.5 text-center text-xs">
              <div>
                <p className="text-[10px] text-muted-foreground">Cost</p>
                <p className="font-bold tabular-nums text-foreground">
                  {data.includeCosts && selectedItem.referencePurchaseCost
                    ? formatINR(selectedItem.referencePurchaseCost)
                    : "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground">Retail</p>
                <p className="font-bold tabular-nums text-foreground">
                  {selectedItem.retailPrice ? formatINR(selectedItem.retailPrice) : "—"}
                </p>
              </div>
              <div>
                <p className="text-[10px] text-muted-foreground">Margin</p>
                <p className="font-bold tabular-nums text-[#075532]">
                  {(() => {
                    const m = computeMarginPct(
                      selectedItem.retailPrice,
                      selectedItem.referencePurchaseCost
                    );
                    return m !== null ? `${m}%` : "—";
                  })()}
                </p>
              </div>
            </div>

            <dl className="mt-3 space-y-2 text-xs">
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Category</dt>
                <dd className="font-semibold text-foreground">{selectedItem.categoryName}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Unit</dt>
                <dd className="font-semibold text-foreground">{selectedItem.unitCode}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Type</dt>
                <dd className="font-semibold text-foreground">
                  {PRODUCT_TYPE_LABELS[selectedItem.productType] ?? selectedItem.productType}
                </dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">HSN / SAC</dt>
                <dd className="font-semibold text-foreground">{selectedItem.hsnSacCode || "—"}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-muted-foreground">Tax Rate</dt>
                <dd className="font-semibold text-foreground">
                  {selectedItem.taxRatePercent ? `${selectedItem.taxRatePercent}%` : "—"}
                </dd>
              </div>
            </dl>

            <div className="mt-4 flex flex-col gap-2">
              <Link href={`/factory/products/${selectedItem.id}`} className="block">
                <Button fullWidth size="sm" className="bg-[#075532] hover:bg-[#043B25]">
                  View Full Details →
                </Button>
              </Link>
              {selectedItem.publicSlug && selectedItem.marketplaceStatus === "published" && (
                <Link
                  href={`/products/${encodeURIComponent(selectedItem.publicSlug)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="block"
                >
                  <Button fullWidth size="sm" variant="outline">
                    Open Public Listing
                  </Button>
                </Link>
              )}
            </div>
          </aside>
        )}
      </div>

      {/* Bottom Real Category Breakdown + Quick Actions */}
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
        <section className="rounded-xl border border-border bg-white p-4 shadow-xs lg:col-span-7">
          <h2 className="text-sm font-bold text-foreground">Products by Category</h2>
          {data.categoryBreakdown.length === 0 ? (
            <p className="mt-3 text-xs text-muted-foreground">
              Add products and assign categories to see real distribution.
            </p>
          ) : (
            <ul className="mt-3 space-y-2.5 text-xs">
              {data.categoryBreakdown.map((c) => (
                <li key={c.name} className="space-y-1">
                  <div className="flex justify-between">
                    <span className="font-semibold text-foreground">{c.name}</span>
                    <span className="tabular-nums text-muted-foreground">
                      {c.count} ({c.pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className="h-full rounded-full bg-[#075532]"
                      style={{ width: `${Math.max(4, c.pct)}%` }}
                    />
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>

        <section className="rounded-xl border border-border bg-white p-4 shadow-xs lg:col-span-5">
          <h2 className="text-sm font-bold text-foreground">Quick Actions</h2>
          <div className="mt-3 grid grid-cols-2 gap-2 text-xs sm:grid-cols-3">
            {[
              { label: "New Product", href: "/factory/products/new", icon: Plus },
              { label: "Bulk Import", href: "/factory/products/import", icon: CloudUpload },
              { label: "Categories", href: "/factory/products/categories", icon: FolderTree },
              { label: "Update Price", href: "/factory/products/pricing", icon: DollarSign },
              { label: "Units", href: "/factory/products/units", icon: Ruler },
              { label: "Taxes & HSN", href: "/factory/products/taxes", icon: Receipt },
            ].map((act) => {
              const Icon = act.icon;
              return (
                <Link
                  key={act.href}
                  href={act.href}
                  className="flex flex-col items-center gap-1.5 rounded-lg border border-border bg-[#F8FAF8] p-3 text-center font-semibold text-foreground transition-colors hover:border-[#075532] hover:bg-[#E8F5EC]/50"
                >
                  <Icon className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                  <span>{act.label}</span>
                </Link>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
}
