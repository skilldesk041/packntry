"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  Factory,
  Heart,
  LayoutGrid,
  List,
  Package,
  Search,
  ShieldCheck,
  ShoppingCart,
  SlidersHorizontal,
  X,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { QuickLoginModal } from "@/components/auth/QuickLoginModal";
import { useCustomerCart } from "@/components/customer/CustomerCartContext";
import { EmptyState } from "@/components/feedback/Feedback";
import { Breadcrumbs } from "@/components/navigation/Navigation";
import { ProductImage } from "@/components/shared/ProductImage";
import { Button } from "@/components/ui/Button";
import { getClientCustomerSession } from "@/lib/customer-session-client";
import {
  getClientWishlistIds,
  mutateWishlistItem,
  subscribeWishlistIds,
} from "@/lib/wishlist-client";
import { cn, formatINR } from "@/lib/utils";
import type {
  PublicCategorySummary,
  PublicProductSummary,
} from "@/modules/commerce/public-catalogue";
import type { ProductSortOption } from "@/validations/public";

const SORT_OPTIONS: Array<{ value: ProductSortOption; label: string }> = [
  { value: "recommended", label: "Relevance" },
  { value: "price_asc", label: "Price: Low to High" },
  { value: "price_desc", label: "Price: High to Low" },
  { value: "newest", label: "Newest Products" },
  { value: "name_asc", label: "Name: A–Z" },
];

const RECENT_SEARCHES_KEY = "packntry_recent_searches_v1";

const EMPTY_SEARCHES: string[] = [];
const recentSearchListeners = new Set<() => void>();
let cachedRecentRaw: string | null = null;
let cachedRecentList: string[] = EMPTY_SEARCHES;

function readRecentSearches(): string[] {
  if (typeof window === "undefined") return EMPTY_SEARCHES;
  try {
    const raw = window.localStorage.getItem(RECENT_SEARCHES_KEY);
    if (raw === cachedRecentRaw) return cachedRecentList;
    cachedRecentRaw = raw;
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    cachedRecentList = Array.isArray(parsed)
      ? parsed.filter((s): s is string => typeof s === "string" && s.trim().length > 0).slice(0, 6)
      : EMPTY_SEARCHES;
    return cachedRecentList;
  } catch {
    return EMPTY_SEARCHES;
  }
}

