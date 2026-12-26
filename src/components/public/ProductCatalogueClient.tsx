"use client";

import {
  ArrowLeft,
  ArrowRight,
  LayoutGrid,
  List,
  Package,
  Search,
  SlidersHorizontal,
  X,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore } from "react";
import { EmptyState } from "@/components/feedback/Feedback";
import { Breadcrumbs } from "@/components/navigation/Navigation";
import { Button } from "@/components/ui/Button";
import { cn, formatINR } from "@/lib/utils";
import type {
  PublicCategorySummary,
  PublicProductSummary,
} from "@/modules/commerce/public-catalogue";
import type { ProductSortOption } from "@/validations/public";

const SORT_LABELS: Record<ProductSortOption, string> = {
  recommended: "Recommended",
  newest: "Newest",
  name_asc: "Name: A–Z",
  name_desc: "Name: Z–A",
  price_asc: "Price: Low to High",
  price_desc: "Price: High to Low",
};

interface ProductCatalogueClientProps {
  categories: PublicCategorySummary[];
  items: PublicProductSummary[];
  hasNextPage: boolean;
  page: number;
  selectedCategory?: string;
  selectedSearch?: string;
  selectedMaterial?: string;
  selectedSort: ProductSortOption;
}

function subscribeCatalogueView(callback: () => void) {
  window.addEventListener("storage", callback);
  window.addEventListener("packntry_catalogue_view_change", callback);
  return () => {
    window.removeEventListener("storage", callback);
    window.removeEventListener("packntry_catalogue_view_change", callback);
  };
}

function getCatalogueViewSnapshot(): "grid" | "list" {
  try {
    const saved = window.localStorage.getItem("packntry_catalogue_view");
    return saved === "list" ? "list" : "grid";
  } catch {
    return "grid";
  }
}

function getCatalogueViewServerSnapshot(): "grid" | "list" {
  return "grid";
}

