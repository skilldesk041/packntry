"use client";

import {
  ArrowRight,
  Building2,
  ChevronDown,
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
import { useCustomerCart } from "@/components/customer/CustomerCartContext";
import { ProductImage } from "@/components/shared/ProductImage";
import { APP_IDENTITY } from "@/config/app";
import { cn, formatINR } from "@/lib/utils";
import type {
  PublicCategorySummary,
  PublicProductSummary,
} from "@/modules/commerce/public-catalogue";

const LOCATION_STORAGE_KEY = "packntry_delivery_pincode_v1";
const MERA_VYAPAR_URL = "https://vyapar.sbci.online/";
const pinListeners = new Set<() => void>();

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
  const [pinDraft, setPinDraft] = useState("");
  const [pinError, setPinError] = useState("");

  const [searchQuery, setSearchQuery] = useState("");
  const [suggestionsOpen, setSuggestionsOpen] = useState(false);
  const [suggestions, setSuggestions] = useState<PublicProductSummary[]>([]);
  const [searching, setSearching] = useState(false);

  const [customerUser, setCustomerUser] = useState<HeaderUser | null>(null);

  const headerRef = useRef<HTMLElement>(null);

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

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setSuggestionsOpen(false);
    setMobileOpen(false);
    router.push(trimmed ? `/products?search=${encodeURIComponent(trimmed)}` : "/products");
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
              <div
                className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/35 p-4 backdrop-blur-[3px] transition-opacity duration-200"
                onClick={() => setLocationOpen(false)}
              >
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-label="Delivery PIN code"
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-md rounded-2xl border border-[#E2E8E5] bg-white p-5 shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-200"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-sm font-bold text-[#101828]">Delivery PIN Code</p>
                      <p className="mt-0.5 text-xs text-[#667085]">
                        Save your PIN code for faster checkout. Serviceability is confirmed at
                        checkout.
                      </p>
                    </div>
                    <button
                      type="button"
                      aria-label="Close delivery PIN popup"
                      onClick={() => setLocationOpen(false)}
                      className="rounded-full p-1 text-[#667085] hover:bg-[#F6F8F7] hover:text-[#101828]"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <form onSubmit={handleSavePin} className="mt-4 flex gap-2">
                    <input
                      type="text"
                      inputMode="numeric"
                      maxLength={6}
                      value={pinDraft}
                      onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, "").slice(0, 6))}
                      placeholder="e.g. 224234"
                      aria-label="6-digit Indian PIN code"
                      autoFocus
                      className="h-10 flex-1 rounded-lg border border-[#E2E8E5] px-3 text-sm text-[#101828] focus:border-[#075532] focus:outline-none"
                    />
                    <button
                      type="submit"
                      className="h-10 rounded-lg bg-[#075532] px-4 text-xs font-semibold text-white hover:bg-[#086B3E]"
                    >
                      Save
                    </button>
                  </form>
                  {pinError ? <p className="mt-2 text-xs text-rose-600">{pinError}</p> : null}
                  {savedPin ? (
                    <button
                      type="button"
                      onClick={handleClearPin}
                      className="mt-3 text-xs font-medium text-[#667085] hover:text-[#101828] hover:underline"
                    >
                      Clear saved PIN code
                    </button>
                  ) : null}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Center: Search Bar */}
        <div className="relative hidden flex-1 md:block md:max-w-xl lg:max-w-2xl">
          <form onSubmit={handleSearchSubmit} className="flex w-full items-center">
            <div className="relative flex flex-1 items-center">
              <Search
                className="pointer-events-none absolute left-3 h-4 w-4 text-[#667085]"
                aria-hidden="true"
              />
              <input
                type="search"
                value={searchQuery}
                onFocus={() => {
                  if (searchQuery.trim().length >= 2) setSuggestionsOpen(true);
                }}
                onChange={(e) => {
                  const val = e.target.value;
                  setSearchQuery(val);
                  if (val.trim().length < 2) {
                    setSuggestions([]);
                    setSearching(false);
                    setSuggestionsOpen(false);
                  } else {
                    setSuggestionsOpen(true);
                  }
                }}
                placeholder="Search for paper plates, cups, bowls, containers..."
                aria-label="Search packaging products"
                className="h-10 w-full rounded-l-md border border-r-0 border-[#D0D5DD] bg-[#F6F8F7] pl-9 pr-3 text-sm text-[#101828] placeholder:text-[#667085] focus:border-[#075532] focus:bg-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              aria-label="Search"
              className="inline-flex h-10 w-11 shrink-0 items-center justify-center rounded-r-md bg-[#075532] text-white transition-colors hover:bg-[#086B3E]"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>
          </form>

          {suggestionsOpen && searchQuery.trim().length >= 2 && (
            <div className="absolute left-0 right-0 top-full z-50 mt-1.5 overflow-hidden rounded-lg border border-[#E2E8E5] bg-white shadow-lg">
              {searching ? (
                <div className="px-4 py-3 text-xs text-[#667085]">Searching products...</div>
              ) : suggestions.length === 0 ? (
                <div className="px-4 py-3 text-xs text-[#667085]">
                  No products found for &ldquo;{searchQuery.trim()}&rdquo;.{" "}
                  <Link
                    href={`/products?search=${encodeURIComponent(searchQuery.trim())}`}
                    onClick={() => setSuggestionsOpen(false)}
                    className="font-semibold text-[#075532] hover:underline"
                  >
                    Browse catalogue
                  </Link>
                </div>
              ) : (
                <ul className="divide-y divide-[#F2F4F7]">
                  {suggestions.map((item) => {
                    const price = Number(item.publicPriceInr ?? 0);
                    return (
                      <li key={item.id}>
                        <Link
                          href={`/products/${encodeURIComponent(item.slug)}`}
                          onClick={() => setSuggestionsOpen(false)}
                          className="flex items-center gap-3 px-3.5 py-2 transition-colors hover:bg-[#F6F8F7]"
                        >
                          <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded border border-[#E2E8E5] bg-white">
                            <ProductImage src={item.images[0]?.url} alt={item.name} sizes="36px" />
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-xs font-semibold text-[#101828]">
                              {item.name}
                            </p>
                            <p className="truncate text-[11px] text-[#667085]">
                              {item.categoryName}
                            </p>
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
                    <Link
                      href={`/products?search=${encodeURIComponent(searchQuery.trim())}`}
                      onClick={() => setSuggestionsOpen(false)}
                      className="flex items-center justify-center gap-1 bg-[#F6F8F7] px-3 py-2 text-xs font-semibold text-[#075532] hover:bg-[#E8F5EC]"
                    >
                      <span>View all results for &ldquo;{searchQuery.trim()}&rdquo;</span>
                      <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                    </Link>
                  </li>
                </ul>
              )}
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
                className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/35 p-4 backdrop-blur-[3px] transition-opacity duration-200"
                onClick={() => setBusinessOpen(false)}
              >
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-label="For Business options"
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-md rounded-2xl border border-[#E2E8E5] bg-white p-4 shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-200"
                >
                  <div className="mb-2 flex items-center justify-between px-1">
                    <p className="text-sm font-bold text-[#101828]">For Business</p>
                    <button
                      type="button"
                      aria-label="Close business popup"
                      onClick={() => setBusinessOpen(false)}
                      className="rounded-full p-1 text-[#667085] hover:bg-[#F6F8F7] hover:text-[#101828]"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  <div className="space-y-1">
                    {BUSINESS_MENU_ITEMS.map((item) => {
                      const Icon = item.icon;
                      return (
                        <Link
                          key={item.href}
                          href={item.href}
                          onClick={() => setBusinessOpen(false)}
                          className="flex items-start gap-3 rounded-xl px-3 py-2.5 transition-colors hover:bg-[#E8F5EC]/60"
                        >
                          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#E8F5EC] text-[#075532]">
                            <Icon className="h-4 w-4" aria-hidden="true" />
                          </span>
                          <div>
                            <p className="text-sm font-semibold text-[#101828]">{item.label}</p>
                            <p className="text-xs text-[#667085]">{item.desc}</p>
                          </div>
                        </Link>
                      );
                    })}
                  </div>
                </div>
              </div>
            )}
          </div>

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
                className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/35 p-4 backdrop-blur-[3px] transition-opacity duration-200"
                onClick={() => setAccountOpen(false)}
              >
                <div
                  role="dialog"
                  aria-modal="true"
                  aria-label="Account menu"
                  onClick={(e) => e.stopPropagation()}
                  className="w-full max-w-sm rounded-2xl border border-[#E2E8E5] bg-white p-4 shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-200"
                >
                  <div className="mb-3 flex items-center justify-between px-1">
                    <p className="text-sm font-bold text-[#101828]">
                      {customerUser ? customerUser.name : "Your Account"}
                    </p>
                    <button
                      type="button"
                      aria-label="Close account popup"
                      onClick={() => setAccountOpen(false)}
                      className="rounded-full p-1 text-[#667085] hover:bg-[#F6F8F7] hover:text-[#101828]"
                    >
                      <X className="h-4 w-4" aria-hidden="true" />
                    </button>
                  </div>
                  {customerUser ? (
                    <div className="space-y-1">
                      <p className="mb-2 truncate px-1 text-xs text-[#667085]">
                        {customerUser.email}
                      </p>
                      <Link
                        href="/customer/orders"
                        onClick={() => setAccountOpen(false)}
                        className="block rounded-lg px-3 py-2 text-sm font-medium text-[#101828] hover:bg-[#F6F8F7]"
                      >
                        My Orders
                      </Link>
                      <Link
                        href="/customer/wishlist"
                        onClick={() => setAccountOpen(false)}
                        className="block rounded-lg px-3 py-2 text-sm font-medium text-[#101828] hover:bg-[#F6F8F7]"
                      >
                        Wishlist
                      </Link>
                      <Link
                        href="/customer/addresses"
                        onClick={() => setAccountOpen(false)}
                        className="block rounded-lg px-3 py-2 text-sm font-medium text-[#101828] hover:bg-[#F6F8F7]"
                      >
                        Saved Addresses
                      </Link>
                      <Link
                        href="/customer/profile"
                        onClick={() => setAccountOpen(false)}
                        className="block rounded-lg px-3 py-2 text-sm font-medium text-[#101828] hover:bg-[#F6F8F7]"
                      >
                        My Profile
                      </Link>
                      <Link
                        href="/customer/support"
                        onClick={() => setAccountOpen(false)}
                        className="block rounded-lg px-3 py-2 text-sm font-medium text-[#101828] hover:bg-[#F6F8F7]"
                      >
                        Help &amp; Support
                      </Link>
                      <div className="mt-2 border-t border-[#F2F4F7] pt-2">
                        <Link
                          href="/customer"
                          onClick={() => setAccountOpen(false)}
                          className="block rounded-lg bg-[#E8F5EC] px-3 py-2 text-center text-sm font-semibold text-[#075532] hover:bg-[#d8efe0]"
                        >
                          Customer Account Hub
                        </Link>
                      </div>
                    </div>
                  ) : (
                    <>
                      <Link
                        href="/customer/login"
                        onClick={() => setAccountOpen(false)}
                        className="block rounded-lg bg-[#075532] px-4 py-2.5 text-center text-sm font-semibold text-white hover:bg-[#086B3E]"
                      >
                        Customer Login
                      </Link>
                      <Link
                        href="/customer/register"
                        onClick={() => setAccountOpen(false)}
                        className="mt-2 block rounded-lg border border-[#E2E8E5] px-4 py-2.5 text-center text-sm font-semibold text-[#101828] hover:bg-[#F6F8F7]"
                      >
                        Create Account
                      </Link>
                      <div className="mt-3 space-y-1 border-t border-[#F2F4F7] pt-2">
                        <Link
                          href="/track"
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#344054] hover:bg-[#F6F8F7]"
                        >
                          <Truck className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                          Track Order
                        </Link>
                        <Link
                          href="/factory/login"
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#344054] hover:bg-[#F6F8F7]"
                        >
                          <Factory className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                          Factory Portal
                        </Link>
                        <Link
                          href="/saas/login"
                          onClick={() => setAccountOpen(false)}
                          className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-[#344054] hover:bg-[#F6F8F7]"
                        >
                          <Laptop className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                          Mera Vyapar Login
                        </Link>
                      </div>
                    </>
                  )}
                </div>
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
        className="w-full border-t border-[#064529] bg-[#075532] text-white"
      >
        <div className="mx-auto flex h-10 max-w-[1440px] items-center justify-between gap-4 px-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-1 overflow-x-auto sm:gap-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
            {/* All Categories dropdown */}
            <div className="relative shrink-0">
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

              {allCatsOpen && (
                <div
                  className="fixed inset-0 z-[60] flex items-end justify-center bg-slate-900/35 p-4 backdrop-blur-[3px] transition-opacity duration-200"
                  onClick={() => setAllCatsOpen(false)}
                >
                  <div
                    role="dialog"
                    aria-modal="true"
                    aria-label="All product categories"
                    onClick={(e) => e.stopPropagation()}
                    className="w-full max-w-lg rounded-2xl border border-[#E2E8E5] bg-white p-5 text-[#101828] shadow-2xl animate-in fade-in slide-in-from-bottom-4 duration-200"
                  >
                    <div className="mb-3 flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#E8F5EC] text-[#075532]">
                          <LayoutGrid className="h-4 w-4" aria-hidden="true" />
                        </span>
                        <h2 className="text-sm font-bold text-[#101828]">All Categories</h2>
                      </div>
                      <button
                        type="button"
                        aria-label="Close categories popup"
                        onClick={() => setAllCatsOpen(false)}
                        className="rounded-full p-1 text-[#667085] hover:bg-[#F6F8F7] hover:text-[#101828]"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    <Link
                      href="/products"
                      onClick={() => setAllCatsOpen(false)}
                      className="flex items-center justify-between rounded-xl bg-[#E8F5EC] px-4 py-2.5 text-sm font-semibold text-[#075532] transition-colors hover:bg-[#d8efe0]"
                    >
                      <span>View All Products</span>
                      <ArrowRight className="h-4 w-4" aria-hidden="true" />
                    </Link>

                    {categories.length > 0 ? (
                      <div className="mt-3 grid max-h-72 grid-cols-1 gap-1.5 overflow-y-auto sm:grid-cols-2">
                        {categories.map((cat) => (
                          <Link
                            key={cat.id}
                            href={`/products?category=${encodeURIComponent(cat.slug)}`}
                            onClick={() => setAllCatsOpen(false)}
                            className="flex items-center gap-2.5 rounded-xl border border-[#E2E8E5] px-3 py-2.5 text-xs font-semibold text-[#344054] transition-colors hover:border-[#075532] hover:bg-[#E8F5EC]/60 hover:text-[#075532]"
                          >
                            <Package className="h-4 w-4 shrink-0 text-[#075532]" />
                            <span className="truncate">{cat.name}</span>
                          </Link>
                        ))}
                      </div>
                    ) : (
                      <p className="mt-3 px-1 py-2 text-xs text-[#667085]">
                        Categories will appear here as they are published.
                      </p>
                    )}

                    <div className="mt-3 flex flex-wrap gap-2 border-t border-[#F2F4F7] pt-3">
                      <Link
                        href="/business"
                        onClick={() => setAllCatsOpen(false)}
                        className="rounded-lg border border-[#E2E8E5] px-3 py-1.5 text-xs font-semibold text-[#344054] hover:border-[#075532] hover:text-[#075532]"
                      >
                        Bulk Order
                      </Link>
                      <Link
                        href="/track"
                        onClick={() => setAllCatsOpen(false)}
                        className="rounded-lg border border-[#E2E8E5] px-3 py-1.5 text-xs font-semibold text-[#344054] hover:border-[#075532] hover:text-[#075532]"
                      >
                        Track Order
                      </Link>
                    </div>
                  </div>
                </div>
              )}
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
      </nav>

      {/* Mobile Search Bar */}
      <div className="border-t border-[#E2E8E5] bg-white px-3 py-2 md:hidden">
        <form onSubmit={handleSearchSubmit} className="flex items-center">
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search paper plates, cups, bowls..."
            aria-label="Search packaging products"
            className="h-9 flex-1 rounded-l-md border border-r-0 border-[#D0D5DD] bg-[#F6F8F7] px-3 text-xs text-[#101828] focus:border-[#075532] focus:bg-white focus:outline-none"
          />
          <button
            type="submit"
            aria-label="Search"
            className="inline-flex h-9 w-10 items-center justify-center rounded-r-md bg-[#075532] text-white"
          >
            <Search className="h-4 w-4" aria-hidden="true" />
          </button>
        </form>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="border-t border-[#E2E8E5] bg-white px-4 py-4 shadow-lg lg:hidden">
          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            <Link
              href="/"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2 text-sm font-medium text-[#101828] hover:bg-[#F6F8F7]"
            >
              Home
            </Link>
            <Link
              href="/products"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2 text-sm font-medium text-[#101828] hover:bg-[#F6F8F7]"
            >
              Browse Products
            </Link>
            <Link
              href="/customer/wishlist"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2 text-sm font-medium text-[#101828] hover:bg-[#F6F8F7]"
            >
              Wishlist
            </Link>
            <Link
              href="/cart"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2 text-sm font-medium text-[#101828] hover:bg-[#F6F8F7]"
            >
              Shopping Cart ({itemCount})
            </Link>
            <Link
              href="/business"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2 text-sm font-medium text-[#101828] hover:bg-[#F6F8F7]"
            >
              Wholesale &amp; Bulk Orders
            </Link>
            <Link
              href="/manufacturing"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2 text-sm font-medium text-[#101828] hover:bg-[#F6F8F7]"
            >
              Manufacturing
            </Link>
            <Link
              href="/track"
              onClick={() => setMobileOpen(false)}
              className="rounded-md px-3 py-2 text-sm font-medium text-[#101828] hover:bg-[#F6F8F7]"
            >
              Track Order
            </Link>
            <a
              href={MERA_VYAPAR_URL}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => setMobileOpen(false)}
              className="inline-flex items-center justify-between rounded-md px-3 py-2 text-sm font-semibold text-[#075532] hover:bg-[#E8F5EC]"
            >
              <span>Mera Vyapar</span>
              <ExternalLink className="h-4 w-4" aria-hidden="true" />
            </a>

            <div className="mt-3 flex flex-col gap-2 border-t border-[#E2E8E5] pt-3">
              {customerUser ? (
                <Link
                  href="/customer"
                  onClick={() => setMobileOpen(false)}
                  className="inline-flex h-10 items-center justify-center rounded-md bg-[#075532] px-4 text-sm font-semibold text-white"
                >
                  My Account ({firstName})
                </Link>
              ) : (
                <>
                  <Link
                    href="/customer/login"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex h-10 items-center justify-center rounded-md bg-[#075532] px-4 text-sm font-semibold text-white"
                  >
                    Customer Login
                  </Link>
                  <Link
                    href="/customer/register"
                    onClick={() => setMobileOpen(false)}
                    className="inline-flex h-10 items-center justify-center rounded-md border border-[#E2E8E5] px-4 text-sm font-semibold text-[#101828]"
                  >
                    Create Account
                  </Link>
                </>
              )}
              <Link
                href="/factory/login"
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-9 items-center justify-center rounded-md text-xs font-medium text-[#475467] hover:bg-[#F6F8F7]"
              >
                Factory Portal Login
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
