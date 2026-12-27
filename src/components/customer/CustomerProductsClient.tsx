"use client";

import {
  Box,
  Check,
  ChevronRight,
  Coffee,
  Filter,
  Heart,
  Home,
  LayoutGrid,
  List,
  Minus,
  Package,
  Plus,
  Search,
  ShoppingCart,
  Sparkles,
  Utensils,
  X,
} from "lucide-react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useState } from "react";
import { useCustomerCart } from "@/components/customer/CustomerCartContext";
import { ProductImage } from "@/components/shared/ProductImage";
import { Button } from "@/components/ui/Button";
import {
  getClientWishlistIds,
  mutateWishlistItem,
  subscribeWishlistIds,
} from "@/lib/wishlist-client";
import { cn, formatINR } from "@/lib/utils";

export interface CustomerProductItem {
  id: string;
  slug: string;
  name: string;
  shortDescription: string;
  publicPriceInr: string | null;
  categoryId: string;
  categorySlug: string;
  categoryName: string;
  imageUrl: string | null;
  materialInfo: string | null;
  packagingInfo: string | null;
  variants: string[];
  publishedAt: string;
  isNew: boolean;
}

export interface CustomerCategoryItem {
  id: string;
  slug: string;
  name: string;
}

type SortKey = "featured" | "newest" | "price_asc" | "price_desc";
type ViewMode = "grid" | "list";
type PriceBand = "all" | "under_200" | "200_500" | "500_1000" | "above_1000";

function getCategoryIcon(name: string) {
  const lower = name.toLowerCase();
  if (lower.includes("cup") || lower.includes("glass")) return Coffee;
  if (lower.includes("cutlery") || lower.includes("spoon") || lower.includes("fork")) {
    return Utensils;
  }
  if (lower.includes("box") || lower.includes("container") || lower.includes("pack")) return Box;
  return Package;
}