export function ProductCatalogueClient({
  categories,
  items,
  hasNextPage,
  page,
  selectedCategory,
  selectedSearch = "",
  selectedMaterial = "",
  selectedSort,
}: ProductCatalogueClientProps) {
  const router = useRouter();
  const [searchInput, setSearchInput] = useState(selectedSearch);
  const viewMode = useSyncExternalStore(
    subscribeCatalogueView,
    getCatalogueViewSnapshot,
    getCatalogueViewServerSnapshot
  );
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const debounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  function updateViewMode(next: "grid" | "list") {
    try {
      window.localStorage.setItem("packntry_catalogue_view", next);
      window.dispatchEvent(new Event("packntry_catalogue_view_change"));
    } catch {
      // ignore
    }
  }

  function buildUrl(overrides: {
    category?: string | null;
    search?: string | null;
    material?: string | null;
    sort?: ProductSortOption;
    page?: number;
  }): string {
    const params = new URLSearchParams();
    const cat = overrides.category === undefined ? selectedCategory : overrides.category;
    const q = overrides.search === undefined ? selectedSearch : overrides.search;
    const mat = overrides.material === undefined ? selectedMaterial : overrides.material;
    const sortVal = overrides.sort ?? selectedSort;
    const nextPage = overrides.page ?? 1;

    if (cat) params.set("category", cat);
    if (q) params.set("search", q);
    if (mat) params.set("material", mat);
    if (sortVal && sortVal !== "recommended") params.set("sort", sortVal);
    if (nextPage > 1) params.set("page", String(nextPage));

    const qs = params.toString();
    return qs ? `/products?${qs}` : "/products";
  }

  function handleSearchChange(val: string) {
    setSearchInput(val);
    if (debounceRef.current) clearTimeout(debounceRef.current);
    debounceRef.current = setTimeout(() => {
      router.push(buildUrl({ search: val.trim() || null, page: 1 }));
    }, 350);
  }

  const activeCategoryObj = categories.find((c) => c.slug === selectedCategory);
  const availableMaterials = Array.from(
    new Set(items.map((i) => i.materialInfo).filter((m): m is string => Boolean(m && m.trim())))
  );

  const activeFilterCount =
    (selectedCategory ? 1 : 0) + (selectedMaterial ? 1 : 0) + (selectedSearch ? 1 : 0);

  return (
    <div className="bg-background">
      {/* Compact Deep Green Catalogue Banner */}
      <section className="bg-brand-deep text-white">
        <div className="mx-auto grid max-w-[var(--public-max-width)] grid-cols-1 items-center gap-6 px-4 py-8 sm:px-6 lg:grid-cols-12 lg:py-10">
          <div className="lg:col-span-7">
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-300">
              Packntry Product Catalogue
            </p>
            <h1 className="mt-2 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              Our Products
            </h1>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-emerald-100/85 sm:text-base">
              Explore packaging solutions for retail, wholesale and business requirements.
            </p>
          </div>
          <div className="hidden lg:col-span-5 lg:block">
            <div className="relative aspect-[16/7] overflow-hidden rounded-[var(--radius-lg)] border border-emerald-800/80">
              <Image
                src="/images/landing/hero-packaging.jpg"
                alt="Packntry disposable paper and packaging product range"
                fill
                priority
                sizes="460px"
                className="object-cover"
              />
            </div>
          </div>
        </div>
      </section>

      <div className="mx-auto max-w-[var(--public-max-width)] space-y-6 px-4 py-8 sm:px-6">
        <Breadcrumbs
          items={
            activeCategoryObj
              ? [
                  { label: "Home", href: "/" },
                  { label: "Products", href: "/products" },
                  { label: activeCategoryObj.name },
                ]
              : [{ label: "Home", href: "/" }, { label: "Products" }]
          }
        />

        {/* Mobile Category Chips */}
        {categories.length > 0 && (
          <div className="flex gap-2 overflow-x-auto pb-1 lg:hidden">
            <Link
              href={buildUrl({ category: null, page: 1 })}
              className={cn(
                "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                !selectedCategory
                  ? "border-brand-primary bg-brand-primary text-white"
                  : "border-border bg-surface text-foreground"
              )}
            >
              All Products
            </Link>
            {categories.map((cat) => (
              <Link
                key={cat.id}
                href={buildUrl({ category: cat.slug, page: 1 })}
                className={cn(
                  "shrink-0 rounded-full border px-3.5 py-1.5 text-xs font-medium transition-colors",
                  selectedCategory === cat.slug
                    ? "border-brand-primary bg-brand-primary text-white"
                    : "border-border bg-surface text-foreground"
                )}
              >
                {cat.name}
              </Link>
            ))}
          </div>
        )}

        <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
          {/* Desktop Sidebar */}
          <aside className="hidden space-y-6 lg:col-span-3 lg:block">
            <div className="rounded-[var(--radius-lg)] border border-border bg-surface p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold text-foreground">Categories</h2>
                {activeFilterCount > 0 && (
                  <Link
                    href="/products"
                    className="text-xs font-medium text-brand-primary hover:underline"
                  >
                    Clear All
                  </Link>
                )}
              </div>
              <ul className="mt-3 space-y-1">
                <li>
                  <Link
                    href={buildUrl({ category: null, page: 1 })}
                    className={cn(
                      "block rounded-[var(--radius-md)] px-3 py-2 text-sm transition-colors",
                      !selectedCategory
                        ? "bg-brand-light-green font-semibold text-brand-primary"
                        : "text-muted-foreground hover:bg-muted-surface hover:text-foreground"
                    )}
                  >
                    All Products
                  </Link>
                </li>
                {categories.map((cat) => (
                  <li key={cat.id}>
                    <Link
                      href={buildUrl({ category: cat.slug, page: 1 })}
                      className={cn(
                        "block rounded-[var(--radius-md)] px-3 py-2 text-sm transition-colors",
                        selectedCategory === cat.slug
                          ? "bg-brand-light-green font-semibold text-brand-primary"
                          : "text-muted-foreground hover:bg-muted-surface hover:text-foreground"
                      )}
                    >
                      {cat.name}
                    </Link>
                  </li>
                ))}
              </ul>

              {availableMaterials.length > 0 && (
                <div className="mt-6 border-t border-border pt-5">
                  <h3 className="text-sm font-semibold text-foreground">Material</h3>
                  <ul className="mt-2.5 space-y-1">
                    {availableMaterials.map((mat) => (
                      <li key={mat}>
                        <Link
                          href={buildUrl({
                            material: selectedMaterial === mat ? null : mat,
                            page: 1,
                          })}
                          className={cn(
                            "block rounded-[var(--radius-md)] px-3 py-1.5 text-xs transition-colors",
                            selectedMaterial === mat
                              ? "bg-brand-light-green font-semibold text-brand-primary"
                              : "text-muted-foreground hover:bg-muted-surface hover:text-foreground"
                          )}
                        >
                          {mat}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}
            </div>
          </aside>

          {/* Main Catalogue Area */}
          <div className="space-y-5 lg:col-span-9">
            {/* Search, Sort, View Controls */}
            <div className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
              <div className="relative flex-1">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Search products by name, material, or description..."
                  aria-label="Search products"
                  className="h-10 w-full rounded-[var(--radius-md)] border border-border bg-background pl-9 pr-8 text-sm text-foreground focus:border-brand-primary focus:outline-none"
                />
                {searchInput && (
                  <button
                    type="button"
                    aria-label="Clear search"
                    onClick={() => {
                      setSearchInput("");
                      router.push(buildUrl({ search: null, page: 1 }));
                    }}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={() => setMobileFiltersOpen(true)}
                  className="inline-flex h-10 items-center gap-1.5 rounded-[var(--radius-md)] border border-border bg-background px-3 text-xs font-medium text-foreground lg:hidden"
                >
                  <SlidersHorizontal className="h-4 w-4" aria-hidden="true" />
                  <span>Filters</span>
                  {activeFilterCount > 0 && (
                    <span className="rounded-full bg-brand-primary px-1.5 py-0.5 text-[10px] text-white">
                      {activeFilterCount}
                    </span>
                  )}
                </button>

                <label className="sr-only" htmlFor="catalogue-sort">
                  Sort products
                </label>
                <select
                  id="catalogue-sort"
                  value={selectedSort}
                  onChange={(e) =>
                    router.push(buildUrl({ sort: e.target.value as ProductSortOption, page: 1 }))
                  }
                  className="h-10 rounded-[var(--radius-md)] border border-border bg-background px-3 text-xs font-medium text-foreground focus:border-brand-primary focus:outline-none"
                >
                  {(Object.keys(SORT_LABELS) as ProductSortOption[]).map((key) => (
                    <option key={key} value={key}>
                      {SORT_LABELS[key]}
                    </option>
                  ))}
                </select>

                <div
                  className="inline-flex rounded-[var(--radius-md)] border border-border bg-background p-0.5"
                  role="group"
                  aria-label="View mode"
                >
                  <button
                    type="button"
                    aria-label="Grid view"
                    aria-pressed={viewMode === "grid"}
                    onClick={() => updateViewMode("grid")}
                    className={cn(
                      "rounded-[var(--radius-sm)] p-2 transition-colors",
                      viewMode === "grid"
                        ? "bg-brand-primary text-white"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    aria-label="List view"
                    aria-pressed={viewMode === "list"}
                    onClick={() => updateViewMode("list")}
                    className={cn(
                      "rounded-[var(--radius-sm)] p-2 transition-colors",
                      viewMode === "list"
                        ? "bg-brand-primary text-white"
                        : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <List className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {/* Product Results */}
            {items.length === 0 ? (
              <EmptyState
                icon={<Package className="h-7 w-7" aria-hidden="true" />}
                title="No Published Products Found"
                description="No published products match your current selection. Clear filters or submit a custom wholesale enquiry."
                action={
                  <div className="flex flex-wrap justify-center gap-3">
                    {activeFilterCount > 0 && (
                      <Link href="/products">
                        <Button variant="outline">Clear Filters</Button>
                      </Link>
                    )}
                    <Link href="/business">
                      <Button>Submit Business Enquiry</Button>
                    </Link>
                  </div>
                }
              />
            ) : viewMode === "grid" ? (
              <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 xl:grid-cols-3">
                {items.map((item) => {
                  const firstImg = item.images[0];
                  return (
                    <article
                      key={item.id}
                      className="group flex flex-col overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface transition-[border-color,box-shadow] duration-200 hover:border-brand-primary hover:shadow-md"
                    >
                      <Link
                        href={`/products/${encodeURIComponent(item.slug)}`}
                        className="relative aspect-square w-full overflow-hidden bg-white sm:aspect-[4/3]"
                      >
                        {firstImg ? (
                          <Image
                            src={firstImg.url}
                            alt={firstImg.alt || item.name}
                            fill
                            unoptimized={/^https?:\/\//i.test(firstImg.url)}
                            referrerPolicy="no-referrer"
                            sizes="(max-width: 640px) 100vw, (max-width: 1280px) 50vw, 320px"
                            className="object-contain p-3 transition-transform duration-200 group-hover:scale-[1.04]"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-muted-foreground">
                            <Package className="h-10 w-10" aria-hidden="true" />
                          </div>
                        )}
                      </Link>

                      <div className="flex flex-1 flex-col justify-between p-5">
                        <div>
                          <p className="text-xs font-medium text-brand-primary">
                            {item.categoryName}
                          </p>
                          <h2 className="mt-1 text-base font-semibold text-foreground">
                            <Link
                              href={`/products/${encodeURIComponent(item.slug)}`}
                              className="hover:text-brand-primary"
                            >
                              {item.name}
                            </Link>
                          </h2>
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-muted-foreground">
                            {item.shortDescription}
                          </p>
                          {item.variants.length > 0 && (
                            <p className="mt-2 text-[11px] text-muted-foreground">
                              Sizes: {item.variants.slice(0, 4).join(", ")}
                            </p>
                          )}
                        </div>

                        <div className="mt-4 flex items-center justify-between border-t border-border pt-3.5">
                          <span className="tabular-nums text-sm font-semibold text-foreground">
                            {item.publicPriceInr ? formatINR(item.publicPriceInr) : "Request Quote"}
                          </span>
                          <Link
                            href={`/products/${encodeURIComponent(item.slug)}`}
                            className="inline-flex items-center gap-1 text-xs font-semibold text-brand-primary"
                          >
                            <span>View Product</span>
                            <ArrowRight
                              className="h-3.5 w-3.5 transition-transform duration-200 group-hover:translate-x-1"
                              aria-hidden="true"
                            />
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            ) : (
              <div className="space-y-4">
                {items.map((item) => {
                  const firstImg = item.images[0];
                  return (
                    <article
                      key={item.id}
                      className="group flex flex-col gap-4 rounded-[var(--radius-lg)] border border-border bg-surface p-4 transition-[border-color,box-shadow] duration-200 hover:border-brand-primary hover:shadow-md sm:flex-row sm:items-center"
                    >
                      <Link
                        href={`/products/${encodeURIComponent(item.slug)}`}
                        className="relative aspect-square w-full shrink-0 overflow-hidden rounded-[var(--radius-md)] bg-white sm:aspect-[4/3] sm:w-44"
                      >
                        {firstImg ? (
                          <Image
                            src={firstImg.url}
                            alt={firstImg.alt || item.name}
                            fill
                            unoptimized={/^https?:\/\//i.test(firstImg.url)}
                            referrerPolicy="no-referrer"
                            sizes="180px"
                            className="object-contain p-2 transition-transform duration-200 group-hover:scale-[1.04]"
                          />
                        ) : (
                          <div className="flex h-full items-center justify-center text-muted-foreground">
                            <Package className="h-8 w-8" aria-hidden="true" />
                          </div>
                        )}
                      </Link>
                      <div className="flex flex-1 flex-col justify-between gap-3">
                        <div>
                          <p className="text-xs font-medium text-brand-primary">
                            {item.categoryName}
                          </p>
                          <h2 className="mt-0.5 text-lg font-semibold text-foreground">
                            <Link
                              href={`/products/${encodeURIComponent(item.slug)}`}
                              className="hover:text-brand-primary"
                            >
                              {item.name}
                            </Link>
                          </h2>
                          <p className="mt-1 text-sm text-muted-foreground">
                            {item.shortDescription}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-3">
                          <span className="tabular-nums text-sm font-semibold text-foreground">
                            {item.publicPriceInr ? formatINR(item.publicPriceInr) : "Request Quote"}
                          </span>
                          <div className="flex items-center gap-2">
                            <Link href={`/products/${encodeURIComponent(item.slug)}`}>
                              <Button variant="outline" size="sm">
                                View Product
                              </Button>
                            </Link>
                            <Link href={`/business?product=${encodeURIComponent(item.slug)}`}>
                              <Button size="sm">Enquire Now</Button>
                            </Link>
                          </div>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Pagination */}
            {(page > 1 || hasNextPage) && (
              <div className="flex items-center justify-between border-t border-border pt-5 text-sm">
                {page > 1 ? (
                  <Link
                    href={buildUrl({ page: page - 1 })}
                    className="inline-flex items-center gap-1.5 font-medium text-brand-primary hover:underline"
                  >
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Previous Page</span>
                  </Link>
                ) : (
                  <span />
                )}
                <span className="text-xs text-muted-foreground">Page {page}</span>
                {hasNextPage ? (
                  <Link
                    href={buildUrl({ page: page + 1 })}
                    className="inline-flex items-center gap-1.5 font-medium text-brand-primary hover:underline"
                  >
                    <span>Next Page</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Link>
                ) : (
                  <span />
                )}
              </div>
            )}
          </div>
        </div>

        {/* Wholesale CTA */}
        <section className="rounded-[var(--radius-xl)] bg-brand-deep px-6 py-8 text-white sm:flex sm:items-center sm:justify-between sm:px-8">
          <div>
            <h2 className="text-xl font-bold">Need Bulk or Custom Packaging?</h2>
            <p className="mt-1 text-sm text-emerald-100/85">
              Submit your product specifications and estimated quantities for a wholesale quotation.
            </p>
          </div>
          <div className="mt-4 flex flex-wrap gap-3 sm:mt-0">
            <Link href="/business">
              <Button className="bg-white text-brand-deep hover:bg-emerald-50">
                Get Wholesale Quote
              </Button>
            </Link>
          </div>
        </section>
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Product filters"
        >
          <div className="flex h-full w-full max-w-xs flex-col justify-between bg-surface p-5 shadow-xl">
            <div className="space-y-5 overflow-y-auto">
              <div className="flex items-center justify-between border-b border-border pb-3">
                <h2 className="text-base font-semibold text-foreground">Filter Products</h2>
                <button
                  type="button"
                  aria-label="Close filters"
                  onClick={() => setMobileFiltersOpen(false)}
                  className="rounded-md p-1.5 text-muted-foreground hover:bg-muted-surface"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </div>
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                  Category
                </h3>
                <div className="mt-2 space-y-1">
                  <Link
                    href={buildUrl({ category: null, page: 1 })}
                    onClick={() => setMobileFiltersOpen(false)}
                    className={cn(
                      "block rounded-md px-3 py-2 text-sm",
                      !selectedCategory
                        ? "bg-brand-light-green font-semibold text-brand-primary"
                        : "text-foreground"
                    )}
                  >
                    All Products
                  </Link>
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      href={buildUrl({ category: cat.slug, page: 1 })}
                      onClick={() => setMobileFiltersOpen(false)}
                      className={cn(
                        "block rounded-md px-3 py-2 text-sm",
                        selectedCategory === cat.slug
                          ? "bg-brand-light-green font-semibold text-brand-primary"
                          : "text-foreground"
                      )}
                    >
                      {cat.name}
                    </Link>
                  ))}
                </div>
              </div>
            </div>
            <div className="border-t border-border pt-4">
              <Link href="/products" onClick={() => setMobileFiltersOpen(false)}>
                <Button variant="outline" fullWidth>
                  Reset Filters
                </Button>
              </Link>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
