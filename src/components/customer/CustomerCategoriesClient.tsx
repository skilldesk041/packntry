"use client";

import { ArrowRight, Home, Layers, Package, Search, ShoppingBag, X } from "lucide-react";
import Link from "next/link";
import { useMemo, useState } from "react";
import { EmptyState } from "@/components/feedback/Feedback";
import { Button } from "@/components/ui/Button";
import {
  CATEGORY_SORT_OPTIONS,
  filterAndSortCategories,
  getTotalCategoryProducts,
  type CategorySortOption,
  type CustomerCategoryItem,
} from "@/modules/commerce/customer-categories-helpers";

export function CustomerCategoriesClient({
  initialCategories,
}: {
  initialCategories: CustomerCategoryItem[];
}) {
  const [search, setSearch] = useState("");
  const [sort, setSort] = useState<CategorySortOption>("default");
  const [hideEmpty, setHideEmpty] = useState(false);

  const totalProducts = useMemo(
    () => getTotalCategoryProducts(initialCategories),
    [initialCategories]
  );

  const visibleCategories = useMemo(
    () => filterAndSortCategories(initialCategories, { search, sort, hideEmpty }),
    [initialCategories, search, sort, hideEmpty]
  );

  const hasFilters = Boolean(search.trim() || hideEmpty || sort !== "default");

  function clearFilters() {
    setSearch("");
    setSort("default");
    setHideEmpty(false);
  }

  return (
    <div className="space-y-4 sm:space-y-5">
      {/* Compact Header */}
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
            <span className="font-semibold text-foreground">Categories</span>
          </nav>
          <h1 className="font-heading text-2xl font-bold tracking-tight text-foreground sm:text-[26px]">
            Shop by Category
          </h1>
          <p className="text-xs text-muted-foreground sm:text-sm">
            Discover packaging products for your everyday and business needs.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-xs">
          <span className="rounded-full border border-border bg-surface px-3 py-1 font-medium text-foreground">
            <strong className="tabular-nums">{initialCategories.length}</strong>{" "}
            {initialCategories.length === 1 ? "Category" : "Categories"}
          </span>
          <span className="rounded-full bg-brand-light-green px-3 py-1 font-medium text-brand-primary">
            <strong className="tabular-nums">{totalProducts}</strong> Published{" "}
            {totalProducts === 1 ? "Product" : "Products"}
          </span>
        </div>
      </div>

      {/* Search + Sort + Filter Controls */}
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
            aria-hidden="true"
          />
          <input
            type="search"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search categories..."
            aria-label="Search product categories"
            className="h-10 w-full rounded-xl border border-border bg-surface pl-9 pr-9 text-sm text-foreground placeholder:text-muted-foreground focus:border-brand-primary focus:outline-none"
          />
          {search && (
            <button
              type="button"
              onClick={() => setSearch("")}
              aria-label="Clear category search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-muted-foreground hover:text-foreground"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2">
          <select
            value={sort}
            onChange={(e) => setSort(e.target.value as CategorySortOption)}
            aria-label="Sort categories"
            className="h-10 flex-1 rounded-xl border border-border bg-surface px-3 text-sm font-medium text-foreground focus:border-brand-primary focus:outline-none sm:flex-initial"
          >
            {CATEGORY_SORT_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>

          <label className="inline-flex h-10 shrink-0 cursor-pointer items-center gap-2 rounded-xl border border-border bg-surface px-3 text-xs font-medium text-foreground hover:bg-muted-surface">
            <input
              type="checkbox"
              checked={hideEmpty}
              onChange={(e) => setHideEmpty(e.target.checked)}
              className="h-3.5 w-3.5 rounded border-border text-brand-primary focus:ring-brand-primary"
            />
            <span className="whitespace-nowrap">With products</span>
          </label>
        </div>
      </div>

      {/* Category Count Feedback when Filtered */}
      {hasFilters && (
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-muted-foreground">
          <span>
            Showing <strong className="text-foreground">{visibleCategories.length}</strong> of{" "}
            {initialCategories.length} categories
          </span>
          <button
            type="button"
            onClick={clearFilters}
            className="font-semibold text-brand-primary hover:underline"
          >
            Clear Filters
          </button>
        </div>
      )}

      {/* Responsive Compact Category Grid: 2 mobile, 3 tablet, 4-5 desktop */}
      {initialCategories.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-10 shadow-sm">
          <EmptyState
            title="No Categories Published Yet"
            description="Product categories published to the PacknTry marketplace will appear here automatically."
            action={
              <Link href="/customer/products">
                <Button size="sm" leftIcon={<ShoppingBag className="h-4 w-4" aria-hidden="true" />}>
                  Browse Products
                </Button>
              </Link>
            }
          />
        </div>
      ) : visibleCategories.length === 0 ? (
        <div className="rounded-2xl border border-border bg-surface p-10 shadow-sm">
          <EmptyState
            title="No categories match your search"
            description="Try a different keyword or clear your filters to view all published categories."
            action={
              <Button size="sm" variant="outline" onClick={clearFilters}>
                Clear Filters
              </Button>
            }
          />
        </div>
      ) : (
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 sm:gap-4 lg:grid-cols-4 xl:grid-cols-5">
          {visibleCategories.map((cat) => (
            <Link
              key={cat.id}
              href={`/customer/products?category=${encodeURIComponent(cat.slug)}`}
              className="group flex flex-col justify-between rounded-2xl border border-border bg-surface p-3.5 shadow-sm transition-all hover:border-brand-primary/50 hover:shadow-md sm:p-4"
            >
              <div className="space-y-3">
                {/* Clean Neutral Category Icon Area */}
                <div className="flex h-20 items-center justify-center rounded-xl bg-brand-light-green/70 text-brand-primary transition-colors group-hover:bg-brand-light-green sm:h-24">
                  <Layers
                    className="h-8 w-8 transition-transform group-hover:scale-105 sm:h-9 sm:w-9"
                    aria-hidden="true"
                  />
                </div>

                <div className="space-y-1">
                  <h2 className="line-clamp-2 font-heading text-sm font-bold leading-snug text-foreground group-hover:text-brand-primary sm:text-[15px]">
                    {cat.name}
                  </h2>
                  {cat.description && (
                    <p className="line-clamp-2 text-[11px] leading-relaxed text-muted-foreground sm:text-xs">
                      {cat.description}
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-3 flex items-center justify-between border-t border-border/70 pt-2.5 text-xs">
                <span className="inline-flex items-center gap-1 font-semibold text-foreground tabular-nums">
                  <Package className="h-3.5 w-3.5 text-brand-primary" aria-hidden="true" />
                  {cat.productCount} {cat.productCount === 1 ? "item" : "items"}
                </span>
                <span className="inline-flex items-center gap-0.5 font-semibold text-brand-primary">
                  Explore
                  <ArrowRight
                    className="h-3.5 w-3.5 transition-transform group-hover:translate-x-0.5"
                    aria-hidden="true"
                  />
                </span>
              </div>
            </Link>
          ))}
        </div>
      )}

      {/* Full Catalogue CTA */}
      <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#d6eadc] bg-[#eef8f1] p-4 shadow-sm sm:p-5">
        <div className="min-w-0">
          <h2 className="font-heading text-sm font-bold text-foreground sm:text-base">
            Looking for something specific?
          </h2>
          <p className="text-xs text-muted-foreground">
            Browse all published packaging products with price, material, and size filters.
          </p>
        </div>
        <Link href="/customer/products">
          <Button
            size="sm"
            className="bg-brand-primary text-white hover:bg-brand-primary-hover"
            rightIcon={<ArrowRight className="h-4 w-4" aria-hidden="true" />}
          >
            Browse All Products
          </Button>
        </Link>
      </section>
    </div>
  );
}
