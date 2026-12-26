"use client";

import {
  ArrowLeft,
  ArrowRight,
  Bell,
  Building2,
  Check,
  CheckCircle2,
  ChevronRight,
  Download,
  ExternalLink,
  Factory,
  Headphones,
  Heart,
  LayoutGrid,
  Leaf,
  List,
  Menu,
  Package,
  Printer,
  Search,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  Sparkles,
  Store,
  Truck,
  Users,
  Utensils,
  X,
  Zap,
} from "lucide-react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useRef, useState, useSyncExternalStore } from "react";
import { QuickLoginModal } from "@/components/auth/QuickLoginModal";
import { useCustomerCart } from "@/components/customer/CustomerCartContext";
import { EmptyState } from "@/components/feedback/Feedback";
import { Breadcrumbs } from "@/components/navigation/Navigation";
import {
  MarketplaceHeroCarousel,
  MarketplaceHeroPromoStack,
} from "@/components/public/MarketplaceHeroCarousel";
import { usePwaInstall } from "@/components/pwa/PwaInstallProvider";
import { ProductImage } from "@/components/shared/ProductImage";
import { Button } from "@/components/ui/Button";
import { cn, formatINR } from "@/lib/utils";
import type {
  PublicCategorySummary,
  PublicProductSummary,
} from "@/modules/commerce/public-catalogue";
import type { ProductSortOption } from "@/validations/public";

const SORT_LABELS: Record<ProductSortOption, string> = {
  recommended: "Recommended",
  newest: "Newest First",
  name_asc: "Name: A–Z",
  name_desc: "Name: Z–A",
  price_asc: "Price: Low to High",
  price_desc: "Price: High to Low",
};

const BUSINESS_TYPE_CARDS = [
  {
    title: "Restaurants & Cafés",
    desc: "Food serving & takeaway packaging",
    href: "/business",
    image: "/images/landing/hero-packaging.jpg",
    icon: Utensils,
  },
  {
    title: "Caterers & Events",
    desc: "Bulk packaging for events & parties",
    href: "/business",
    image: "/images/landing/manufacturing-process.jpg",
    icon: Sparkles,
  },
  {
    title: "Retail Shopkeepers",
    desc: "Stock for daily retail & reselling",
    href: "/products",
    image: "/images/landing/hero-packaging.jpg",
    icon: Store,
  },
  {
    title: "Distributors & Wholesalers",
    desc: "Large volume & recurring supply",
    href: "/distributors",
    image: "/images/landing/manufacturing-process.jpg",
    icon: Users,
  },
] as const;

const SERVICE_HIGHLIGHTS = [
  { icon: Truck, title: "Dispatch Support", desc: "Scheduled factory dispatch" },
  { icon: ShieldCheck, title: "Secure Payments", desc: "Powered by Razorpay" },
  { icon: Factory, title: "Factory Direct", desc: "Packntry catalogue supply" },
  { icon: Leaf, title: "Paper Packaging", desc: "Disposable foodservice range" },
  { icon: Headphones, title: "Business Support", desc: "Bulk & custom enquiries" },
] as const;

