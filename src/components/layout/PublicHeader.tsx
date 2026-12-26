"use client";

import {
  ArrowLeft,
  ArrowRight,
  Building2,
  ChevronDown,
  Clock,
  ExternalLink,
  Factory,
  Heart,
  Laptop,
  LayoutGrid,
  MapPin,
  Menu,
  Package,
  Search,
  ShoppingCart,
  Truck,
  User,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";
import { createPortal } from "react-dom";
import { useCustomerCart } from "@/components/customer/CustomerCartContext";
import { ProductImage } from "@/components/shared/ProductImage";
import { APP_IDENTITY } from "@/config/app";
import { cn, formatINR } from "@/lib/utils";
import type {
  PublicCategorySummary,
  PublicProductSummary,
} from "@/modules/commerce/public-catalogue";

const LOCATION_STORAGE_KEY = "packntry_delivery_pincode_v1";
const SEARCH_HISTORY_STORAGE_KEY = "packntry_search_history_v1";
const MAX_SEARCH_HISTORY = 8;
const EMPTY_HISTORY: string[] = [];
const MERA_VYAPAR_URL = "https://vyapar.sbci.online/";
const pinListeners = new Set<() => void>();
const historyListeners = new Set<() => void>();
let cachedHistoryRaw: string | null = null;
let cachedHistoryItems: string[] = EMPTY_HISTORY;

function readSearchHistory(): string[] {
  if (typeof window === "undefined") return EMPTY_HISTORY;
  try {
    const raw = window.localStorage.getItem(SEARCH_HISTORY_STORAGE_KEY);
    if (raw === cachedHistoryRaw) return cachedHistoryItems;
    cachedHistoryRaw = raw;
    if (!raw) {
      cachedHistoryItems = EMPTY_HISTORY;
      return EMPTY_HISTORY;
    }
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) {
      cachedHistoryItems = EMPTY_HISTORY;
      return EMPTY_HISTORY;
    }
    cachedHistoryItems = parsed
      .filter((item): item is string => typeof item === "string" && item.trim().length > 0)
      .slice(0, MAX_SEARCH_HISTORY);
    return cachedHistoryItems;
  } catch {
    cachedHistoryItems = EMPTY_HISTORY;
    return EMPTY_HISTORY;
  }
}