export function CustomerProductsClient({
  products,
  categories,
}: {
  products: CustomerProductItem[];
  categories: CustomerCategoryItem[];
}) {
  const searchParams = useSearchParams();
  const initialQuery = searchParams.get("q") ?? "";
  const initialCategory = searchParams.get("category") ?? "";
  const { addItem } = useCustomerCart();

  const [search, setSearch] = useState(initialQuery);
  const [selectedCategory, setSelectedCategory] = useState(initialCategory);
  const [selectedMaterial, setSelectedMaterial] = useState("");
  const [priceBand, setPriceBand] = useState<PriceBand>("all");
  const [onlyPriced, setOnlyPriced] = useState(false);
  const [sortBy, setSortBy] = useState<SortKey>("featured");
  const [viewMode, setViewMode] = useState<ViewMode>("grid");
  const [showFilters, setShowFilters] = useState(false);

  const [qtyByProduct, setQtyByProduct] = useState<Record<string, number>>({});
  const [addedId, setAddedId] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(() => new Set());

  useEffect(() => {
    let active = true;
    void getClientWishlistIds().then((ids) => {
      if (active) setSavedIds(ids);
    });
    const unsubscribe = subscribeWishlistIds((ids) => {
      if (active) setSavedIds(ids);
    });
    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const activeCategories = useMemo(() => {
    if (categories.length > 0) return categories;
    const map = new Map<string, CustomerCategoryItem>();
    for (const p of products) {
      if (!map.has(p.categorySlug)) {
        map.set(p.categorySlug, {
          id: p.categoryId,
          slug: p.categorySlug,
          name: p.categoryName,
        });
      }
    }
    return Array.from(map.values()).sort((a, b) => a.name.localeCompare(b.name));
  }, [categories, products]);

  const materials = useMemo(() => {
    const set = new Set<string>();
    for (const p of products) {
      const m = p.materialInfo?.trim();
      if (m) set.add(m);
    }
    return Array.from(set).sort();
  }, [products]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    const list = products.filter((p) => {
      if (selectedCategory) {
        const needle = selectedCategory.toLowerCase();
        if (
          p.categorySlug.toLowerCase() !== needle &&
          p.categoryName.toLowerCase() !== needle &&
          !p.categoryName.toLowerCase().replace(/\s+/g, "-").includes(needle)
        ) {
          return false;
        }
      }
      if (selectedMaterial && (p.materialInfo ?? "").trim() !== selectedMaterial) {
        return false;
      }
      const price = Number(p.publicPriceInr ?? 0);
      const hasPrice = Number.isFinite(price) && price > 0;
      if (onlyPriced && !hasPrice) return false;
      if (priceBand !== "all") {
        if (!hasPrice) return false;
        if (priceBand === "under_200" && price >= 200) return false;
        if (priceBand === "200_500" && (price < 200 || price > 500)) return false;
        if (priceBand === "500_1000" && (price < 500 || price > 1000)) return false;
        if (priceBand === "above_1000" && price <= 1000) return false;
      }
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.categoryName.toLowerCase().includes(q) ||
        p.shortDescription.toLowerCase().includes(q) ||
        (p.materialInfo ?? "").toLowerCase().includes(q) ||
        (p.packagingInfo ?? "").toLowerCase().includes(q) ||
        p.variants.some((v) => v.toLowerCase().includes(q))
      );
    });

    if (sortBy === "price_asc") {
      return [...list].sort(
        (a, b) => Number(a.publicPriceInr ?? 9e9) - Number(b.publicPriceInr ?? 9e9)
      );
    }
    if (sortBy === "price_desc") {
      return [...list].sort(
        (a, b) => Number(b.publicPriceInr ?? 0) - Number(a.publicPriceInr ?? 0)
      );
    }
    if (sortBy === "newest") {
      return [...list].sort(
        (a, b) => new Date(b.publishedAt).getTime() - new Date(a.publishedAt).getTime()
      );
    }
    return list;
  }, [products, search, selectedCategory, selectedMaterial, priceBand, onlyPriced, sortBy]);

  function getQty(productId: string): number {
    return qtyByProduct[productId] ?? 1;
  }

  function changeQty(productId: string, delta: number) {
    setQtyByProduct((prev) => {
      const current = prev[productId] ?? 1;
      const next = Math.max(1, Math.min(999, current + delta));
      return { ...prev, [productId]: next };
    });
  }

  async function handleToggleWishlist(productId: string) {
    const result = await mutateWishlistItem(productId, "toggle");
    if (result.status !== "ok") return;
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (result.saved) next.add(productId);
      else next.delete(productId);
      return next;
    });
  }

  function handleAdd(p: CustomerProductItem) {
    const price = Number(p.publicPriceInr ?? 0);
    if (!Number.isFinite(price) || price <= 0) return;
    const qty = getQty(p.id);
    addItem(
      {
        productId: p.id,
        slug: p.slug,
        name: p.name,
        priceInr: price,
        imageUrl: p.imageUrl,
      },
      qty
    );
    setAddedId(p.id);
    setTimeout(() => setAddedId((prev) => (prev === p.id ? null : prev)), 1500);
  }

  function clearAllFilters() {
    setSearch("");
    setSelectedCategory("");
    setSelectedMaterial("");
    setPriceBand("all");
    setOnlyPriced(false);
    setSortBy("featured");
  }

  const activeFilterCount =
    (selectedCategory ? 1 : 0) +
    (selectedMaterial ? 1 : 0) +
    (priceBand !== "all" ? 1 : 0) +
    (onlyPriced ? 1 : 0);

  const hasAnyFilter = activeFilterCount > 0 || Boolean(search.trim());

  return (
    <div className="space-y-4">
      {/* Breadcrumb */}
      <nav
        aria-label="Breadcrumb"
        className="flex items-center gap-1.5 text-xs text-muted-foreground"
      >
        <Link href="/customer" className="inline-flex items-center gap-1 hover:text-foreground">
          <Home className="h-3.5 w-3.5" aria-hidden="true" />
          <span className="hidden sm:inline">Customer Portal</span>
        </Link>
        <ChevronRight className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
        <span className="font-semibold text-foreground">Browse Products</span>
      </nav>

      {/* Compact Heading */}
      <div>
        <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-[28px]">
          Browse Products
        </h1>
        <p className="text-xs text-muted-foreground sm:text-sm">
          Discover packaging products for your everyday and business needs.
        </p>
      </div>

      {/* Search Bar */}
      <div className="relative">
        <Search
          className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
        <input
          type="search"
          value={search}
          onChange={(e) => setSearch(e.target.value)}
          placeholder="Search products, categories or material..."
          aria-label="Search products"
          className="h-11 w-full rounded-xl border border-border bg-surface pl-10 pr-9 text-sm text-foreground placeholder:text-muted-foreground shadow-sm focus:border-brand-primary focus:outline-none focus:ring-1 focus:ring-brand-primary"
        />
        {search && (
          <button
            type="button"
            onClick={() => setSearch("")}
            aria-label="Clear search"
            className="absolute right-3 top-1/2 -translate-y-1/2 rounded-full p-1 text-muted-foreground hover:bg-muted-surface hover:text-foreground"
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>

      {/* Horizontal Category Quick Cards */}
      <div className="-mx-3 overflow-x-auto px-3 pb-1 sm:mx-0 sm:px-0">
        <div className="flex w-max items-stretch gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory("")}
            className={cn(
              "flex min-w-[70px] flex-col items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-center transition-colors",
              !selectedCategory
                ? "border-brand-primary bg-brand-light-green text-brand-primary shadow-sm"
                : "border-border bg-surface text-foreground/80 hover:border-brand-primary/40"
            )}
          >
            <LayoutGrid className="h-5 w-5" aria-hidden="true" />
            <span className="whitespace-nowrap text-[11px] font-semibold">All</span>
          </button>

          {activeCategories.map((cat) => {
            const Icon = getCategoryIcon(cat.name);
            const isSelected =
              selectedCategory.toLowerCase() === cat.slug.toLowerCase() ||
              selectedCategory.toLowerCase() === cat.name.toLowerCase();
            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => setSelectedCategory(isSelected ? "" : cat.slug)}
                className={cn(
                  "flex min-w-[74px] flex-col items-center justify-center gap-1.5 rounded-xl border px-3 py-2.5 text-center transition-colors",
                  isSelected
                    ? "border-brand-primary bg-brand-light-green text-brand-primary shadow-sm"
                    : "border-border bg-surface text-foreground/80 hover:border-brand-primary/40"
                )}
              >
                <Icon className="h-5 w-5" aria-hidden="true" />
                <span className="max-w-[80px] truncate text-[11px] font-semibold">{cat.name}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Compact Toolbar: Filters, Category Dropdown, Sort, Grid/List Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setShowFilters((p) => !p)}
            aria-expanded={showFilters}
            className={cn(
              "inline-flex h-9 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold transition-colors",
              showFilters || activeFilterCount > 0
                ? "border-brand-primary bg-brand-light-green text-brand-primary"
                : "border-border bg-surface text-foreground hover:bg-muted-surface"
            )}
          >
            <Filter className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Filters</span>
            {activeFilterCount > 0 && (
              <span className="inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-brand-primary px-1 text-[10px] font-bold text-white">
                {activeFilterCount}
              </span>
            )}
          </button>

          {activeCategories.length > 0 && (
            <select
              aria-label="Filter by category"
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="hidden h-9 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-foreground focus:border-brand-primary focus:outline-none sm:block"
            >
              <option value="">All Categories</option>
              {activeCategories.map((cat) => (
                <option key={cat.id} value={cat.slug}>
                  {cat.name}
                </option>
              ))}
            </select>
          )}

          <select
            aria-label="Sort products"
            value={sortBy}
            onChange={(e) => setSortBy(e.target.value as SortKey)}
            className="h-9 rounded-lg border border-border bg-surface px-2.5 text-xs font-medium text-foreground focus:border-brand-primary focus:outline-none"
          >
            <option value="featured">Sort: Featured</option>
            <option value="newest">Newest First</option>
            <option value="price_asc">Price: Low to High</option>
            <option value="price_desc">Price: High to Low</option>
          </select>
        </div>

        {/* Grid / List View Switcher */}
        <div
          role="group"
          aria-label="View mode"
          className="inline-flex overflow-hidden rounded-lg border border-border bg-surface"
        >
          <button
            type="button"
            onClick={() => setViewMode("grid")}
            aria-label="Grid view"
            aria-pressed={viewMode === "grid"}
            className={cn(
              "inline-flex h-9 w-9 items-center justify-center transition-colors",
              viewMode === "grid"
                ? "bg-brand-primary text-white"
                : "text-muted-foreground hover:bg-muted-surface hover:text-foreground"
            )}
          >
            <LayoutGrid className="h-4 w-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={() => setViewMode("list")}
            aria-label="List view"
            aria-pressed={viewMode === "list"}
            className={cn(
              "inline-flex h-9 w-9 items-center justify-center border-l border-border transition-colors",
              viewMode === "list"
                ? "bg-brand-primary text-white"
                : "text-muted-foreground hover:bg-muted-surface hover:text-foreground"
            )}
          >
            <List className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Collapsible Filter Panel */}
      {showFilters && (
        <div className="rounded-2xl border border-border bg-surface p-4 shadow-sm">
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className="mb-1.5 block text-xs font-semibold text-foreground">
                Price Range
              </label>
              <select
                value={priceBand}
                onChange={(e) => setPriceBand(e.target.value as PriceBand)}
                className="h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground"
              >
                <option value="all">All Prices</option>
                <option value="under_200">Under ₹200</option>
                <option value="200_500">₹200 – ₹500</option>
                <option value="500_1000">₹500 – ₹1,000</option>
                <option value="above_1000">Above ₹1,000</option>
              </select>
            </div>

            {materials.length > 0 && (
              <div>
                <label className="mb-1.5 block text-xs font-semibold text-foreground">
                  Material
                </label>
                <select
                  value={selectedMaterial}
                  onChange={(e) => setSelectedMaterial(e.target.value)}
                  className="h-9 w-full rounded-lg border border-border bg-surface px-2.5 text-xs text-foreground"
                >
                  <option value="">All Materials</option>
                  {materials.map((m) => (
                    <option key={m} value={m}>
                      {m}
                    </option>
                  ))}
                </select>
              </div>
            )}

            <div className="flex flex-col justify-end">
              <label className="flex h-9 cursor-pointer items-center gap-2 rounded-lg border border-border px-3 text-xs font-medium text-foreground hover:bg-muted-surface">
                <input
                  type="checkbox"
                  checked={onlyPriced}
                  onChange={(e) => setOnlyPriced(e.target.checked)}
                  className="accent-brand-primary"
                />
                <span>Online-priced items only</span>
              </label>
            </div>
          </div>

          <div className="mt-3 flex items-center justify-end gap-2 border-t border-border pt-3">
            {hasAnyFilter && (
              <Button size="sm" variant="ghost" onClick={clearAllFilters}>
                Clear All
              </Button>
            )}
            <Button size="sm" onClick={() => setShowFilters(false)}>
              Apply ({filtered.length})
            </Button>
          </div>
        </div>
      )}

      {/* Results Count + Active Chips */}
      <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
        <p className="font-semibold text-foreground">
          {filtered.length} {filtered.length === 1 ? "Product" : "Products"}
        </p>
        {hasAnyFilter && (
          <div className="flex flex-wrap items-center gap-1.5">
            {selectedCategory && (
              <button
                type="button"
                onClick={() => setSelectedCategory("")}
                className="inline-flex items-center gap-1 rounded-full bg-brand-light-green px-2.5 py-0.5 text-[11px] font-medium text-brand-primary"
              >
                {activeCategories.find((c) => c.slug === selectedCategory)?.name ??
                  selectedCategory}
                <X className="h-3 w-3" />
              </button>
            )}
            {selectedMaterial && (
              <button
                type="button"
                onClick={() => setSelectedMaterial("")}
                className="inline-flex items-center gap-1 rounded-full bg-muted-surface px-2.5 py-0.5 text-[11px] font-medium text-foreground"
              >
                {selectedMaterial}
                <X className="h-3 w-3" />
              </button>
            )}
            {priceBand !== "all" && (
              <button
                type="button"
                onClick={() => setPriceBand("all")}
                className="inline-flex items-center gap-1 rounded-full bg-muted-surface px-2.5 py-0.5 text-[11px] font-medium text-foreground"
              >
                {priceBand.replaceAll("_", " ")}
                <X className="h-3 w-3" />
              </button>
            )}
            <button
              type="button"
              onClick={clearAllFilters}
              className="text-[11px] font-semibold text-brand-primary hover:underline"
            >
              Clear all
            </button>
          </div>
        )}
      </div>

      {/* Empty State */}
      {filtered.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface px-6 py-12 text-center shadow-sm">
          <div className="mx-auto mb-3 inline-flex h-12 w-12 items-center justify-center rounded-full bg-brand-light-green text-brand-primary">
            <Package className="h-6 w-6" aria-hidden="true" />
          </div>
          <h2 className="font-heading text-base font-bold text-foreground sm:text-lg">
            {products.length === 0 ? "No products available yet" : "No matching products found"}
          </h2>
          <p className="mx-auto mt-1 max-w-sm text-xs text-muted-foreground sm:text-sm">
            {products.length === 0
              ? "Published products from verified PacknTry factories will appear here automatically."
              : "Try clearing your search or adjusting the active filters."}
          </p>
          {hasAnyFilter && (
            <div className="mt-4">
              <Button size="sm" variant="outline" onClick={clearAllFilters}>
                Clear Filters
              </Button>
            </div>
          )}
        </div>
      ) : viewMode === "grid" ? (
        /* Responsive 2-col mobile -> 3-col tablet -> 4-col desktop Product Grid */
        <div className="grid grid-cols-2 gap-2.5 sm:gap-4 md:grid-cols-3 xl:grid-cols-4">
          {filtered.map((p) => {
            const price = Number(p.publicPriceInr ?? 0);
            const hasPrice = Number.isFinite(price) && price > 0;
            const justAdded = addedId === p.id;
            const saved = savedIds.has(p.id);
            const qty = getQty(p.id);

            return (
              <article
                key={p.id}
                className="group flex h-full flex-col overflow-hidden rounded-2xl border border-border bg-surface shadow-sm transition-all hover:border-brand-primary/40 hover:shadow-md"
              >
                {/* Product Media */}
                <div className="relative aspect-square w-full overflow-hidden bg-muted-surface/60">
                  <Link href={`/products/${p.slug}`} className="block h-full w-full">
                    <ProductImage
                      src={p.imageUrl}
                      alt={p.name}
                      sizes="(max-width: 639px) 50vw, (max-width: 1023px) 33vw, 25vw"
                      className="transition-transform duration-300 group-hover:scale-105"
                    />
                  </Link>

                  {/* Real New Badge ONLY */}
                  {p.isNew && (
                    <span className="pointer-events-none absolute left-2 top-2 inline-flex items-center gap-1 rounded-full bg-brand-primary px-2 py-0.5 text-[10px] font-semibold text-white shadow-sm">
                      <Sparkles className="h-2.5 w-2.5" aria-hidden="true" />
                      New
                    </span>
                  )}

                  {/* Wishlist Heart */}
                  <button
                    type="button"
                    onClick={() => handleToggleWishlist(p.id)}
                    aria-label={
                      saved ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`
                    }
                    className="absolute right-2 top-2 inline-flex h-7 w-7 items-center justify-center rounded-full border border-border/80 bg-surface/95 text-muted-foreground shadow-sm transition-colors hover:text-rose-600 sm:h-8 sm:w-8"
                  >
                    <Heart
                      className={cn(
                        "h-3.5 w-3.5 sm:h-4 sm:w-4",
                        saved && "fill-rose-500 text-rose-500"
                      )}
                      aria-hidden="true"
                    />
                  </button>
                </div>

                {/* Product Body */}
                <div className="flex flex-1 flex-col p-2.5 sm:p-3.5">
                  <p className="truncate text-[10px] font-bold uppercase tracking-wider text-brand-primary sm:text-[11px]">
                    {p.categoryName}
                  </p>
                  <Link href={`/products/${p.slug}`} className="mt-0.5">
                    <h2 className="line-clamp-2 text-xs font-bold leading-snug text-foreground group-hover:text-brand-primary sm:text-sm">
                      {p.name}
                    </h2>
                  </Link>
                  {p.shortDescription && (
                    <p className="mt-1 hidden line-clamp-2 text-xs text-muted-foreground sm:block">
                      {p.shortDescription}
                    </p>
                  )}

                  {/* Bottom Price + Actions */}
                  <div className="mt-auto space-y-2.5 pt-2.5">
                    <div className="flex flex-wrap items-baseline gap-1.5">
                      <span className="text-sm font-extrabold tabular-nums text-foreground sm:text-base">
                        {hasPrice ? formatINR(p.publicPriceInr) : "Request Quote"}
                      </span>
                      {p.packagingInfo && (
                        <span className="truncate rounded-md bg-muted-surface px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                          {p.packagingInfo}
                        </span>
                      )}
                    </div>

                    {hasPrice ? (
                      <div className="flex flex-col gap-1.5 sm:flex-row sm:items-center">
                        <div className="inline-flex h-8 items-center justify-between rounded-lg border border-border bg-surface px-1 sm:w-[82px] sm:shrink-0">
                          <button
                            type="button"
                            onClick={() => changeQty(p.id, -1)}
                            aria-label={`Decrease quantity of ${p.name}`}
                            className="inline-flex h-6 w-6 items-center justify-center rounded text-foreground hover:bg-muted-surface"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-[18px] text-center text-xs font-semibold tabular-nums">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => changeQty(p.id, 1)}
                            aria-label={`Increase quantity of ${p.name}`}
                            className="inline-flex h-6 w-6 items-center justify-center rounded text-foreground hover:bg-muted-surface"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAdd(p)}
                          className={cn(
                            "inline-flex h-8 flex-1 items-center justify-center gap-1 rounded-lg px-2 text-xs font-semibold text-white transition-colors",
                            justAdded
                              ? "bg-[#16a34a]"
                              : "bg-brand-primary hover:bg-brand-primary-hover"
                          )}
                        >
                          {justAdded ? (
                            <>
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Added
                            </>
                          ) : (
                            <>
                              <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
                              <span>Add</span>
                              <span className="hidden sm:inline">to Cart</span>
                            </>
                          )}
                        </button>
                      </div>
                    ) : (
                      <Link href={`/products/${p.slug}`} className="block">
                        <Button size="sm" variant="outline" fullWidth>
                          Request Quote
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        /* Horizontal List View */
        <div className="space-y-3">
          {filtered.map((p) => {
            const price = Number(p.publicPriceInr ?? 0);
            const hasPrice = Number.isFinite(price) && price > 0;
            const justAdded = addedId === p.id;
            const saved = savedIds.has(p.id);
            const qty = getQty(p.id);

            return (
              <article
                key={p.id}
                className="flex gap-3.5 rounded-2xl border border-border bg-surface p-3 shadow-sm transition-colors hover:border-brand-primary/40 sm:gap-4 sm:p-4"
              >
                <Link
                  href={`/products/${p.slug}`}
                  className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-border bg-muted-surface sm:h-28 sm:w-28"
                >
                  <ProductImage src={p.imageUrl} alt={p.name} sizes="112px" />
                </Link>

                <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-[10px] font-bold uppercase tracking-wider text-brand-primary sm:text-[11px]">
                        {p.categoryName}
                      </p>
                      <Link href={`/products/${p.slug}`}>
                        <h2 className="line-clamp-2 text-sm font-bold text-foreground hover:text-brand-primary sm:text-base">
                          {p.name}
                        </h2>
                      </Link>
                      {p.shortDescription && (
                        <p className="mt-0.5 line-clamp-2 text-xs text-muted-foreground">
                          {p.shortDescription}
                        </p>
                      )}
                    </div>
                    <button
                      type="button"
                      onClick={() => handleToggleWishlist(p.id)}
                      aria-label={
                        saved ? `Remove ${p.name} from wishlist` : `Save ${p.name} to wishlist`
                      }
                      className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border text-muted-foreground hover:text-rose-600"
                    >
                      <Heart
                        className={cn("h-4 w-4", saved && "fill-rose-500 text-rose-500")}
                        aria-hidden="true"
                      />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="text-base font-extrabold tabular-nums text-foreground">
                        {hasPrice ? formatINR(p.publicPriceInr) : "Request Quote"}
                      </span>
                      {p.packagingInfo && (
                        <span className="rounded bg-muted-surface px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                          {p.packagingInfo}
                        </span>
                      )}
                    </div>

                    {hasPrice ? (
                      <div className="flex items-center gap-2">
                        <div className="inline-flex h-8 items-center rounded-lg border border-border bg-surface px-1">
                          <button
                            type="button"
                            onClick={() => changeQty(p.id, -1)}
                            aria-label={`Decrease quantity of ${p.name}`}
                            className="inline-flex h-6 w-6 items-center justify-center rounded hover:bg-muted-surface"
                          >
                            <Minus className="h-3 w-3" />
                          </button>
                          <span className="min-w-[20px] text-center text-xs font-semibold tabular-nums">
                            {qty}
                          </span>
                          <button
                            type="button"
                            onClick={() => changeQty(p.id, 1)}
                            aria-label={`Increase quantity of ${p.name}`}
                            className="inline-flex h-6 w-6 items-center justify-center rounded hover:bg-muted-surface"
                          >
                            <Plus className="h-3 w-3" />
                          </button>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleAdd(p)}
                          className={cn(
                            "inline-flex h-8 items-center justify-center gap-1.5 rounded-lg px-3 text-xs font-semibold text-white transition-colors",
                            justAdded
                              ? "bg-[#16a34a]"
                              : "bg-brand-primary hover:bg-brand-primary-hover"
                          )}
                        >
                          {justAdded ? (
                            <>
                              <Check className="h-3.5 w-3.5" aria-hidden="true" />
                              Added
                            </>
                          ) : (
                            <>
                              <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
                              Add to Cart
                            </>
                          )}
                        </button>
                      </div>
                    ) : (
                      <Link href={`/products/${p.slug}`}>
                        <Button size="sm" variant="outline">
                          Request Quote
                        </Button>
                      </Link>
                    )}
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