interface ProductCatalogueClientProps {
  categories: PublicCategorySummary[];
  items: PublicProductSummary[];
  newArrivals?: PublicProductSummary[];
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

function MarketplaceProductCard({
  item,
  onRequireLogin,
  onWishlistNotice,
}: {
  item: PublicProductSummary;
  onRequireLogin: (productName: string) => void;
  onWishlistNotice: (msg: string) => void;
}) {
  const router = useRouter();
  const { addItem } = useCustomerCart();
  const [added, setAdded] = useState(false);
  const [buying, setBuying] = useState(false);
  const [saved, setSaved] = useState(false);

  const firstImg = item.images[0];
  const numericPrice = Number(item.publicPriceInr ?? 0);
  const hasPrice = Number.isFinite(numericPrice) && numericPrice > 0;

  function addCurrent() {
    if (!hasPrice) return;
    addItem(
      {
        productId: item.id,
        slug: item.slug,
        name: item.name,
        priceInr: numericPrice,
        imageUrl: firstImg?.url ?? null,
      },
      1
    );
  }

  function handleAddToCart() {
    addCurrent();
    setAdded(true);
    setTimeout(() => setAdded(false), 1500);
  }

  async function handleBuyNow() {
    if (!hasPrice) {
      router.push(`/products/${encodeURIComponent(item.slug)}`);
      return;
    }
    addCurrent();
    setBuying(true);
    try {
      const res = await fetch("/api/customer/profile", { cache: "no-store" });
      if (res.ok) {
        router.push("/customer/checkout");
        return;
      }
      onRequireLogin(item.name);
    } catch {
      onRequireLogin(item.name);
    } finally {
      setBuying(false);
    }
  }

  async function handleWishlist() {
    try {
      const res = await fetch("/api/customer/wishlist", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ productId: item.id }),
      });
      if (res.status === 401 || res.status === 403) {
        onWishlistNotice("Sign in to save products to your wishlist.");
        return;
      }
      const json = (await res.json().catch(() => ({}))) as { data?: { saved?: boolean } };
      if (res.ok) {
        setSaved(Boolean(json.data?.saved));
      }
    } catch {
      onWishlistNotice("Unable to update wishlist right now.");
    }
  }

  return (
    <article className="group relative flex h-full flex-col overflow-hidden rounded-lg border border-[#E2E8E5] bg-white transition-[border-color,box-shadow] duration-200 hover:border-[#075532] hover:shadow-md">
      <button
        type="button"
        onClick={handleWishlist}
        aria-label={saved ? `Remove ${item.name} from wishlist` : `Save ${item.name} to wishlist`}
        className="absolute right-2 top-2 z-10 inline-flex h-7 w-7 items-center justify-center rounded-full border border-[#E2E8E5] bg-white/95 text-[#667085] shadow-xs transition-colors hover:text-rose-600"
      >
        <Heart className={cn("h-3.5 w-3.5", saved && "fill-rose-600 text-rose-600")} />
      </button>

      <Link
        href={`/products/${encodeURIComponent(item.slug)}`}
        className="relative aspect-square w-full overflow-hidden bg-white sm:aspect-[4/3]"
      >
        <ProductImage
          src={firstImg?.url}
          alt={firstImg?.alt || item.name}
          sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 240px"
          className="object-contain p-2.5 transition-transform duration-200 group-hover:scale-[1.03]"
        />
      </Link>

      <div className="flex flex-1 flex-col justify-between p-3">
        <div>
          <p className="truncate text-[10px] font-semibold uppercase tracking-wide text-[#075532]">
            {item.categoryName}
          </p>
          <h3 className="mt-0.5 line-clamp-2 text-xs font-semibold leading-snug text-[#101828] sm:text-[13px]">
            <Link
              href={`/products/${encodeURIComponent(item.slug)}`}
              className="hover:text-[#075532]"
            >
              {item.name}
            </Link>
          </h3>
          {item.variants.length > 0 && (
            <p className="mt-1 truncate text-[11px] text-[#667085]">
              {item.variants.slice(0, 3).join(" • ")}
            </p>
          )}
        </div>

        <div className="mt-2.5 space-y-2 border-t border-[#E2E8E5] pt-2.5">
          <div className="flex items-baseline justify-between gap-1.5">
            {hasPrice ? (
              <span className="tabular-nums text-sm font-bold text-[#101828]">
                {formatINR(numericPrice.toFixed(2))}
              </span>
            ) : (
              <span className="text-[11px] font-semibold text-[#667085]">Quote on enquiry</span>
            )}
            <Link
              href={`/products/${encodeURIComponent(item.slug)}`}
              className="text-[11px] font-medium text-[#075532] hover:underline"
            >
              Details
            </Link>
          </div>

          {hasPrice ? (
            <div className="grid grid-cols-2 gap-1.5">
              <button
                type="button"
                onClick={handleAddToCart}
                className="inline-flex h-8 items-center justify-center gap-1 rounded-md border border-[#075532] bg-white px-2 text-[11px] font-semibold text-[#075532] transition-colors hover:bg-[#E8F5EC]"
              >
                {added ? (
                  <>
                    <Check className="h-3 w-3" aria-hidden="true" />
                    <span>Added</span>
                  </>
                ) : (
                  <>
                    <ShoppingCart className="h-3 w-3" aria-hidden="true" />
                    <span>Add</span>
                  </>
                )}
              </button>
              <button
                type="button"
                disabled={buying}
                onClick={handleBuyNow}
                className="inline-flex h-8 items-center justify-center gap-1 rounded-md bg-[#075532] px-2 text-[11px] font-semibold text-white transition-colors hover:bg-[#043B25] disabled:opacity-70"
              >
                <Zap className="h-3 w-3" aria-hidden="true" />
                <span>{buying ? "..." : "Buy"}</span>
              </button>
            </div>
          ) : (
            <Link
              href="/business"
              className="inline-flex h-8 w-full items-center justify-center rounded-md bg-[#075532] px-2 text-[11px] font-semibold text-white hover:bg-[#043B25]"
            >
              Request Quote
            </Link>
          )}
        </div>
      </div>
    </article>
  );
}