function subscribeRecentSearches(cb: () => void): () => void {
  recentSearchListeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === RECENT_SEARCHES_KEY) {
      cachedRecentRaw = null;
      cb();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    recentSearchListeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function saveRecentSearch(q: string) {
  const cleaned = q.trim();
  if (!cleaned || typeof window === "undefined") return;
  try {
    const existing = readRecentSearches().filter(
      (item) => item.toLowerCase() !== cleaned.toLowerCase()
    );
    const next = [cleaned, ...existing].slice(0, 6);
    const serialized = JSON.stringify(next);
    cachedRecentRaw = serialized;
    cachedRecentList = next;
    window.localStorage.setItem(RECENT_SEARCHES_KEY, serialized);
    for (const cb of recentSearchListeners) cb();
  } catch {
    // ignore storage quota errors
  }
}

export interface SearchResultsClientProps {
  query: string;
  categories: PublicCategorySummary[];
  items: PublicProductSummary[];
  totalCount: number;
  hasNextPage: boolean;
  page: number;
  selectedCategory?: string;
  selectedMaterial?: string;
  selectedSize?: string;
  selectedWholesale?: boolean;
  selectedMinPrice?: string;
  selectedMaxPrice?: string;
  selectedSort: ProductSortOption;
  facets: {
    materials: string[];
    sizes: string[];
  };
}

export function SearchResultsClient({
  query,
  categories,
  items,
  totalCount,
  hasNextPage,
  page,
  selectedCategory,
  selectedMaterial,
  selectedSize,
  selectedWholesale = false,
  selectedMinPrice = "",
  selectedMaxPrice = "",
  selectedSort,
  facets,
}: SearchResultsClientProps) {
  const router = useRouter();
  const { addItem, itemCount } = useCustomerCart();

  const [searchInput, setSearchInput] = useState(query);
  const recentSearches = useSyncExternalStore(
    subscribeRecentSearches,
    readRecentSearches,
    () => EMPTY_SEARCHES
  );
  const [viewMode, setViewMode] = useState<"list" | "grid">("list");
  const [filterSheetOpen, setFilterSheetOpen] = useState(false);
  const [variantSheetProduct, setVariantSheetProduct] = useState<PublicProductSummary | null>(null);
  const [selectedVariant, setSelectedVariant] = useState<string>("");
  const [addedId, setAddedId] = useState<string | null>(null);
  const [savedIds, setSavedIds] = useState<Set<string>>(() => new Set());
  const [notice, setNotice] = useState<string | null>(null);
  const [quickLoginProduct, setQuickLoginProduct] = useState<string | null>(null);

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

  // Filter draft state for bottom sheet / sidebar
  const [draftCategory, setDraftCategory] = useState(selectedCategory ?? "");
  const [draftMaterial, setDraftMaterial] = useState(selectedMaterial ?? "");
  const [draftSize, setDraftSize] = useState(selectedSize ?? "");
  const [draftWholesale, setDraftWholesale] = useState(selectedWholesale);
  const [draftMinPrice, setDraftMinPrice] = useState(selectedMinPrice);
  const [draftMaxPrice, setDraftMaxPrice] = useState(selectedMaxPrice);
  const [draftSort, setDraftSort] = useState<ProductSortOption>(selectedSort);

  // Live debounced search suggestions
  const [suggestions, setSuggestions] = useState<PublicProductSummary[]>([]);
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [loadingSuggestions, setLoadingSuggestions] = useState(false);
  const searchBoxRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (query) saveRecentSearch(query);
  }, [query]);

  useEffect(() => {
    const trimmed = searchInput.trim();
    if (!suggestionsOpen || trimmed.length < 2 || trimmed === query) {
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setLoadingSuggestions(true);
      try {
        const res = await fetch(
          `/api/public/products?q=${encodeURIComponent(trimmed)}&page=1&pageSize=6`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const json = (await res.json()) as { items?: PublicProductSummary[] };
        setSuggestions(Array.isArray(json.items) ? json.items : []);
      } catch {
        // aborted or network issue
      } finally {
        setLoadingSuggestions(false);
      }
    }, 350);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchInput, suggestionsOpen, query]);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (searchBoxRef.current && !searchBoxRef.current.contains(e.target as Node)) {
        setSuggestionsOpen(false);
      }
    };
    document.addEventListener("mousedown", onOutside);
    return () => document.removeEventListener("mousedown", onOutside);
  }, []);

  function buildUrl(overrides: {
    q?: string | null;
    category?: string | null;
    material?: string | null;
    size?: string | null;
    wholesale?: boolean;
    minPrice?: string | null;
    maxPrice?: string | null;
    sort?: ProductSortOption;
    page?: number;
  }): string {
    const params = new URLSearchParams();
    const nextQ = overrides.q === undefined ? query : overrides.q;
    const nextCat = overrides.category === undefined ? selectedCategory : overrides.category;
    const nextMat = overrides.material === undefined ? selectedMaterial : overrides.material;
    const nextSize = overrides.size === undefined ? selectedSize : overrides.size;
    const nextWs = overrides.wholesale === undefined ? selectedWholesale : overrides.wholesale;
    const nextMin = overrides.minPrice === undefined ? selectedMinPrice : overrides.minPrice;
    const nextMax = overrides.maxPrice === undefined ? selectedMaxPrice : overrides.maxPrice;
    const nextSort = overrides.sort ?? selectedSort;
    const nextPage = overrides.page ?? 1;

    if (nextQ) params.set("q", nextQ);
    if (nextCat) params.set("category", nextCat);
    if (nextMat) params.set("material", nextMat);
    if (nextSize) params.set("size", nextSize);
    if (nextWs) params.set("wholesale", "1");
    if (nextMin) params.set("minPrice", nextMin);
    if (nextMax) params.set("maxPrice", nextMax);
    if (nextSort && nextSort !== "recommended") params.set("sort", nextSort);
    if (nextPage > 1) params.set("page", String(nextPage));

    const qs = params.toString();
    return qs ? `/search?${qs}` : "/search";
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = searchInput.trim();
    setSuggestionsOpen(false);
    if (cleaned) saveRecentSearch(cleaned);
    router.push(buildUrl({ q: cleaned || null, page: 1 }));
  }

  function openFilterSheet() {
    setDraftCategory(selectedCategory ?? "");
    setDraftMaterial(selectedMaterial ?? "");
    setDraftSize(selectedSize ?? "");
    setDraftWholesale(selectedWholesale);
    setDraftMinPrice(selectedMinPrice);
    setDraftMaxPrice(selectedMaxPrice);
    setDraftSort(selectedSort);
    setFilterSheetOpen(true);
  }

  function applyDraftFilters() {
    setFilterSheetOpen(false);
    router.push(
      buildUrl({
        category: draftCategory || null,
        material: draftMaterial || null,
        size: draftSize || null,
        wholesale: draftWholesale,
        minPrice: draftMinPrice.trim() || null,
        maxPrice: draftMaxPrice.trim() || null,
        sort: draftSort,
        page: 1,
      })
    );
  }

  function addProductToCart(product: PublicProductSummary, variantName?: string) {
    const price = Number(product.publicPriceInr ?? 0);
    if (!Number.isFinite(price) || price <= 0) {
      router.push(`/products/${encodeURIComponent(product.slug)}`);
      return;
    }
    const label =
      variantName && variantName.toLowerCase() !== "default"
        ? `${product.name} (${variantName})`
        : product.name;
    addItem(
      {
        productId: product.id,
        slug: product.slug,
        name: label,
        priceInr: price,
        imageUrl: product.images[0]?.url ?? null,
      },
      1
    );
    setAddedId(product.id);
    window.setTimeout(() => setAddedId((curr) => (curr === product.id ? null : curr)), 1500);
  }

  async function handleBuyNow(product: PublicProductSummary, variantName?: string) {
    addProductToCart(product, variantName);
    try {
      const state = await getClientCustomerSession({ force: true });
      if (state.authenticated) {
        router.push("/customer/checkout");
        return;
      }
      setQuickLoginProduct(product.name);
    } catch {
      setQuickLoginProduct(product.name);
    }
  }

  async function handleToggleWishlist(productId: string) {
    setNotice(null);
    const result = await mutateWishlistItem(productId, "toggle");
    if (result.status === "unauthenticated") {
      const matched = items.find((p) => p.id === productId);
      setQuickLoginProduct(matched?.name ?? "this product");
      return;
    }
    if (result.status === "forbidden" || result.status === "error") {
      setNotice(result.message);
      return;
    }
    setSavedIds((prev) => {
      const next = new Set(prev);
      if (result.saved) next.add(productId);
      else next.delete(productId);
      return next;
    });
  }

  const activeFilterCount =
    (selectedCategory ? 1 : 0) +
    (selectedMaterial ? 1 : 0) +
    (selectedSize ? 1 : 0) +
    (selectedWholesale ? 1 : 0) +
    (selectedMinPrice ? 1 : 0) +
    (selectedMaxPrice ? 1 : 0);

  const activeCategoryName = categories.find((c) => c.slug === selectedCategory)?.name;

  return (
    <div className="min-h-screen bg-[#F6F8F7] text-[#101828]">
      {/* Sticky Mobile Search Header */}
      <div className="sticky top-0 z-30 border-b border-[#E2E8E5] bg-white lg:hidden">
        <div className="flex h-13 items-center justify-between gap-2 px-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => router.back()}
              aria-label="Go back"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#101828] hover:bg-[#F6F8F7]"
            >
              <ArrowLeft className="h-5 w-5" aria-hidden="true" />
            </button>
            <Link href="/" className="flex items-center gap-1.5">
              <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#075532] text-xs font-extrabold text-white">
                P
              </span>
              <span className="font-heading text-sm font-extrabold text-[#075532]">PacknTry</span>
            </Link>
          </div>

          <div className="flex items-center gap-1">
            <Link
              href="/customer/wishlist"
              aria-label="Wishlist"
              className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#101828] hover:bg-[#F6F8F7]"
            >
              <Heart className="h-4.5 w-4.5" aria-hidden="true" />
            </Link>
            <Link
              href="/cart"
              aria-label={`Cart (${itemCount} items)`}
              className="relative inline-flex h-8 w-8 items-center justify-center rounded-full text-[#101828] hover:bg-[#F6F8F7]"
            >
              <ShoppingCart className="h-4.5 w-4.5" aria-hidden="true" />
              {itemCount > 0 && (
                <span className="absolute right-0.5 top-0.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#075532] px-1 text-[9px] font-bold text-white">
                  {itemCount > 99 ? "99+" : itemCount}
                </span>
              )}
            </Link>
          </div>
        </div>

        {/* Mobile Search Input */}
        <div ref={searchBoxRef} className="relative px-3 pb-2.5">
          <form onSubmit={handleSearchSubmit} className="relative flex items-center">
            <Search
              className="pointer-events-none absolute left-3 h-4 w-4 text-[#075532]"
              aria-hidden="true"
            />
            <input
              type="search"
              value={searchInput}
              onFocus={() => setSuggestionsOpen(true)}
              onChange={(e) => {
                setSearchInput(e.target.value);
                setSuggestionsOpen(true);
              }}
              placeholder="Search paper plates, cups, bowls..."
              aria-label="Search products"
              className="h-10 w-full rounded-full border border-[#075532] bg-[#F8FAF8] pl-9 pr-9 text-sm text-[#101828] focus:bg-white focus:outline-none"
            />
            {searchInput && (
              <button
                type="button"
                aria-label="Clear search"
                onClick={() => {
                  setSearchInput("");
                  setSuggestions([]);
                  router.push(buildUrl({ q: null, page: 1 }));
                }}
                className="absolute right-2.5 inline-flex h-6 w-6 items-center justify-center rounded-full text-[#667085] hover:bg-[#E2E8E5]"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            )}
          </form>

          {suggestionsOpen && (searchInput.trim().length >= 2 || recentSearches.length > 0) && (
            <div className="absolute inset-x-3 top-full z-40 mt-1 overflow-hidden rounded-xl border border-[#E2E8E5] bg-white shadow-xl">
              {searchInput.trim().length >= 2 ? (
                loadingSuggestions ? (
                  <div className="px-4 py-3 text-xs text-[#667085]">Searching...</div>
                ) : suggestions.length > 0 ? (
                  <ul className="divide-y divide-[#F2F4F7]">
                    {suggestions.map((s) => (
                      <li key={s.id}>
                        <Link
                          href={`/products/${encodeURIComponent(s.slug)}`}
                          onClick={() => setSuggestionsOpen(false)}
                          className="flex items-center gap-3 px-3.5 py-2 hover:bg-[#F6F8F7]"
                        >
                          <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded border border-[#E2E8E5] bg-white">
                            <ProductImage src={s.images[0]?.url} alt={s.name} sizes="36px" />
                          </div>
                          <span className="truncate text-xs font-semibold text-[#101828]">
                            {s.name}
                          </span>
                        </Link>
                      </li>
                    ))}
                  </ul>
                ) : null
              ) : (
                <div className="p-2.5">
                  <p className="px-1.5 text-[10px] font-bold uppercase tracking-wide text-[#667085]">
                    Recent Searches
                  </p>
                  <div className="mt-1.5 flex flex-wrap gap-1.5">
                    {recentSearches.map((term) => (
                      <button
                        key={term}
                        type="button"
                        onClick={() => {
                          setSearchInput(term);
                          setSuggestionsOpen(false);
                          router.push(buildUrl({ q: term, page: 1 }));
                        }}
                        className="rounded-full border border-[#E2E8E5] bg-[#F6F8F7] px-3 py-1 text-xs font-medium text-[#344054]"
                      >
                        {term}
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Horizontally Scrollable Quick Filter Bar */}
        <div className="flex items-center gap-2 overflow-x-auto px-3 pb-2.5 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
          <button
            type="button"
            onClick={openFilterSheet}
            className={cn(
              "inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap",
              activeFilterCount > 0
                ? "border-[#075532] bg-[#E8F5EC] text-[#075532]"
                : "border-[#E2E8E5] bg-white text-[#101828]"
            )}
          >
            <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Sort &amp; Filter{activeFilterCount > 0 ? ` (${activeFilterCount})` : ""}</span>
          </button>

          <Link
            href={buildUrl({ wholesale: !selectedWholesale, page: 1 })}
            className={cn(
              "inline-flex h-8 shrink-0 items-center rounded-lg border px-3 text-xs font-semibold whitespace-nowrap",
              selectedWholesale
                ? "border-[#075532] bg-[#075532] text-white"
                : "border-[#E2E8E5] bg-white text-[#344054]"
            )}
          >
            Wholesale
          </Link>

          {categories.slice(0, 5).map((cat) => (
            <Link
              key={cat.id}
              href={buildUrl({
                category: selectedCategory === cat.slug ? null : cat.slug,
                page: 1,
              })}
              className={cn(
                "inline-flex h-8 shrink-0 items-center rounded-lg border px-3 text-xs font-medium whitespace-nowrap",
                selectedCategory === cat.slug
                  ? "border-[#075532] bg-[#E8F5EC] font-semibold text-[#075532]"
                  : "border-[#E2E8E5] bg-white text-[#344054]"
              )}
            >
              {cat.name}
            </Link>
          ))}

          {activeFilterCount > 0 && (
            <Link
              href={buildUrl({
                category: null,
                material: null,
                size: null,
                wholesale: false,
                minPrice: null,
                maxPrice: null,
                page: 1,
              })}
              className="shrink-0 text-xs font-semibold whitespace-nowrap text-rose-600"
            >
              Clear All
            </Link>
          )}
        </div>
      </div>

      {/* Main Content Container */}
      <div className="mx-auto max-w-[1440px] px-3 py-4 sm:px-6 lg:py-6">
        {/* Desktop Breadcrumbs */}
        <div className="mb-4 hidden lg:block">
          <Breadcrumbs
            items={[
              { label: "Home", href: "/" },
              { label: "Products", href: "/products" },
              { label: query ? `Search: "${query}"` : "Search Results" },
            ]}
          />
        </div>

        <div className="grid grid-cols-1 gap-5 lg:grid-cols-12">
          {/* Desktop Left Filter Sidebar */}
          <aside className="hidden rounded-xl border border-[#E2E8E5] bg-white p-4 lg:col-span-3 lg:block lg:self-start">
            <div className="flex items-center justify-between border-b border-[#E2E8E5] pb-3">
              <h2 className="text-sm font-bold text-[#101828]">Filters</h2>
              {activeFilterCount > 0 && (
                <Link
                  href={buildUrl({
                    category: null,
                    material: null,
                    size: null,
                    wholesale: false,
                    minPrice: null,
                    maxPrice: null,
                    page: 1,
                  })}
                  className="text-xs font-semibold text-rose-600 hover:underline"
                >
                  Clear All
                </Link>
              )}
            </div>

            <div className="mt-4 space-y-5 text-sm">
              {/* Categories */}
              <div>
                <h3 className="text-xs font-bold uppercase tracking-wide text-[#667085]">
                  Category
                </h3>
                <ul className="mt-2 space-y-1">
                  <li>
                    <Link
                      href={buildUrl({ category: null, page: 1 })}
                      className={cn(
                        "block rounded-md px-2.5 py-1.5 text-xs",
                        !selectedCategory
                          ? "bg-[#E8F5EC] font-semibold text-[#075532]"
                          : "text-[#344054] hover:bg-[#F6F8F7]"
                      )}
                    >
                      All Categories
                    </Link>
                  </li>
                  {categories.map((cat) => (
                    <li key={cat.id}>
                      <Link
                        href={buildUrl({ category: cat.slug, page: 1 })}
                        className={cn(
                          "block rounded-md px-2.5 py-1.5 text-xs",
                          selectedCategory === cat.slug
                            ? "bg-[#E8F5EC] font-semibold text-[#075532]"
                            : "text-[#344054] hover:bg-[#F6F8F7]"
                        )}
                      >
                        {cat.name}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Wholesale Toggle */}
              <div className="border-t border-[#E2E8E5] pt-4">
                <Link
                  href={buildUrl({ wholesale: !selectedWholesale, page: 1 })}
                  className={cn(
                    "flex items-center justify-between rounded-lg border px-3 py-2 text-xs font-semibold transition-colors",
                    selectedWholesale
                      ? "border-[#075532] bg-[#E8F5EC] text-[#075532]"
                      : "border-[#E2E8E5] text-[#344054] hover:border-[#075532]"
                  )}
                >
                  <span>Wholesale / Bulk Packs Only</span>
                  {selectedWholesale && <Check className="h-3.5 w-3.5" aria-hidden="true" />}
                </Link>
              </div>

              {/* Material */}
              {facets.materials.length > 0 && (
                <div className="border-t border-[#E2E8E5] pt-4">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#667085]">
                    Material
                  </h3>
                  <ul className="mt-2 space-y-1">
                    {facets.materials.map((mat) => (
                      <li key={mat}>
                        <Link
                          href={buildUrl({
                            material: selectedMaterial === mat ? null : mat,
                            page: 1,
                          })}
                          className={cn(
                            "block rounded-md px-2.5 py-1.5 text-xs",
                            selectedMaterial === mat
                              ? "bg-[#E8F5EC] font-semibold text-[#075532]"
                              : "text-[#344054] hover:bg-[#F6F8F7]"
                          )}
                        >
                          {mat}
                        </Link>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Size / Variant */}
              {facets.sizes.length > 0 && (
                <div className="border-t border-[#E2E8E5] pt-4">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-[#667085]">
                    Size / Variant
                  </h3>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {facets.sizes.map((sz) => (
                      <Link
                        key={sz}
                        href={buildUrl({ size: selectedSize === sz ? null : sz, page: 1 })}
                        className={cn(
                          "rounded-md border px-2.5 py-1 text-xs font-medium",
                          selectedSize === sz
                            ? "border-[#075532] bg-[#075532] text-white"
                            : "border-[#E2E8E5] text-[#344054] hover:border-[#075532]"
                        )}
                      >
                        {sz}
                      </Link>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </aside>

          {/* Main Results Area */}
          <div className="space-y-3.5 lg:col-span-9">
            {/* Heading + Real Count + Desktop Sort */}
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h1 className="font-heading text-base font-bold text-[#101828] sm:text-xl">
                  {query ? `Results for “${query}”` : activeCategoryName || "All Products"}
                </h1>
                <p className="text-xs text-[#667085]">
                  {totalCount} {totalCount === 1 ? "Product" : "Products"} Found
                </p>
              </div>

              <div className="hidden items-center gap-2 lg:flex">
                <select
                  aria-label="Sort search results"
                  value={selectedSort}
                  onChange={(e) =>
                    router.push(buildUrl({ sort: e.target.value as ProductSortOption, page: 1 }))
                  }
                  className="h-9 rounded-lg border border-[#E2E8E5] bg-white px-3 text-xs font-semibold text-[#101828] focus:border-[#075532] focus:outline-none"
                >
                  {SORT_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>

                <div className="inline-flex items-center rounded-lg border border-[#E2E8E5] bg-white p-0.5">
                  <button
                    type="button"
                    aria-label="List view"
                    onClick={() => setViewMode("list")}
                    className={cn(
                      "inline-flex h-7 w-7 items-center justify-center rounded-md",
                      viewMode === "list" ? "bg-[#075532] text-white" : "text-[#667085]"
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
                      viewMode === "grid" ? "bg-[#075532] text-white" : "text-[#667085]"
                    )}
                  >
                    <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {notice && (
              <div className="flex items-center justify-between gap-2 rounded-lg border border-[#075532]/20 bg-[#E8F5EC] px-3 py-2 text-xs text-[#075532]">
                <span>{notice}</span>
                <Link href="/customer/login" className="font-bold underline">
                  Login
                </Link>
              </div>
            )}

            {/* Compact PacknTry Bulk Store Banner (only shown when results exist) */}
            {totalCount > 0 && (
              <div className="flex flex-col items-start justify-between gap-3 rounded-xl border border-[#CBE4D3] bg-[#E8F5EC] p-3.5 sm:flex-row sm:items-center sm:p-4">
                <div>
                  <span className="inline-flex rounded-full bg-white px-2.5 py-0.5 text-[10px] font-bold text-[#075532]">
                    PacknTry Bulk Store
                  </span>
                  <h2 className="mt-1 text-base font-extrabold text-[#101828] sm:text-lg">
                    Factory Direct Packaging Prices
                  </h2>
                  <div className="mt-1 flex flex-wrap items-center gap-3 text-[11px] font-medium text-[#064529]">
                    <span className="inline-flex items-center gap-1">
                      <Factory className="h-3.5 w-3.5 text-[#075532]" aria-hidden="true" />
                      Own Manufacturing
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <ShieldCheck className="h-3.5 w-3.5 text-[#075532]" aria-hidden="true" />
                      Quality Assured
                    </span>
                  </div>
                </div>
                <Link
                  href="/business"
                  className="inline-flex h-8 shrink-0 items-center gap-1.5 rounded-lg bg-[#075532] px-3.5 text-xs font-semibold text-white hover:bg-[#043B25]"
                >
                  <span>Explore Bulk Deals</span>
                  <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                </Link>
              </div>
            )}

            {/* Results List / Grid */}
            {items.length === 0 ? (
              <div className="rounded-xl border border-[#E2E8E5] bg-white p-8">
                <EmptyState
                  icon={<Package className="h-8 w-8" aria-hidden="true" />}
                  title={query ? `No products found for “${query}”` : "No matching products found"}
                  description="Try checking your spelling, searching a broader term like 'paper' or 'cups', or clearing active filters."
                  action={
                    <Link href="/products">
                      <Button>Browse All Products</Button>
                    </Link>
                  }
                />
              </div>
            ) : (
              <div
                className={cn(
                  viewMode === "grid" ? "grid grid-cols-2 gap-3 sm:grid-cols-3" : "space-y-3"
                )}
              >
                {items.map((item) => {
                  const price = Number(item.publicPriceInr ?? 0);
                  const hasPrice = Number.isFinite(price) && price > 0;
                  const saved = savedIds.has(item.id);
                  const added = addedId === item.id;
                  const hasMultipleVariants =
                    item.variants.length > 1 ||
                    (item.variants.length === 1 && item.variants[0]?.toLowerCase() !== "default");

                  if (viewMode === "grid") {
                    return (
                      <article
                        key={item.id}
                        className="group relative flex flex-col overflow-hidden rounded-xl border border-[#E2E8E5] bg-white transition-shadow hover:shadow-md"
                      >
                        <button
                          type="button"
                          onClick={() => handleToggleWishlist(item.id)}
                          aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
                          className="absolute right-2 top-2 z-10 inline-flex h-7 w-7 items-center justify-center rounded-full bg-white/95 text-[#667085] shadow-xs hover:text-rose-600"
                        >
                          <Heart
                            className={cn("h-3.5 w-3.5", saved && "fill-rose-600 text-rose-600")}
                          />
                        </button>
                        <Link
                          href={`/products/${encodeURIComponent(item.slug)}`}
                          className="relative aspect-[4/3] w-full bg-white"
                        >
                          <ProductImage
                            src={item.images[0]?.url}
                            alt={item.images[0]?.alt || item.name}
                            sizes="(max-width: 640px) 50vw, 280px"
                            className="object-contain p-2.5"
                          />
                        </Link>
                        <div className="flex flex-1 flex-col justify-between p-3">
                          <div>
                            <p className="truncate text-[10px] font-semibold uppercase text-[#075532]">
                              {item.categoryName}
                            </p>
                            <Link href={`/products/${encodeURIComponent(item.slug)}`}>
                              <h3 className="mt-0.5 line-clamp-2 text-xs font-bold text-[#101828]">
                                {item.name}
                              </h3>
                            </Link>
                          </div>
                          <div className="mt-2 space-y-2 border-t border-[#E2E8E5] pt-2">
                            <p className="text-sm font-extrabold text-[#101828]">
                              {hasPrice ? formatINR(price.toFixed(2)) : "Request Quote"}
                            </p>
                            <button
                              type="button"
                              onClick={() =>
                                hasPrice
                                  ? addProductToCart(item, item.variants[0])
                                  : router.push(`/products/${encodeURIComponent(item.slug)}`)
                              }
                              className="inline-flex h-8 w-full items-center justify-center gap-1 rounded-lg bg-[#075532] px-2 text-xs font-semibold text-white hover:bg-[#043B25]"
                            >
                              {added ? (
                                <>
                                  <Check className="h-3.5 w-3.5" />
                                  <span>Added</span>
                                </>
                              ) : (
                                <span>{hasPrice ? "+ Add to Cart" : "View Details"}</span>
                              )}
                            </button>
                          </div>
                        </div>
                      </article>
                    );
                  }

                  /* Horizontal Search Card (Matches Flipkart-inspired Mobile Reference) */
                  return (
                    <article
                      key={item.id}
                      className="flex gap-3 rounded-xl border border-[#E2E8E5] bg-white p-3 transition-shadow hover:shadow-md sm:gap-4 sm:p-4"
                    >
                      {/* Left: Product Image */}
                      <Link
                        href={`/products/${encodeURIComponent(item.slug)}`}
                        className="relative h-28 w-28 shrink-0 overflow-hidden rounded-lg bg-[#F8FAF8] sm:h-36 sm:w-36"
                      >
                        <ProductImage
                          src={item.images[0]?.url}
                          alt={item.images[0]?.alt || item.name}
                          sizes="144px"
                          className="object-contain p-2"
                        />
                        {item.images.length > 1 && (
                          <div className="absolute inset-x-0 bottom-1.5 flex justify-center gap-1">
                            {item.images.slice(0, 5).map((_, idx) => (
                              <span
                                key={idx}
                                className={cn(
                                  "h-1.5 w-1.5 rounded-full",
                                  idx === 0 ? "bg-[#075532]" : "bg-[#98A2B3]/70"
                                )}
                              />
                            ))}
                          </div>
                        )}
                      </Link>

                      {/* Right: Details & Actions */}
                      <div className="flex min-w-0 flex-1 flex-col justify-between gap-2">
                        <div>
                          <div className="flex items-start justify-between gap-2">
                            <Link
                              href={`/products/${encodeURIComponent(item.slug)}`}
                              className="min-w-0 flex-1"
                            >
                              <h3 className="line-clamp-2 text-sm font-bold leading-snug text-[#101828] hover:text-[#075532] sm:text-base">
                                {item.name}
                              </h3>
                            </Link>
                            <button
                              type="button"
                              onClick={() => handleToggleWishlist(item.id)}
                              aria-label={saved ? "Remove from wishlist" : "Add to wishlist"}
                              className="shrink-0 rounded-full p-1 text-[#667085] hover:bg-[#F6F8F7] hover:text-rose-600"
                            >
                              <Heart
                                className={cn("h-4 w-4", saved && "fill-rose-600 text-rose-600")}
                              />
                            </button>
                          </div>

                          <p className="mt-1 line-clamp-1 text-[11px] text-[#667085] sm:text-xs">
                            {[item.categoryName, item.materialInfo, item.packagingInfo]
                              .filter(Boolean)
                              .join("  |  ")}
                          </p>

                          <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
                            <span className="text-base font-extrabold tabular-nums text-[#075532] sm:text-lg">
                              {hasPrice ? formatINR(price.toFixed(2)) : "Request Quote"}
                            </span>
                            <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#064529]">
                              <Factory className="h-3 w-3" aria-hidden="true" />
                              Factory direct supply
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                          {hasMultipleVariants ? (
                            <button
                              type="button"
                              onClick={() => {
                                setVariantSheetProduct(item);
                                setSelectedVariant(item.variants[0] ?? "");
                              }}
                              className="inline-flex h-8 items-center justify-center rounded-lg border border-[#075532] bg-white px-2.5 text-xs font-semibold text-[#075532] hover:bg-[#E8F5EC]"
                            >
                              View Variants
                            </button>
                          ) : (
                            <Link
                              href={`/products/${encodeURIComponent(item.slug)}`}
                              className="inline-flex h-8 items-center justify-center rounded-lg border border-[#E2E8E5] bg-white px-2.5 text-xs font-semibold text-[#344054] hover:border-[#075532]"
                            >
                              View Details
                            </Link>
                          )}

                          {hasPrice ? (
                            <>
                              <button
                                type="button"
                                onClick={() => addProductToCart(item, item.variants[0])}
                                className="inline-flex h-8 items-center justify-center gap-1 rounded-lg bg-[#075532] px-3 text-xs font-semibold text-white hover:bg-[#043B25]"
                              >
                                {added ? (
                                  <>
                                    <Check className="h-3.5 w-3.5" aria-hidden="true" />
                                    <span>Added</span>
                                  </>
                                ) : (
                                  <span>+ Add to Cart</span>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() => handleBuyNow(item, item.variants[0])}
                                className="hidden h-8 items-center justify-center gap-1 rounded-lg bg-[#043B25] px-3 text-xs font-semibold text-white hover:bg-[#032a1a] sm:inline-flex"
                              >
                                <Zap className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>Buy Now</span>
                              </button>
                            </>
                          ) : (
                            <Link
                              href="/business"
                              className="inline-flex h-8 items-center justify-center rounded-lg bg-[#075532] px-3 text-xs font-semibold text-white hover:bg-[#043B25]"
                            >
                              Request Quote
                            </Link>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}

            {/* Pagination */}
            {(page > 1 || hasNextPage) && (
              <div className="flex items-center justify-between border-t border-[#E2E8E5] pt-4">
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
          </div>
        </div>
      </div>

      {/* Mobile Sort & Filter Bottom Sheet */}
      {filterSheetOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 backdrop-blur-[2px] lg:hidden"
          onClick={() => setFilterSheetOpen(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Sort and filter products"
            onClick={(e) => e.stopPropagation()}
            className="flex max-h-[82vh] w-full max-w-lg flex-col rounded-t-2xl bg-white p-4 shadow-2xl"
          >
            <div className="flex items-center justify-between border-b border-[#E2E8E5] pb-3">
              <h2 className="text-base font-bold text-[#101828]">Sort &amp; Filter</h2>
              <button
                type="button"
                aria-label="Close filters"
                onClick={() => setFilterSheetOpen(false)}
                className="rounded-full p-1 text-[#667085]"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="mt-4 flex-1 space-y-5 overflow-y-auto pb-4">
              <div>
                <p className="text-xs font-bold uppercase text-[#667085]">Sort By</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  {SORT_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setDraftSort(opt.value)}
                      className={cn(
                        "rounded-lg border px-3 py-2 text-xs font-semibold",
                        draftSort === opt.value
                          ? "border-[#075532] bg-[#E8F5EC] text-[#075532]"
                          : "border-[#E2E8E5] text-[#344054]"
                      )}
                    >
                      {opt.label}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <p className="text-xs font-bold uppercase text-[#667085]">Category</p>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  <button
                    type="button"
                    onClick={() => setDraftCategory("")}
                    className={cn(
                      "rounded-full border px-3 py-1 text-xs font-medium",
                      !draftCategory
                        ? "border-[#075532] bg-[#075532] text-white"
                        : "border-[#E2E8E5] text-[#344054]"
                    )}
                  >
                    All
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setDraftCategory(cat.slug)}
                      className={cn(
                        "rounded-full border px-3 py-1 text-xs font-medium",
                        draftCategory === cat.slug
                          ? "border-[#075532] bg-[#075532] text-white"
                          : "border-[#E2E8E5] text-[#344054]"
                      )}
                    >
                      {cat.name}
                    </button>
                  ))}
                </div>
              </div>

              <div>
                <label className="flex items-center justify-between rounded-lg border border-[#E2E8E5] px-3 py-2.5 text-xs font-semibold text-[#101828]">
                  <span>Wholesale / Bulk Packs Only</span>
                  <input
                    type="checkbox"
                    checked={draftWholesale}
                    onChange={(e) => setDraftWholesale(e.target.checked)}
                    className="h-4 w-4 accent-[#075532]"
                  />
                </label>
              </div>

              <div>
                <p className="text-xs font-bold uppercase text-[#667085]">Price Range (INR)</p>
                <div className="mt-2 grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    min={0}
                    placeholder="Min ₹"
                    value={draftMinPrice}
                    onChange={(e) => setDraftMinPrice(e.target.value)}
                    className="h-9 rounded-lg border border-[#E2E8E5] px-3 text-xs"
                  />
                  <input
                    type="number"
                    min={0}
                    placeholder="Max ₹"
                    value={draftMaxPrice}
                    onChange={(e) => setDraftMaxPrice(e.target.value)}
                    className="h-9 rounded-lg border border-[#E2E8E5] px-3 text-xs"
                  />
                </div>
              </div>
            </div>

            <div className="flex gap-2 border-t border-[#E2E8E5] pt-3">
              <button
                type="button"
                onClick={() => {
                  setFilterSheetOpen(false);
                  router.push(
                    buildUrl({
                      category: null,
                      material: null,
                      size: null,
                      wholesale: false,
                      minPrice: null,
                      maxPrice: null,
                      sort: "recommended",
                      page: 1,
                    })
                  );
                }}
                className="h-10 flex-1 rounded-lg border border-[#E2E8E5] text-xs font-semibold text-[#344054]"
              >
                Clear All
              </button>
              <button
                type="button"
                onClick={applyDraftFilters}
                className="h-10 flex-1 rounded-lg bg-[#075532] text-xs font-semibold text-white"
              >
                Apply Filters
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Variant Selection Bottom Sheet */}
      {variantSheetProduct && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/45 p-3 backdrop-blur-[2px]"
          onClick={() => setVariantSheetProduct(null)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-label="Select product variant"
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white p-4 shadow-2xl"
          >
            <div className="flex items-start justify-between gap-2 border-b border-[#E2E8E5] pb-3">
              <div>
                <h2 className="text-sm font-bold text-[#101828]">{variantSheetProduct.name}</h2>
                <p className="text-xs text-[#667085]">Choose a variant before adding to cart</p>
              </div>
              <button
                type="button"
                aria-label="Close variants"
                onClick={() => setVariantSheetProduct(null)}
                className="rounded-full p-1 text-[#667085]"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              {variantSheetProduct.variants.map((variant) => (
                <button
                  key={variant}
                  type="button"
                  onClick={() => setSelectedVariant(variant)}
                  className={cn(
                    "rounded-lg border px-3 py-2 text-xs font-semibold",
                    selectedVariant === variant
                      ? "border-[#075532] bg-[#075532] text-white"
                      : "border-[#E2E8E5] text-[#344054]"
                  )}
                >
                  {variant}
                </button>
              ))}
            </div>
            <div className="mt-4 flex gap-2">
              <Button
                fullWidth
                onClick={() => {
                  addProductToCart(variantSheetProduct, selectedVariant);
                  setVariantSheetProduct(null);
                }}
                className="bg-[#075532] hover:bg-[#043B25]"
              >
                Add to Cart
              </Button>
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