function writeSearchHistory(items: string[]) {
  if (typeof window === "undefined") return;
  const normalized = items.slice(0, MAX_SEARCH_HISTORY);
  try {
    const serialized = JSON.stringify(normalized);
    cachedHistoryRaw = serialized;
    cachedHistoryItems = normalized;
    if (normalized.length > 0) {
      window.localStorage.setItem(SEARCH_HISTORY_STORAGE_KEY, serialized);
    } else {
      window.localStorage.removeItem(SEARCH_HISTORY_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
  for (const cb of historyListeners) cb();
}

function addSearchHistory(query: string) {
  const clean = query.trim();
  if (clean.length < 2) return;
  const prev = readSearchHistory();
  const next = [clean, ...prev.filter((item) => item.toLowerCase() !== clean.toLowerCase())];
  writeSearchHistory(next);
}

function removeSearchHistoryItem(query: string) {
  const prev = readSearchHistory();
  writeSearchHistory(prev.filter((item) => item !== query));
}

function clearSearchHistory() {
  writeSearchHistory([]);
}

function subscribeSearchHistory(cb: () => void): () => void {
  historyListeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === SEARCH_HISTORY_STORAGE_KEY) {
      cachedHistoryRaw = null;
      cb();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    historyListeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

function readSavedPin(): string {
  if (typeof window === "undefined") return "";
  try {
    const stored = window.localStorage.getItem(LOCATION_STORAGE_KEY);
    return stored && /^\d{6}$/.test(stored) ? stored : "";
  } catch {
    return "";
  }
}

function writeSavedPin(value: string) {
  if (typeof window === "undefined") return;
  try {
    if (value) {
      window.localStorage.setItem(LOCATION_STORAGE_KEY, value);
    } else {
      window.localStorage.removeItem(LOCATION_STORAGE_KEY);
    }
  } catch {
    // ignore storage errors
  }
  for (const cb of pinListeners) cb();
}

function subscribeSavedPin(cb: () => void): () => void {
  pinListeners.add(cb);
  const onStorage = (e: StorageEvent) => {
    if (e.key === LOCATION_STORAGE_KEY) cb();
  };
  window.addEventListener("storage", onStorage);
  return () => {
    pinListeners.delete(cb);
    window.removeEventListener("storage", onStorage);
  };
}

const BUSINESS_MENU_ITEMS = [
  {
    href: "/business",
    label: "Wholesale & Bulk Quotes",
    desc: "Carton pricing for retail, hotels & caterers",
    icon: Building2,
  },
  {
    href: "/distributors",
    label: "Distributor Partnership",
    desc: "Apply as an authorized regional distributor",
    icon: Users,
  },
  {
    href: "/manufacturing",
    label: "Manufacturing",
    desc: "In-house production & quality inspection",
    icon: Factory,
  },
  {
    href: "/software/mera-vyapar",
    label: "Mera Vyapar Software",
    desc: "Independent billing & inventory ERP",
    icon: Laptop,
  },
  {
    href: "/factory/login",
    label: "Factory Portal",
    desc: "Authorized factory owners & staff",
    icon: Package,
  },
];

interface HeaderUser {
  name: string;
  email: string;
}

export function PublicHeader({ categories = [] }: { categories?: PublicCategorySummary[] }) {
  const pathname = usePathname();
  const router = useRouter();
  const { itemCount } = useCustomerCart();

  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [businessOpen, setBusinessOpen] = useState(false);
  const [accountOpen, setAccountOpen] = useState(false);
  const [allCatsOpen, setAllCatsOpen] = useState(false);
  const [locationOpen, setLocationOpen] = useState(false);

  const savedPin = useSyncExternalStore(subscribeSavedPin, readSavedPin, () => "");
  const searchHistory = useSyncExternalStore(
    subscribeSearchHistory,
    readSearchHistory,
    () => EMPTY_HISTORY
  );
  const [pinDraft, setPinDraft] = useState("");
  const [pinError, setPinError] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<PublicProductSummary[]>([]);
  const [searching, setSearching] = useState(false);

  const [customerUser, setCustomerUser] = useState<HeaderUser | null>(null);

  const headerRef = useRef<HTMLElement>(null);
  const mobileSearchInputRef = useRef<HTMLInputElement>(null);

  // Fetch authenticated customer profile once (non-blocking, gracefully stays guest on 401)
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    fetch("/api/customer/profile", { cache: "no-store", signal: controller.signal })
      .then(async (res) => {
        if (!res.ok) return null;
        const json = (await res.json()) as {
          data?: { fullName?: string | null; email?: string | null } | null;
        };
        const fullName = json.data?.fullName?.trim() || "";
        const email = json.data?.email?.trim() || "";
        if (!fullName && !email) return null;
        return { name: fullName || email.split("@")[0] || "Account", email };
      })
      .then((user) => {
        if (!cancelled) setCustomerUser(user);
      })
      .catch(() => {
        // guest or aborted
      });
    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  // Sticky shadow state
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 10);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Outside click & Escape handler
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setBusinessOpen(false);
        setAccountOpen(false);
        setAllCatsOpen(false);
        setLocationOpen(false);
        setSuggestionsOpen(false);
        setMobileSearchOpen(false);
        setMobileOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setBusinessOpen(false);
        setAccountOpen(false);
        setAllCatsOpen(false);
        setLocationOpen(false);
        setSuggestionsOpen(false);
        setMobileSearchOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  // Debounced live product search suggestions
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      return;
    }
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(
          `/api/public/products?search=${encodeURIComponent(trimmed)}&page=1&pageSize=6`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const json = (await res.json()) as { items?: PublicProductSummary[] };
        setSuggestions(Array.isArray(json.items) ? json.items : []);
      } catch {
        // ignore abort/network error
      } finally {
        setSearching(false);
      }
    }, 260);

    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [searchQuery]);

  function runSearch(term: string) {
    const trimmed = term.trim();
    if (trimmed.length >= 2) {
      addSearchHistory(trimmed);
    }
    setSearchQuery(trimmed);
    setSuggestionsOpen(false);
    setMobileSearchOpen(false);
    setMobileOpen(false);
    router.push(trimmed ? `/search?q=${encodeURIComponent(trimmed)}` : "/search");
  }

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    runSearch(searchQuery);
  }

  function openMobileSearch() {
    setMobileOpen(false);
    setAllCatsOpen(false);
    setLocationOpen(false);
    setBusinessOpen(false);
    setAccountOpen(false);
    setMobileSearchOpen(true);
    window.setTimeout(() => {
      mobileSearchInputRef.current?.focus();
    }, 60);
  }

  function handleSearchInputChange(val: string) {
    setSearchQuery(val);
    if (val.trim().length < 2) {
      setSuggestions([]);
      setSearching(false);
    }
  }

  function renderSearchPanelContent({ isMobile = false }: { isMobile?: boolean }) {
    const trimmed = searchQuery.trim();
    if (trimmed.length < 2) {
      return (
        <div className="divide-y divide-[#F2F4F7]">
          {searchHistory.length > 0 ? (
            <div className="p-3">
              <div className="mb-2 flex items-center justify-between px-1">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[#667085]">
                  Recent Searches
                </p>
                <button
                  type="button"
                  onClick={clearSearchHistory}
                  className="text-[11px] font-semibold text-[#075532] hover:underline"
                >
                  Clear all
                </button>
              </div>
              <ul className="space-y-0.5">
                {searchHistory.map((term) => (
                  <li
                    key={term}
                    className="flex items-center justify-between gap-2 rounded-md px-1 hover:bg-[#F6F8F7]"
                  >
                    <button
                      type="button"
                      onClick={() => runSearch(term)}
                      className="flex min-w-0 flex-1 items-center gap-2.5 py-2 text-left text-xs font-medium text-[#101828]"
                    >
                      <Clock className="h-3.5 w-3.5 shrink-0 text-[#98A2B3]" aria-hidden="true" />
                      <span className="truncate">{term}</span>
                    </button>
                    <button
                      type="button"
                      aria-label={`Remove ${term} from search history`}
                      onClick={() => removeSearchHistoryItem(term)}
                      className="rounded p-1.5 text-[#98A2B3] hover:bg-white hover:text-[#101828]"
                    >
                      <X className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : null}

          {categories.length > 0 ? (
            <div className="p-3">
              <p className="mb-2 px-1 text-[11px] font-bold uppercase tracking-wider text-[#667085]">
                Browse Categories
              </p>
              <div className="flex flex-wrap gap-1.5 px-1">
                {categories.slice(0, 8).map((cat) => (
                  <Link
                    key={cat.id}
                    href={`/products?category=${encodeURIComponent(cat.slug)}`}
                    onClick={() => {
                      setSuggestionsOpen(false);
                      setMobileSearchOpen(false);
                    }}
                    className="inline-flex items-center gap-1 rounded-full border border-[#E2E8E5] bg-[#F6F8F7] px-3 py-1.5 text-xs font-medium text-[#344054] transition-colors hover:border-[#075532] hover:bg-[#E8F5EC] hover:text-[#075532]"
                  >
                    <Package className="h-3 w-3 text-[#075532]" aria-hidden="true" />
                    <span>{cat.name}</span>
                  </Link>
                ))}
              </div>
            </div>
          ) : null}

          {searchHistory.length === 0 && categories.length === 0 ? (
            <div className="px-4 py-5 text-center text-xs text-[#667085]">
              Type at least 2 characters to search products.
            </div>
          ) : null}
        </div>
      );
    }

    if (searching) {
      return (
        <div className="space-y-2 p-3">
          {[1, 2, 3].map((row) => (
            <div key={row} className="flex animate-pulse items-center gap-3 rounded-md p-1.5">
              <div className="h-11 w-11 shrink-0 rounded-md bg-[#F2F4F7]" />
              <div className="flex-1 space-y-1.5">
                <div className="h-3 w-3/4 rounded bg-[#F2F4F7]" />
                <div className="h-2.5 w-1/3 rounded bg-[#F2F4F7]" />
              </div>
            </div>
          ))}
        </div>
      );
    }

    if (suggestions.length === 0) {
      return (
        <div className="px-4 py-6 text-center text-xs text-[#667085]">
          <p>No products found for &ldquo;{trimmed}&rdquo;.</p>
          <button
            type="button"
            onClick={() => runSearch(trimmed)}
            className="mt-2 font-semibold text-[#075532] hover:underline"
          >
            Browse full catalogue
          </button>
        </div>
      );
    }

    return (
      <ul className="divide-y divide-[#F2F4F7]">
        {suggestions.map((item) => {
          const price = Number(item.publicPriceInr ?? 0);
          return (
            <li key={item.id}>
              <Link
                href={`/products/${encodeURIComponent(item.slug)}`}
                onClick={() => {
                  addSearchHistory(trimmed);
                  setSuggestionsOpen(false);
                  setMobileSearchOpen(false);
                }}
                className={cn(
                  "flex items-center gap-3 transition-colors hover:bg-[#F6F8F7]",
                  isMobile ? "px-4 py-2.5" : "px-3.5 py-2"
                )}
              >
                <div
                  className={cn(
                    "relative shrink-0 overflow-hidden rounded-md border border-[#E2E8E5] bg-white",
                    isMobile ? "h-12 w-12" : "h-10 w-10"
                  )}
                >
                  <ProductImage
                    src={item.images[0]?.url}
                    alt={item.name}
                    sizes={isMobile ? "48px" : "40px"}
                  />
                </div>
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-[#101828]">{item.name}</p>
                  <p className="truncate text-[11px] text-[#667085]">{item.categoryName}</p>
                </div>
                {Number.isFinite(price) && price > 0 ? (
                  <span className="shrink-0 tabular-nums text-xs font-bold text-[#075532]">
                    {formatINR(price.toFixed(2))}
                  </span>
                ) : null}
              </Link>
            </li>
          );
        })}
        <li>
          <button
            type="button"
            onClick={() => runSearch(trimmed)}
            className="flex w-full items-center justify-center gap-1.5 bg-[#F6F8F7] px-3 py-2.5 text-xs font-semibold text-[#075532] hover:bg-[#E8F5EC]"
          >
            <span>View all results for &ldquo;{trimmed}&rdquo;</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </li>
      </ul>
    );
  }

  function handleSavePin(e: React.FormEvent) {
    e.preventDefault();
    const clean = pinDraft.trim();
    if (!/^\d{6}$/.test(clean)) {
      setPinError("Enter a valid 6-digit Indian PIN code.");
      return;
    }
    setPinError("");
    writeSavedPin(clean);
    setLocationOpen(false);
  }

  function handleClearPin() {
    setPinDraft("");
    setPinError("");
    writeSavedPin("");
    setLocationOpen(false);
  }

  const firstName = customerUser ? customerUser.name.split(" ")[0] : null;
  const visibleNavCategories = categories.slice(0, 7);

  return (
    <header
      ref={headerRef}
      className={cn(
        "sticky top-0 z-[var(--z-sticky)] w-full bg-white transition-shadow duration-200",
        scrolled ? "shadow-md" : "border-b border-[#E2E8E5]"
      )}
    >
      {/* Main Shopping Header */}
      <div className="mx-auto flex h-[64px] max-w-[1440px] items-center justify-between gap-3 px-3 sm:h-[68px] sm:gap-4 sm:px-6">
        {/* Left: Logo + Delivery Location */}
        <div className="flex shrink-0 items-center gap-3 lg:gap-5">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#075532] text-sm font-extrabold text-white">
              P
            </span>
            <span className="flex flex-col leading-none">
              <span className="font-heading text-lg font-extrabold tracking-tight text-[#075532]">
                {APP_IDENTITY.name}
              </span>
              <span className="hidden text-[10px] font-medium text-[#667085] sm:block">
                Factory to Customer Packaging Marketplace
              </span>
            </span>
          </Link>

          <div className="relative hidden xl:block">
            <button
              type="button"
              onClick={() => {
                setLocationOpen((p) => {
                  const next = !p;
                  if (next) setPinDraft(savedPin);
                  return next;
                });
                setBusinessOpen(false);
                setAccountOpen(false);
                setAllCatsOpen(false);
              }}
              aria-expanded={locationOpen}
              className="flex items-center gap-1.5 rounded-md border border-transparent px-2 py-1 text-left transition-colors hover:border-[#E2E8E5] hover:bg-[#F6F8F7]"
            >
              <MapPin className="h-4 w-4 shrink-0 text-[#075532]" aria-hidden="true" />
              <span className="flex flex-col leading-tight">
                <span className="text-[10px] text-[#667085]">Deliver to</span>
                <span className="max-w-[130px] truncate text-xs font-semibold text-[#101828]">
                  {savedPin ? `PIN ${savedPin}` : "Set PIN code"}
                </span>
              </span>
            </button>

            {locationOpen && (
              <div className="absolute left-0 top-full z-50 mt-2 w-72 rounded-xl border border-[#E2E8E5] bg-white p-4 shadow-xl">
                <p className="text-xs font-bold text-[#101828]">Delivery PIN Code</p>
                <p className="mt-0.5 text-[11px] text-[#667085]">
                  Save your PIN code for faster checkout. Serviceability is confirmed at checkout.
                </p>
                <form onSubmit={handleSavePin} className="mt-3 flex gap-2">
                  <input
                    type="text"
                    inputMode="numeric"
                    maxLength={6}
                    value={pinDraft}
                    onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, "").slice(0, 6))}
                    placeholder="e.g. 224234"
                    aria-label="6-digit Indian PIN code"
                    autoFocus
                    className="h-9 flex-1 rounded-md border border-[#E2E8E5] px-2.5 text-sm text-[#101828] focus:border-[#075532] focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="h-9 rounded-md bg-[#075532] px-3 text-xs font-semibold text-white hover:bg-[#086B3E]"
                  >
                    Save
                  </button>
                </form>
                {pinError ? <p className="mt-1.5 text-[11px] text-rose-600">{pinError}</p> : null}
                {savedPin ? (
                  <button
                    type="button"
                    onClick={handleClearPin}
                    className="mt-2.5 text-[11px] font-medium text-[#667085] hover:text-[#101828] hover:underline"
                  >
                    Clear saved PIN code
                  </button>
                ) : null}
              </div>
            )}
          </div>
        </div>

        {/* Center: Search Bar */}
        <div className="relative hidden flex-1 md:block md:max-w-xl lg:max-w-2xl">
          <form
            onSubmit={handleSearchSubmit}
            className="flex w-full items-center overflow-hidden rounded-md border border-[#D0D5DD] bg-[#F6F8F7] transition-colors focus-within:border-[#075532] focus-within:bg-white focus-within:ring-1 focus-within:ring-[#075532]/20"
          >
            <div className="relative flex flex-1 items-center">
              <Search
                className="pointer-events-none absolute left-3 h-4 w-4 text-[#667085]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => setSuggestionsOpen(true)}
                onChange={(e) => {
                  handleSearchInputChange(e.target.value);
                  setSuggestionsOpen(true);
                }}
                placeholder="Search for paper plates, cups, bowls, containers..."
                aria-label="Search packaging products"
                className="h-10 w-full border-0 bg-transparent pl-9 pr-3 text-sm text-[#101828] placeholder:text-[#667085] outline-none focus:outline-none focus-visible:outline-none focus:ring-0"
              />
            </div>
            <button
              type="submit"
              aria-label="Search"
              className="inline-flex h-10 w-11 shrink-0 items-center justify-center bg-[#075532] text-white transition-colors hover:bg-[#086B3E]"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          {suggestionsOpen && (
            <div className="absolute left-0 right-0 top-full z-50 mt-1.5 max-h-[70vh] overflow-y-auto rounded-lg border border-[#E2E8E5] bg-white shadow-lg">
              {renderSearchPanelContent({ isMobile: false })}
            </div>
          )}
        </div>

        {/* Right: Utilities */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          {/* For Business dropdown */}
          <div className="relative hidden lg:block">
            <button
              type="button"
              onClick={() => {
                setBusinessOpen((p) => !p);
                setAccountOpen(false);
                setAllCatsOpen(false);
                setLocationOpen(false);
              }}
              aria-expanded={businessOpen}
              aria-haspopup="menu"
              className="flex flex-col items-center gap-0.5 rounded-md px-2.5 py-1.5 text-[#101828] transition-colors hover:bg-[#F6F8F7]"
            >
              <Building2 className="h-[18px] w-[18px] text-[#101828]" aria-hidden="true" />
              <span className="inline-flex items-center gap-0.5 text-[11px] font-medium whitespace-nowrap">
                For Business
                <ChevronDown className="h-3 w-3 text-[#667085]" aria-hidden="true" />
              </span>
            </button>

            {businessOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full z-50 mt-2 w-72 rounded-xl border border-[#E2E8E5] bg-white p-1.5 shadow-xl"
              >
                {BUSINESS_MENU_ITEMS.map((item) => {
                  const Icon = item.icon;
                  return (
                    <Link
                      key={item.href}
                      href={item.href}
                      onClick={() => setBusinessOpen(false)}
                      className="flex items-start gap-2.5 rounded-lg px-3 py-2 transition-colors hover:bg-[#F6F8F7]"
                    >
                      <Icon className="mt-0.5 h-4 w-4 shrink-0 text-[#075532]" aria-hidden="true" />
                      <div>
                        <p className="text-xs font-semibold text-[#101828]">{item.label}</p>
                        <p className="text-[11px] text-[#667085]">{item.desc}</p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>

          {/* Mobile Search Icon Button (expands animated search bar) */}
          <button
            type="button"
            onClick={openMobileSearch}
            aria-label="Open product search"
            aria-expanded={mobileSearchOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#101828] transition-colors hover:bg-[#F6F8F7] md:hidden"
          >
            <Search className="h-[19px] w-[19px]" aria-hidden="true" />
          </button>

          {/* Wishlist */}
          <Link
            href="/customer/wishlist"
            className="hidden flex-col items-center gap-0.5 rounded-md px-2.5 py-1.5 text-[#101828] transition-colors hover:bg-[#F6F8F7] sm:flex"
          >
            <Heart className="h-[18px] w-[18px]" aria-hidden="true" />
            <span className="text-[11px] font-medium">Wishlist</span>
          </Link>

          {/* Cart */}
          <Link
            href="/cart"
            className="relative flex flex-col items-center gap-0.5 rounded-md px-2.5 py-1.5 text-[#101828] transition-colors hover:bg-[#F6F8F7]"
            aria-label={`Shopping cart (${itemCount} items)`}
          >
            <span className="relative">
              <ShoppingCart className="h-[18px] w-[18px]" aria-hidden="true" />
              {itemCount > 0 ? (
                <span className="absolute -right-2 -top-1.5 inline-flex h-4 min-w-[16px] items-center justify-center rounded-full bg-[#075532] px-1 text-[10px] font-bold leading-none text-white">
                  {itemCount > 99 ? "99+" : itemCount}
                </span>
              ) : null}
            </span>
            <span className="hidden text-[11px] font-medium sm:block">Cart</span>
          </Link>

          {/* Account Dropdown */}
          <div className="relative hidden sm:block">
            <button
              type="button"
              onClick={() => {
                setAccountOpen((p) => !p);
                setBusinessOpen(false);
                setAllCatsOpen(false);
                setLocationOpen(false);
              }}
              aria-expanded={accountOpen}
              aria-haspopup="menu"
              className="inline-flex h-9 items-center gap-1.5 rounded-full border border-[#E2E8E5] bg-[#F6F8F7] px-3 text-xs font-semibold text-[#101828] transition-colors hover:border-[#075532] hover:bg-[#E8F5EC]"
            >
              <User className="h-4 w-4 text-[#075532]" aria-hidden="true" />
              <span className="max-w-[110px] truncate">
                {firstName ? `Hi, ${firstName}` : "Login"}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-[#667085]" aria-hidden="true" />
            </button>

            {accountOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full z-50 mt-2 w-60 rounded-xl border border-[#E2E8E5] bg-white p-1.5 shadow-xl"
              >
                {customerUser ? (
                  <>
                    <div className="border-b border-[#F2F4F7] px-3 py-2">
                      <p className="truncate text-xs font-semibold text-[#101828]">
                        {customerUser.name}
                      </p>
                      <p className="truncate text-[11px] text-[#667085]">{customerUser.email}</p>
                    </div>
                    <Link
                      href="/customer/orders"
                      onClick={() => setAccountOpen(false)}
                      className="block rounded-md px-3 py-2 text-xs font-medium text-[#101828] hover:bg-[#F6F8F7]"
                    >
                      My Orders
                    </Link>
                    <Link
                      href="/customer/wishlist"
                      onClick={() => setAccountOpen(false)}
                      className="block rounded-md px-3 py-2 text-xs font-medium text-[#101828] hover:bg-[#F6F8F7]"
                    >
                      Wishlist
                    </Link>
                    <Link
                      href="/customer/addresses"
                      onClick={() => setAccountOpen(false)}
                      className="block rounded-md px-3 py-2 text-xs font-medium text-[#101828] hover:bg-[#F6F8F7]"
                    >
                      Saved Addresses
                    </Link>
                    <Link
                      href="/customer/profile"
                      onClick={() => setAccountOpen(false)}
                      className="block rounded-md px-3 py-2 text-xs font-medium text-[#101828] hover:bg-[#F6F8F7]"
                    >
                      My Profile
                    </Link>
                    <Link
                      href="/customer/support"
                      onClick={() => setAccountOpen(false)}
                      className="block rounded-md px-3 py-2 text-xs font-medium text-[#101828] hover:bg-[#F6F8F7]"
                    >
                      Help &amp; Support
                    </Link>
                    <div className="mt-1 border-t border-[#F2F4F7] pt-1">
                      <Link
                        href="/customer"
                        onClick={() => setAccountOpen(false)}
                        className="block rounded-md px-3 py-2 text-xs font-semibold text-[#075532] hover:bg-[#E8F5EC]"
                      >
                        Customer Account Hub
                      </Link>
                    </div>
                  </>
                ) : (
                  <>
                    <Link
                      href="/customer/login"
                      onClick={() => setAccountOpen(false)}
                      className="block rounded-md bg-[#075532] px-3 py-2 text-center text-xs font-semibold text-white hover:bg-[#086B3E]"
                    >
                      Customer Login
                    </Link>
                    <Link
                      href="/customer/register"
                      onClick={() => setAccountOpen(false)}
                      className="mt-1 block rounded-md border border-[#E2E8E5] px-3 py-2 text-center text-xs font-semibold text-[#101828] hover:bg-[#F6F8F7]"
                    >
                      Create Account
                    </Link>
                    <div className="mt-1.5 border-t border-[#F2F4F7] pt-1.5">
                      <Link
                        href="/track"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2 rounded-md px-3 py-1.5 text-xs text-[#344054] hover:bg-[#F6F8F7]"
                      >
                        <Truck className="h-3.5 w-3.5 text-[#075532]" aria-hidden="true" />
                        Track Order
                      </Link>
                      <Link
                        href="/factory/login"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2 rounded-md px-3 py-1.5 text-xs text-[#344054] hover:bg-[#F6F8F7]"
                      >
                        <Factory className="h-3.5 w-3.5 text-[#075532]" aria-hidden="true" />
                        Factory Portal
                      </Link>
                      <Link
                        href="/saas/login"
                        onClick={() => setAccountOpen(false)}
                        className="flex items-center gap-2 rounded-md px-3 py-1.5 text-xs text-[#344054] hover:bg-[#F6F8F7]"
                      >
                        <Laptop className="h-3.5 w-3.5 text-[#075532]" aria-hidden="true" />
                        Mera Vyapar Login
                      </Link>
                    </div>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Mobile Hamburger */}
          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileOpen}
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-[#101828] hover:bg-[#F6F8F7] lg:hidden"
          >
            {mobileOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Menu className="h-5 w-5" aria-hidden="true" />
            )}
          </button>
        </div>
      </div>

      {/* Green Category Navigation Bar */}
      <nav
        aria-label="Category navigation"
        className="relative w-full border-t border-[#064529] bg-[#075532] text-white"
      >
        <div className="mx-auto flex h-10 max-w-[1440px] items-center justify-between gap-4 px-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-1 overflow-x-auto sm:gap-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {/* All Categories button */}
            <div className="shrink-0">
              <button
                type="button"
                onClick={() => {
                  setAllCatsOpen((p) => !p);
                  setBusinessOpen(false);
                  setAccountOpen(false);
                  setLocationOpen(false);
                }}
                aria-expanded={allCatsOpen}
                className="inline-flex h-8 items-center gap-1.5 rounded bg-[#064529] px-3 text-xs font-semibold text-white transition-colors hover:bg-[#086B3E]"
              >
                <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
                <span>All Categories</span>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>

            {visibleNavCategories.map((cat) => (
              <Link
                key={cat.id}
                href={`/products?category=${encodeURIComponent(cat.slug)}`}
                className="shrink-0 whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium text-emerald-50 transition-colors hover:bg-[#086B3E] hover:text-white"
              >
                {cat.name}
              </Link>
            ))}

            <Link
              href="/products"
              className={cn(
                "shrink-0 whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium transition-colors hover:bg-[#086B3E] hover:text-white",
                pathname === "/products" ? "bg-[#086B3E] text-white" : "text-emerald-50"
              )}
            >
              All Products
            </Link>
            <Link
              href="/business"
              className="shrink-0 whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium text-emerald-50 transition-colors hover:bg-[#086B3E] hover:text-white"
            >
              Bulk Order
            </Link>
            <Link
              href="/track"
              className="hidden shrink-0 whitespace-nowrap rounded px-2.5 py-1 text-xs font-medium text-emerald-50 transition-colors hover:bg-[#086B3E] hover:text-white md:inline-block"
            >
              Track Order
            </Link>
          </div>

          <a
            href={MERA_VYAPAR_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="hidden shrink-0 items-center gap-1.5 rounded bg-white px-3 py-1 text-xs font-bold text-[#075532] transition-colors hover:bg-[#E8F5EC] sm:inline-flex"
          >
            <span>Mera Vyapar</span>
            <ExternalLink className="h-3 w-3" aria-hidden="true" />
          </a>
        </div>

        {/* All Categories dropdown (positioned outside overflow-x-auto so it never clips on PC or mobile) */}
        {allCatsOpen && (
          <div className="pointer-events-none absolute inset-x-0 top-full z-50 mx-auto max-w-[1440px] px-3 sm:px-6">
            <div
              role="menu"
              className="pointer-events-auto mt-1.5 w-[min(calc(100%-0rem),320px)] rounded-xl border border-[#E2E8E5] bg-white p-2 text-[#101828] shadow-xl sm:w-72"
            >
              <Link
                href="/products"
                onClick={() => setAllCatsOpen(false)}
                className="flex items-center justify-between rounded-lg bg-[#E8F5EC] px-3 py-2 text-xs font-semibold text-[#075532] hover:bg-[#d8efe0]"
              >
                <span>View All Products</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
              {categories.length > 0 ? (
                <div className="mt-1.5 max-h-72 space-y-0.5 overflow-y-auto">
                  {categories.map((cat) => (
                    <Link
                      key={cat.id}
                      href={`/products?category=${encodeURIComponent(cat.slug)}`}
                      onClick={() => setAllCatsOpen(false)}
                      className="flex items-center gap-2 rounded-lg px-3 py-2 text-xs font-medium text-[#344054] hover:bg-[#F6F8F7] hover:text-[#075532]"
                    >
                      <Package className="h-3.5 w-3.5 shrink-0 text-[#075532]/80" />
                      <span className="truncate">{cat.name}</span>
                    </Link>
                  ))}
                </div>
              ) : (
                <p className="px-3 py-2 text-[11px] text-[#667085]">
                  Categories will appear here as they are published.
                </p>
              )}
              <div className="mt-1.5 flex gap-2 border-t border-[#F2F4F7] pt-1.5 md:hidden">
                <Link
                  href="/business"
                  onClick={() => setAllCatsOpen(false)}
                  className="flex-1 rounded-lg border border-[#E2E8E5] px-2.5 py-1.5 text-center text-[11px] font-semibold text-[#344054]"
                >
                  Bulk Order
                </Link>
                <Link
                  href="/track"
                  onClick={() => setAllCatsOpen(false)}
                  className="flex-1 rounded-lg border border-[#E2E8E5] px-2.5 py-1.5 text-center text-[11px] font-semibold text-[#344054]"
                >
                  Track Order
                </Link>
              </div>
            </div>
          </div>
        )}
      </nav>

      {/* Mobile Animated Expanding Search Overlay */}
      <div
        aria-hidden={!mobileSearchOpen}
        className={cn(
          "fixed inset-x-0 top-0 z-[70] bg-white shadow-xl transition-all duration-200 ease-out md:hidden",
          mobileSearchOpen
            ? "pointer-events-auto translate-y-0 opacity-100"
            : "pointer-events-none -translate-y-full opacity-0"
        )}
      >
        <div className="flex h-[64px] items-center gap-2 border-b border-[#E2E8E5] px-2.5">
          <button
            type="button"
            onClick={() => setMobileSearchOpen(false)}
            aria-label="Close search"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-[#101828] hover:bg-[#F6F8F7]"
          >
            <ArrowLeft className="h-5 w-5" aria-hidden="true" />
          </button>
          <form
            onSubmit={handleSearchSubmit}
            className="flex flex-1 items-center overflow-hidden rounded-md border border-[#D0D5DD] bg-[#F6F8F7] transition-colors focus-within:border-[#075532] focus-within:bg-white focus-within:ring-1 focus-within:ring-[#075532]/20"
          >
            <div className="relative flex flex-1 items-center">
              <input
                ref={mobileSearchInputRef}
                type="search"
                value={searchQuery}
                onChange={(e) => handleSearchInputChange(e.target.value)}
                placeholder="Search paper plates, cups, bowls..."
                aria-label="Search packaging products"
                tabIndex={mobileSearchOpen ? 0 : -1}
                className="h-10 w-full border-0 bg-transparent pl-3 pr-8 text-sm text-[#101828] placeholder:text-[#667085] outline-none focus:outline-none focus-visible:outline-none focus:ring-0"
              />
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => {
                    handleSearchInputChange("");
                    mobileSearchInputRef.current?.focus();
                  }}
                  aria-label="Clear search"
                  className="absolute right-2 rounded-full p-0.5 text-[#667085] hover:bg-[#E2E8E5] hover:text-[#101828]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              ) : null}
            </div>
            <button
              type="submit"
              aria-label="Search"
              tabIndex={mobileSearchOpen ? 0 : -1}
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center bg-[#075532] text-white hover:bg-[#086B3E]"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>
        </div>

        <div className="max-h-[calc(100vh-64px)] overflow-y-auto overscroll-contain bg-white">
          {renderSearchPanelContent({ isMobile: true })}
        </div>
      </div>

      {/* Backdrop for mobile search overlay */}
      {mobileSearchOpen ? (
        <div
          aria-hidden="true"
          onClick={() => setMobileSearchOpen(false)}
          className="fixed inset-0 z-[65] bg-slate-900/35 backdrop-blur-[1px] transition-opacity duration-200 md:hidden"
        />
      ) : null}

      {/* Mobile Floating Centered Menu Modal */}
      {mobileOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/45 p-4 backdrop-blur-[2px] lg:hidden"
            onClick={() => setMobileOpen(false)}
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-label="Mobile menu"
              onClick={(e) => e.stopPropagation()}
              className="flex max-h-[85vh] w-full max-w-sm flex-col overflow-hidden rounded-2xl border border-[#E2E8E5] bg-white shadow-2xl animate-in fade-in zoom-in-95 duration-200"
            >
              <div className="flex items-center justify-between border-b border-[#E2E8E5] px-4 py-3">
                <span className="inline-flex items-center gap-2 font-heading text-base font-bold text-[#075532]">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-md bg-[#075532] text-xs font-extrabold text-white">
                    P
                  </span>
                  <span>{APP_IDENTITY.name} Menu</span>
                </span>
                <button
                  type="button"
                  onClick={() => setMobileOpen(false)}
                  aria-label="Close menu"
                  className="inline-flex h-8 w-8 items-center justify-center rounded-full text-[#667085] hover:bg-[#F6F8F7] hover:text-[#101828]"
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </button>
              </div>

              <nav
                aria-label="Mobile navigation"
                className="flex flex-1 flex-col gap-1 overflow-y-auto p-3"
              >
                <Link
                  href="/"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[#101828] hover:bg-[#E8F5EC]/60"
                >
                  <LayoutGrid className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                  <span>Home</span>
                </Link>
                <Link
                  href="/products"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[#101828] hover:bg-[#E8F5EC]/60"
                >
                  <Package className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                  <span>Browse Products</span>
                </Link>
                <Link
                  href="/customer/wishlist"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[#101828] hover:bg-[#E8F5EC]/60"
                >
                  <Heart className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                  <span>Wishlist</span>
                </Link>
                <Link
                  href="/cart"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-medium text-[#101828] hover:bg-[#E8F5EC]/60"
                >
                  <span className="flex items-center gap-3">
                    <ShoppingCart className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                    <span>Shopping Cart</span>
                  </span>
                  {itemCount > 0 ? (
                    <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#075532] px-1.5 text-[11px] font-bold text-white">
                      {itemCount > 99 ? "99+" : itemCount}
                    </span>
                  ) : null}
                </Link>
                <Link
                  href="/business"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[#101828] hover:bg-[#E8F5EC]/60"
                >
                  <Building2 className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                  <span>Wholesale &amp; Bulk Orders</span>
                </Link>
                <Link
                  href="/manufacturing"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[#101828] hover:bg-[#E8F5EC]/60"
                >
                  <Factory className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                  <span>Manufacturing</span>
                </Link>
                <Link
                  href="/track"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium text-[#101828] hover:bg-[#E8F5EC]/60"
                >
                  <Truck className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                  <span>Track Order</span>
                </Link>
                <a
                  href={MERA_VYAPAR_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => setMobileOpen(false)}
                  className="flex items-center justify-between rounded-lg px-3 py-2.5 text-sm font-semibold text-[#075532] hover:bg-[#E8F5EC]"
                >
                  <span className="flex items-center gap-3">
                    <Laptop className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                    <span>Mera Vyapar</span>
                  </span>
                  <ExternalLink className="h-4 w-4" aria-hidden="true" />
                </a>

                <div className="mt-2 flex flex-col gap-2 border-t border-[#E2E8E5] pt-3">
                  {customerUser ? (
                    <Link
                      href="/customer"
                      onClick={() => setMobileOpen(false)}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-lg bg-[#075532] px-4 text-sm font-semibold text-white hover:bg-[#086B3E]"
                    >
                      <User className="h-4 w-4" aria-hidden="true" />
                      <span>My Account ({firstName})</span>
                    </Link>
                  ) : (
                    <>
                      <Link
                        href="/customer/login"
                        onClick={() => setMobileOpen(false)}
                        className="inline-flex h-10 items-center justify-center rounded-lg bg-[#075532] px-4 text-sm font-semibold text-white hover:bg-[#086B3E]"
                      >
                        Customer Login
                      </Link>
                      <Link
                        href="/customer/register"
                        onClick={() => setMobileOpen(false)}
                        className="inline-flex h-10 items-center justify-center rounded-lg border border-[#E2E8E5] px-4 text-sm font-semibold text-[#101828] hover:bg-[#F6F8F7]"
                      >
                        Create Account
                      </Link>
                    </>
                  )}
                  <Link
                    href="/factory/login"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex h-9 items-center justify-center rounded-lg text-xs font-medium text-[#475467] hover:bg-[#F6F8F7]"
                  >
                    Factory Portal Login
                  </Link>
                </div>
              </nav>
            </div>
          </div>,
          document.body
        )}
    </header>
  );
}