export function ProductCatalogueClient({
  categories,
  items,
  newArrivals = [],
  hasNextPage,
  page,
  selectedCategory,
  selectedSearch = "",
  selectedMaterial = "",
  selectedSort,
}: ProductCatalogueClientProps) {
  const router = useRouter();
  const { canInstall, outcome, triggerInstall } = usePwaInstall();
  const [searchInput, setSearchInput] = useState(selectedSearch);
  const viewMode = useSyncExternalStore(
    subscribeCatalogueView,
    getCatalogueViewSnapshot,
    getCatalogueViewServerSnapshot
  );
  const [mobileFiltersOpen, setMobileFiltersOpen] = useState(false);
  const [quickLoginProduct, setQuickLoginProduct] = useState<string | null>(null);
  const [wishlistNotice, setWishlistNotice] = useState<string | null>(null);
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
  const isUnfilteredLanding = activeFilterCount === 0 && page === 1;

  const wholesaleItems = items
    .filter(
      (p) =>
        Boolean(p.packagingInfo) ||
        p.shortDescription.toLowerCase().includes("bulk") ||
        p.shortDescription.toLowerCase().includes("pack") ||
        p.shortDescription.toLowerCase().includes("carton")
    )
    .slice(0, 3);

  const displayedNewArrivals = (newArrivals.length > 0 ? newArrivals : items).slice(0, 6);

  async function handleInstallClick() {
    if (canInstall) {
      await triggerInstall();
    } else {
      router.push("/download");
    }
  }

  return (
    <div className="bg-[#F6F8F7] text-[#101828]">
      {/* Compact Dark Green Category Navigation Bar */}
      <nav aria-label="Marketplace categories" className="bg-[#075532] text-white">
        <div className="mx-auto flex h-11 max-w-[1440px] items-center gap-1 overflow-x-auto px-3 sm:px-6">
          <button
            type="button"
            onClick={() => {
              const el = document.getElementById("products-catalogue-grid");
              el?.scrollIntoView({ behavior: "smooth" });
            }}
            className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-[#043B25] px-3 text-xs font-semibold whitespace-nowrap text-white hover:bg-[#032d1c]"
          >
            <Menu className="h-3.5 w-3.5" aria-hidden="true" />
            <span>All Categories</span>
          </button>

          {categories.slice(0, 7).map((cat) => {
            const active = selectedCategory === cat.slug;
            return (
              <Link
                key={cat.id}
                href={buildUrl({ category: cat.slug, page: 1 })}
                className={cn(
                  "inline-flex h-8 shrink-0 items-center rounded-md px-3 text-xs font-medium whitespace-nowrap transition-colors",
                  active
                    ? "bg-white text-[#075532]"
                    : "text-emerald-50 hover:bg-[#043B25]/80 hover:text-white"
                )}
              >
                {cat.name}
              </Link>
            );
          })}

          <Link
            href="/business"
            className="inline-flex h-8 shrink-0 items-center rounded-md px-3 text-xs font-medium whitespace-nowrap text-emerald-50 hover:bg-[#043B25]/80 hover:text-white"
          >
            Bulk Order
          </Link>

          <a
            href="https://vyapar.sbci.online/"
            target="_blank"
            rel="noopener noreferrer"
            className="ml-auto inline-flex h-7 shrink-0 items-center gap-1 rounded-md border border-emerald-400/50 bg-[#043B25] px-2.5 text-[11px] font-semibold whitespace-nowrap text-white hover:bg-emerald-900"
          >
            <span>Mera Vyapar</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>
      </nav>

      <div className="mx-auto max-w-[1440px] space-y-6 px-3 py-5 sm:px-6">
        {/* 3-Column Promotional Hero Section (unfiltered marketplace view) */}
        {isUnfilteredLanding && (
          <>
            <section className="grid grid-cols-1 gap-3 lg:grid-cols-12">
              {/* Left Category Sidebar (~16%) */}
              <aside className="hidden rounded-lg border border-[#E2E8E5] bg-white lg:col-span-2 lg:block">
                <div className="border-b border-[#E2E8E5] px-3 py-2.5 text-xs font-bold uppercase tracking-wide text-[#101828]">
                  Categories
                </div>
                <ul className="divide-y divide-[#F1F5F9]">
                  <li>
                    <Link
                      href="/products"
                      className="flex items-center justify-between gap-2 px-3 py-2 text-xs font-semibold text-[#075532] hover:bg-[#E8F5EC]/60"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <Package className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                        <span className="truncate">All Products</span>
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-60" />
                    </Link>
                  </li>
                  {categories.slice(0, 10).map((cat) => (
                    <li key={cat.id}>
                      <Link
                        href={buildUrl({ category: cat.slug, page: 1 })}
                        className="flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium text-[#344054] transition-colors hover:bg-[#E8F5EC]/60 hover:text-[#075532]"
                      >
                        <span className="flex min-w-0 items-center gap-2">
                          <Package className="h-3.5 w-3.5 shrink-0 text-[#075532]/75" />
                          <span className="truncate">{cat.name}</span>
                        </span>
                        <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-50" />
                      </Link>
                    </li>
                  ))}
                  <li>
                    <Link
                      href="/business"
                      className="flex items-center justify-between gap-2 px-3 py-2 text-xs font-medium text-[#344054] hover:bg-[#E8F5EC]/60 hover:text-[#075532]"
                    >
                      <span className="flex min-w-0 items-center gap-2">
                        <Building2 className="h-3.5 w-3.5 shrink-0 text-[#075532]/75" />
                        <span className="truncate">Wholesale Deals</span>
                      </span>
                      <ChevronRight className="h-3.5 w-3.5 shrink-0 opacity-50" />
                    </Link>
                  </li>
                </ul>
              </aside>

              {/* Center Hero Banner (~64%) */}
              <div className="lg:col-span-7">
                <MarketplaceHeroCarousel />
              </div>

              {/* Right Promo Stack (~20%) */}
              <div className="lg:col-span-3">
                <MarketplaceHeroPromoStack />
              </div>
            </section>

            {/* Compact Service Highlights Strip */}
            <section
              aria-label="Marketplace highlights"
              className="grid grid-cols-2 gap-3 rounded-lg border border-[#E2E8E5] bg-white px-4 py-3.5 sm:grid-cols-3 lg:grid-cols-5"
            >
              {SERVICE_HIGHLIGHTS.map((item) => {
                const Icon = item.icon;
                return (
                  <div key={item.title} className="flex items-center gap-2.5">
                    <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#E8F5EC] text-[#075532]">
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <p className="truncate text-xs font-bold text-[#101828]">{item.title}</p>
                      <p className="truncate text-[11px] text-[#667085]">{item.desc}</p>
                    </div>
                  </div>
                );
              })}
            </section>

            {/* Shop by Category */}
            {categories.length > 0 && (
              <section className="rounded-lg border border-[#E2E8E5] bg-white p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="h-5 w-1 rounded-full bg-[#075532]" aria-hidden="true" />
                    <h2 className="font-heading text-base font-bold text-[#101828] sm:text-lg">
                      Shop by Category
                    </h2>
                  </div>
                  <Link
                    href="/products"
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#075532] hover:underline"
                  >
                    <span>View All Categories</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-4 md:grid-cols-6 lg:grid-cols-8">
                  {categories.slice(0, 10).map((cat) => (
                    <Link
                      key={cat.id}
                      href={buildUrl({ category: cat.slug, page: 1 })}
                      className="group flex flex-col items-center gap-2 rounded-lg border border-[#E2E8E5] bg-[#F6F8F7] p-3 text-center transition-colors hover:border-[#075532] hover:bg-[#E8F5EC]/60"
                    >
                      <span className="inline-flex h-11 w-11 items-center justify-center rounded-lg bg-white text-[#075532] shadow-xs transition-transform group-hover:scale-105">
                        <Package className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <span className="line-clamp-2 text-xs font-semibold text-[#101828]">
                        {cat.name}
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}
          </>
        )}

        {/* Breadcrumbs when filtered */}
        {!isUnfilteredLanding && (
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
        )}

        {/* Main Products / Catalogue Browsing Section */}
        <section
          id="products-catalogue-grid"
          className="rounded-lg border border-[#E2E8E5] bg-white p-4 sm:p-5"
        >
          <div className="flex flex-col gap-3 border-b border-[#E2E8E5] pb-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-2.5">
              <div className="flex items-center gap-2">
                <span className="h-5 w-1 rounded-full bg-[#075532]" aria-hidden="true" />
                <h2 className="font-heading text-lg font-bold text-[#101828] sm:text-xl">
                  {activeCategoryObj ? activeCategoryObj.name : "Featured Products"}
                </h2>
              </div>

              <div className="hidden flex-wrap items-center gap-1.5 sm:flex">
                <Link
                  href={buildUrl({ sort: "recommended", page: 1 })}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                    selectedSort === "recommended"
                      ? "bg-[#075532] text-white"
                      : "border border-[#E2E8E5] bg-white text-[#344054] hover:border-[#075532]"
                  )}
                >
                  All
                </Link>
                <Link
                  href={buildUrl({ sort: "newest", page: 1 })}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                    selectedSort === "newest"
                      ? "bg-[#075532] text-white"
                      : "border border-[#E2E8E5] bg-white text-[#344054] hover:border-[#075532]"
                  )}
                >
                  New Arrivals
                </Link>
                <Link
                  href={buildUrl({ sort: "price_asc", page: 1 })}
                  className={cn(
                    "rounded-full px-3 py-1 text-xs font-semibold transition-colors",
                    selectedSort === "price_asc"
                      ? "bg-[#075532] text-white"
                      : "border border-[#E2E8E5] bg-white text-[#344054] hover:border-[#075532]"
                  )}
                >
                  Price: Low–High
                </Link>
              </div>
            </div>

            {/* Search, Sort & View Controls */}
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative flex-1 sm:w-64 sm:flex-initial">
                <Search
                  className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#667085]"
                  aria-hidden="true"
                />
                <input
                  type="search"
                  value={searchInput}
                  onChange={(e) => handleSearchChange(e.target.value)}
                  placeholder="Search products..."
                  aria-label="Search products"
                  className="h-9 w-full rounded-md border border-[#E2E8E5] bg-[#F6F8F7] pl-9 pr-3 text-xs text-[#101828] focus:border-[#075532] focus:bg-white focus:outline-none"
                />
              </div>

              <select
                aria-label="Sort products"
                value={selectedSort}
                onChange={(e) =>
                  router.push(buildUrl({ sort: e.target.value as ProductSortOption, page: 1 }))
                }
                className="h-9 rounded-md border border-[#E2E8E5] bg-white px-2.5 text-xs font-medium text-[#101828] focus:border-[#075532] focus:outline-none"
              >
                {(Object.keys(SORT_LABELS) as ProductSortOption[]).map((key) => (
                  <option key={key} value={key}>
                    {SORT_LABELS[key]}
                  </option>
                ))}
              </select>

              <button
                type="button"
                onClick={() => setMobileFiltersOpen(true)}
                className="inline-flex h-9 items-center gap-1.5 rounded-md border border-[#E2E8E5] bg-white px-3 text-xs font-semibold text-[#101828] lg:hidden"
              >
                <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Filters{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}</span>
              </button>

              <div className="hidden items-center rounded-md border border-[#E2E8E5] bg-white p-0.5 sm:inline-flex">
                <button
                  type="button"
                  onClick={() => updateViewMode("grid")}
                  aria-label="Grid view"
                  className={cn(
                    "inline-flex h-7 w-7 items-center justify-center rounded-sm",
                    viewMode === "grid" ? "bg-[#075532] text-white" : "text-[#667085]"
                  )}
                >
                  <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  onClick={() => updateViewMode("list")}
                  aria-label="List view"
                  className={cn(
                    "inline-flex h-7 w-7 items-center justify-center rounded-sm",
                    viewMode === "list" ? "bg-[#075532] text-white" : "text-[#667085]"
                  )}
                >
                  <List className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </div>
            </div>
          </div>

          {wishlistNotice && (
            <div className="mt-3 flex items-center justify-between gap-3 rounded-md border border-[#E2E8E5] bg-[#E8F5EC] px-3 py-2 text-xs text-[#075532]">
              <span>{wishlistNotice}</span>
              <div className="flex items-center gap-3">
                <Link href="/customer/login" className="font-semibold underline">
                  Login
                </Link>
                <button
                  type="button"
                  aria-label="Dismiss notice"
                  onClick={() => setWishlistNotice(null)}
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          )}

          {/* Active Filters Chips */}
          {activeFilterCount > 0 && (
            <div className="mt-3 flex flex-wrap items-center gap-2 text-xs">
              {selectedCategory && (
                <Link
                  href={buildUrl({ category: null, page: 1 })}
                  className="inline-flex items-center gap-1 rounded-full bg-[#E8F5EC] px-2.5 py-1 font-medium text-[#075532]"
                >
                  <span>{activeCategoryObj?.name ?? selectedCategory}</span>
                  <X className="h-3 w-3" />
                </Link>
              )}
              {selectedMaterial && (
                <Link
                  href={buildUrl({ material: null, page: 1 })}
                  className="inline-flex items-center gap-1 rounded-full bg-[#E8F5EC] px-2.5 py-1 font-medium text-[#075532]"
                >
                  <span>Material: {selectedMaterial}</span>
                  <X className="h-3 w-3" />
                </Link>
              )}
              {selectedSearch && (
                <Link
                  href={buildUrl({ search: null, page: 1 })}
                  className="inline-flex items-center gap-1 rounded-full bg-[#E8F5EC] px-2.5 py-1 font-medium text-[#075532]"
                >
                  <span>&ldquo;{selectedSearch}&rdquo;</span>
                  <X className="h-3 w-3" />
                </Link>
              )}
              <Link href="/products" className="font-semibold text-[#667085] hover:underline">
                Clear all
              </Link>
            </div>
          )}

          {/* Product Grid / List */}
          <div className="mt-5">
            {items.length === 0 ? (
              <EmptyState
                icon={<Package className="h-8 w-8" aria-hidden="true" />}
                title="No Published Products Found"
                description={
                  activeFilterCount > 0
                    ? "Try clearing your active search or category filters."
                    : "Published products added through the Factory Portal will appear here automatically."
                }
                action={
                  <Link href={activeFilterCount > 0 ? "/products" : "/business"}>
                    <Button>
                      {activeFilterCount > 0 ? "Clear Filters" : "Request Bulk Quote"}
                    </Button>
                  </Link>
                }
              />
            ) : viewMode === "grid" ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6">
                {items.map((item) => (
                  <MarketplaceProductCard
                    key={item.id}
                    item={item}
                    onRequireLogin={(name) => setQuickLoginProduct(name)}
                    onWishlistNotice={(msg) => setWishlistNotice(msg)}
                  />
                ))}
              </div>
            ) : (
              <div className="space-y-3">
                {items.map((item) => {
                  const firstImg = item.images[0];
                  return (
                    <article
                      key={item.id}
                      className="flex flex-col gap-4 rounded-lg border border-[#E2E8E5] bg-white p-3.5 transition-colors hover:border-[#075532] sm:flex-row sm:items-center"
                    >
                      <Link
                        href={`/products/${encodeURIComponent(item.slug)}`}
                        className="relative aspect-square w-full shrink-0 overflow-hidden rounded-md bg-white sm:aspect-[4/3] sm:w-40"
                      >
                        <ProductImage
                          src={firstImg?.url}
                          alt={firstImg?.alt || item.name}
                          sizes="160px"
                          className="object-contain p-2"
                        />
                      </Link>
                      <div className="flex flex-1 flex-col justify-between gap-2">
                        <div>
                          <p className="text-[11px] font-semibold uppercase text-[#075532]">
                            {item.categoryName}
                          </p>
                          <h3 className="text-base font-semibold text-[#101828]">
                            <Link
                              href={`/products/${encodeURIComponent(item.slug)}`}
                              className="hover:text-[#075532]"
                            >
                              {item.name}
                            </Link>
                          </h3>
                          <p className="mt-1 line-clamp-2 text-xs text-[#667085]">
                            {item.shortDescription}
                          </p>
                        </div>
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <span className="tabular-nums text-sm font-bold text-[#101828]">
                            {item.publicPriceInr ? formatINR(item.publicPriceInr) : "Request Quote"}
                          </span>
                          <Link
                            href={`/products/${encodeURIComponent(item.slug)}`}
                            className="inline-flex h-8 items-center gap-1 rounded-md bg-[#075532] px-3 text-xs font-semibold text-white hover:bg-[#043B25]"
                          >
                            <span>View Product</span>
                            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                          </Link>
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>

          {/* Pagination */}
          {(page > 1 || hasNextPage) && (
            <div className="mt-6 flex items-center justify-between border-t border-[#E2E8E5] pt-4">
              {page > 1 ? (
                <Link href={buildUrl({ page: page - 1 })}>
                  <Button variant="outline" size="sm" className="gap-1.5">
                    <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                    <span>Previous</span>
                  </Button>
                </Link>
              ) : (
                <span />
              )}
              <span className="text-xs font-medium text-[#667085]">Page {page}</span>
              {hasNextPage ? (
                <Link href={buildUrl({ page: page + 1 })}>
                  <Button variant="outline" size="sm" className="gap-1.5">
                    <span>Next</span>
                    <ArrowRight className="h-4 w-4" aria-hidden="true" />
                  </Button>
                </Link>
              ) : (
                <span />
              )}
            </div>
          )}
        </section>

        {/* Below-the-fold Marketplace Sections (unfiltered browsing view) */}
        {isUnfilteredLanding && (
          <>
            {/* Wholesale & Bulk Deals Banner */}
            <section className="overflow-hidden rounded-lg border border-[#E2E8E5] bg-[#E8F5EC]">
              <div className="grid grid-cols-1 items-center gap-5 p-5 lg:grid-cols-12">
                <div className="space-y-2 lg:col-span-5">
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-[#075532]">
                    <Package className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>Wholesale &amp; Bulk Deals</span>
                  </span>
                  <h2 className="font-heading text-xl font-extrabold text-[#101828] sm:text-2xl">
                    Buy in cartons, get factory pricing
                  </h2>
                  <p className="text-xs leading-relaxed text-[#475467] sm:text-sm">
                    Ideal for retailers, distributors, restaurants, caterers &amp; event suppliers.
                  </p>
                  <ul className="grid grid-cols-2 gap-1.5 pt-1 text-xs font-medium text-[#064529]">
                    {[
                      "Factory Direct Supply",
                      "Volume Quotations",
                      "Custom Packaging",
                      "GST Billing Support",
                    ].map((point) => (
                      <li key={point} className="inline-flex items-center gap-1.5">
                        <CheckCircle2 className="h-3.5 w-3.5 text-[#075532]" aria-hidden="true" />
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="flex flex-col gap-3 lg:col-span-7">
                  {wholesaleItems.length > 0 && (
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                      {wholesaleItems.map((p) => (
                        <Link
                          key={p.id}
                          href={`/products/${encodeURIComponent(p.slug)}`}
                          className="flex items-center gap-3 rounded-lg border border-[#E2E8E5] bg-white p-2.5 transition-colors hover:border-[#075532]"
                        >
                          <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-md bg-white">
                            <ProductImage
                              src={p.images[0]?.url}
                              alt={p.images[0]?.alt || p.name}
                              sizes="56px"
                              className="object-contain p-1"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="line-clamp-1 text-xs font-semibold text-[#101828]">
                              {p.name}
                            </p>
                            <p className="text-xs font-bold text-[#075532]">
                              {p.publicPriceInr ? formatINR(p.publicPriceInr) : "On Quote"}
                            </p>
                          </div>
                        </Link>
                      ))}
                    </div>
                  )}
                  <div className="flex justify-start lg:justify-end">
                    <Link
                      href="/business"
                      className="inline-flex h-9 items-center gap-1.5 rounded-md bg-[#075532] px-4 text-xs font-semibold text-white hover:bg-[#043B25]"
                    >
                      <span>Explore Wholesale</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </div>
            </section>

            {/* New Arrivals Compact Strip */}
            {displayedNewArrivals.length > 0 && (
              <section className="rounded-lg border border-[#E2E8E5] bg-white p-4 sm:p-5">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="h-5 w-1 rounded-full bg-[#075532]" aria-hidden="true" />
                    <h2 className="font-heading text-base font-bold text-[#101828] sm:text-lg">
                      New Arrivals
                    </h2>
                  </div>
                  <Link
                    href={buildUrl({ sort: "newest", page: 1 })}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#075532] hover:underline"
                  >
                    <span>View All</span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                </div>

                <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {displayedNewArrivals.map((p) => (
                    <Link
                      key={p.id}
                      href={`/products/${encodeURIComponent(p.slug)}`}
                      className="flex items-center gap-3 rounded-lg border border-[#E2E8E5] bg-[#F6F8F7] p-2.5 transition-colors hover:border-[#075532] hover:bg-white"
                    >
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-md bg-white">
                        <ProductImage
                          src={p.images[0]?.url}
                          alt={p.images[0]?.alt || p.name}
                          sizes="64px"
                          className="object-contain p-1"
                        />
                      </div>
                      <div className="min-w-0 flex-1">
                        <p className="line-clamp-1 text-xs font-semibold text-[#101828] sm:text-sm">
                          {p.name}
                        </p>
                        <p className="mt-0.5 text-xs font-bold text-[#075532]">
                          {p.publicPriceInr ? formatINR(p.publicPriceInr) : "Request Quote"}
                        </p>
                      </div>
                      <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md border border-[#075532]/30 bg-white text-[#075532]">
                        <ShoppingCart className="h-3.5 w-3.5" aria-hidden="true" />
                      </span>
                    </Link>
                  ))}
                </div>
              </section>
            )}

            {/* Shop by Business Type */}
            <section className="rounded-lg border border-[#E2E8E5] bg-white p-4 sm:p-5">
              <div className="flex items-center gap-2">
                <span className="h-5 w-1 rounded-full bg-[#075532]" aria-hidden="true" />
                <h2 className="font-heading text-base font-bold text-[#101828] sm:text-lg">
                  Shop by Business Type
                </h2>
              </div>

              <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {BUSINESS_TYPE_CARDS.map((card) => {
                  const Icon = card.icon;
                  return (
                    <Link
                      key={card.title}
                      href={card.href}
                      className="group overflow-hidden rounded-lg border border-[#E2E8E5] bg-white transition-[border-color,box-shadow] hover:border-[#075532] hover:shadow-md"
                    >
                      <div className="relative aspect-[16/9] w-full overflow-hidden bg-[#F6F8F7]">
                        <Image
                          src={card.image}
                          alt={card.title}
                          fill
                          sizes="(max-width: 640px) 100vw, 25vw"
                          className="object-cover transition-transform duration-300 group-hover:scale-105"
                        />
                      </div>
                      <div className="flex items-center gap-3 p-3.5">
                        <span className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-md bg-[#E8F5EC] text-[#075532]">
                          <Icon className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <div className="min-w-0">
                          <h3 className="truncate text-sm font-bold text-[#101828]">
                            {card.title}
                          </h3>
                          <p className="truncate text-[11px] text-[#667085]">{card.desc} →</p>
                        </div>
                      </div>
                    </Link>
                  );
                })}
              </div>
            </section>

            {/* Custom Printed Packaging Banner */}
            <section className="overflow-hidden rounded-lg border border-[#E2E8E5] bg-[#E8F5EC]">
              <div className="flex flex-col items-start justify-between gap-5 p-5 md:flex-row md:items-center md:p-6">
                <div className="space-y-2">
                  <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wide text-[#075532]">
                    <Printer className="h-4 w-4" aria-hidden="true" />
                    <span>Custom Branding</span>
                  </div>
                  <h2 className="font-heading text-xl font-extrabold text-[#101828] sm:text-2xl">
                    Custom Printed Packaging for Your Brand
                  </h2>
                  <p className="max-w-xl text-xs text-[#475467] sm:text-sm">
                    Enquire for custom logo printing on paper cups, plates, bowls, boxes and
                    takeaway containers.
                  </p>
                </div>
                <Link
                  href="/contact"
                  className="inline-flex h-10 shrink-0 items-center gap-2 rounded-md bg-[#075532] px-5 text-xs font-semibold text-white hover:bg-[#043B25] sm:text-sm"
                >
                  <span>Get Custom Quote</span>
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Link>
              </div>
            </section>

            {/* PacknTry App Download Banner */}
            <section className="overflow-hidden rounded-lg bg-[#043B25] text-white">
              <div className="flex flex-col items-start justify-between gap-5 p-6 md:flex-row md:items-center">
                <div className="space-y-2">
                  <h2 className="font-heading text-xl font-extrabold sm:text-2xl">
                    Get the PacknTry App
                  </h2>
                  <p className="max-w-lg text-xs text-emerald-100/90 sm:text-sm">
                    Install our Progressive Web App (PWA) for a faster, app-like experience on your
                    phone, tablet, or computer.
                  </p>
                  <div className="flex flex-wrap items-center gap-4 pt-1 text-xs text-emerald-100">
                    <span className="inline-flex items-center gap-1.5">
                      <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Faster Access</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Order Updates</span>
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <Download className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Easy Installation</span>
                    </span>
                  </div>
                </div>
                <div className="flex flex-col items-start gap-1.5 md:items-end">
                  <Button
                    type="button"
                    onClick={handleInstallClick}
                    className="gap-2 bg-white text-[#043B25] hover:bg-emerald-50"
                  >
                    <Download className="h-4 w-4" aria-hidden="true" />
                    <span>
                      {outcome === "installed" ? "App Installed" : "Install PacknTry App"}
                    </span>
                  </Button>
                  <span className="text-[11px] text-emerald-200/80">
                    Works on Android, iOS, Windows, macOS &amp; Linux
                  </span>
                </div>
              </div>
            </section>
          </>
        )}
      </div>

      {/* Mobile Filter Drawer */}
      {mobileFiltersOpen && (
        <div
          className="fixed inset-0 z-50 flex justify-end bg-slate-900/50 lg:hidden"
          role="dialog"
          aria-modal="true"
          aria-label="Filter products"
        >
          <div className="flex h-full w-full max-w-xs flex-col bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E2E8E5] pb-3">
              <h2 className="text-base font-bold text-[#101828]">Filters</h2>
              <button
                type="button"
                aria-label="Close filters"
                onClick={() => setMobileFiltersOpen(false)}
                className="rounded-md p-1 text-[#667085] hover:bg-[#F6F8F7]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex-1 space-y-5 overflow-y-auto">
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#667085]">
                  Categories
                </h3>
                <ul className="mt-2 space-y-1">
                  <li>
                    <Link
                      href={buildUrl({ category: null, page: 1 })}
                      onClick={() => setMobileFiltersOpen(false)}
                      className={cn(
                        "block rounded-md px-3 py-2 text-sm",
                        !selectedCategory
                          ? "bg-[#E8F5EC] font-semibold text-[#075532]"
                          : "text-[#344054]"
                      )}
                    >
                      All Products
                    </Link>
                  </li>
                  {categories.map((cat) => (
                    <li key={cat.id}>
                      <Link
                        href={buildUrl({ category: cat.slug, page: 1 })}
                        onClick={() => setMobileFiltersOpen(false)}
                        className={cn(
                          "block rounded-md px-3 py-2 text-sm",
                          selectedCategory === cat.slug
                            ? "bg-[#E8F5EC] font-semibold text-[#075532]"
                            : "text-[#344054]"
                        )}
                      >
                        {cat.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {availableMaterials.length > 0 && (
                <div>
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#667085]">
                    Material
                  </h3>
                  <ul className="mt-2 space-y-1">
                    {availableMaterials.map((mat) => (
                      <li key={mat}>
                        <Link
                          href={buildUrl({
                            material: selectedMaterial === mat ? null : mat,
                            page: 1,
                          })}
                          onClick={() => setMobileFiltersOpen(false)}
                          className={cn(
                            "block rounded-md px-3 py-2 text-sm",
                            selectedMaterial === mat
                              ? "bg-[#E8F5EC] font-semibold text-[#075532]"
                              : "text-[#344054]"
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
          </div>
        </div>
      )}

      {/* Instant Google Sign-In Popup for Buy Now */}
      <QuickLoginModal
        open={Boolean(quickLoginProduct)}
        onClose={() => setQuickLoginProduct(null)}
        redirectTo="/customer/checkout"
        title="Sign in to complete your order"
        description={
          quickLoginProduct
            ? `Continue with Google to instantly buy ${quickLoginProduct} and view your full order details.`
            : undefined
        }
      />
    </div>
  );
}
