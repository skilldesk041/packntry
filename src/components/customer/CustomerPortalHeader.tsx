"use client";

import {
  Bell,
  Heart,
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  ShoppingCart,
  X,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { useCustomerCart } from "@/components/customer/CustomerCartContext";
import { useCustomerPortal } from "@/components/customer/CustomerPortalContext";
import { CustomerProfileDropdown } from "@/components/customer/CustomerProfileDropdown";
import { ProductImage } from "@/components/shared/ProductImage";
import { formatINR } from "@/lib/utils";

interface SearchSuggestion {
  id: string;
  slug: string;
  name: string;
  publicPriceInr: string | null;
  categoryName: string;
  imageUrl: string | null;
}

export interface CustomerPortalHeaderProps {
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenMobile: () => void;
  signOutRedirectTo?: string;
}

export function CustomerPortalHeader({
  collapsed,
  onToggleCollapse,
  onOpenMobile,
  signOutRedirectTo = "/customer/login",
}: CustomerPortalHeaderProps) {
  const router = useRouter();
  const { itemCount } = useCustomerCart();
  const { profile, wishlistCount, unreadNotifications } = useCustomerPortal();

  const [query, setQuery] = useState("");
  const [suggestions, setSuggestions] = useState<SearchSuggestion[]>([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [mobileSearchOpen, setMobileSearchOpen] = useState(false);
  const [loadingSearch, setLoadingSearch] = useState(false);
  const searchRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoadingSearch(true);
      try {
        const res = await fetch(
          `/api/public/products?q=${encodeURIComponent(trimmed)}&pageSize=5`,
          { signal: controller.signal }
        );
        if (!res.ok) return;
        const json = (await res.json()) as {
          items?: Array<{
            id: string;
            slug: string;
            name: string;
            publicPriceInr: string | null;
            categoryName?: string;
            images?: Array<{ url?: string }>;
          }>;
        };
        setSuggestions(
          (json.items ?? []).slice(0, 5).map((item) => ({
            id: item.id,
            slug: item.slug,
            name: item.name,
            publicPriceInr: item.publicPriceInr,
            categoryName: item.categoryName ?? "Packaging",
            imageUrl: item.images?.[0]?.url ?? null,
          }))
        );
      } catch {
        // Ignore aborted or failed suggestion requests
      } finally {
        setLoadingSearch(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSuggestions(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  function handleSearchSubmit(event: FormEvent) {
    event.preventDefault();
    const trimmed = query.trim();
    setShowSuggestions(false);
    setMobileSearchOpen(false);
    if (trimmed) {
      router.push(`/customer/products?q=${encodeURIComponent(trimmed)}`);
    } else {
      router.push("/customer/products");
    }
  }

  return (
    <header className="relative z-[var(--z-sticky)] shrink-0 bg-brand-primary text-white shadow-sm">
      <div className="flex h-14 items-center justify-between gap-2 px-3 sm:h-16 sm:gap-4 sm:px-6">
        {/* Left: Menu + Logo */}
        <div className="flex min-w-0 items-center gap-2 sm:gap-3">
          <button
            type="button"
            onClick={onOpenMobile}
            aria-label="Open navigation menu"
            className="inline-flex h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/90 transition-colors hover:bg-white/10 lg:hidden"
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onToggleCollapse}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden h-9 w-9 shrink-0 items-center justify-center rounded-lg text-white/90 transition-colors hover:bg-white/10 lg:inline-flex"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
          <Link href="/customer" className="flex min-w-0 items-center gap-2">
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#22c55e] font-heading text-sm font-extrabold text-brand-deep shadow-sm">
              P
            </span>
            <span className="truncate font-heading text-lg font-bold tracking-tight text-white">
              PacknTry
            </span>
          </Link>
        </div>

        {/* Center: Desktop Global Product Search */}
        <div ref={searchRef} className="relative hidden max-w-md flex-1 md:block">
          <form onSubmit={handleSearchSubmit} className="relative">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/70"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => {
                const next = e.target.value;
                setQuery(next);
                if (next.trim().length < 2) {
                  setSuggestions([]);
                }
                setShowSuggestions(true);
              }}
              onFocus={() => setShowSuggestions(true)}
              placeholder="Search cups, plates, bowls, packaging..."
              aria-label="Search PacknTry products"
              className="h-9 w-full rounded-full border border-white/20 bg-white/10 pl-9 pr-4 text-sm text-white placeholder:text-white/65 focus:border-white/50 focus:bg-white/15 focus:outline-none"
            />
          </form>

          {showSuggestions && query.trim().length >= 2 && (
            <div className="absolute inset-x-0 top-full z-[var(--z-dropdown)] mt-1.5 overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface text-foreground shadow-lg">
              {loadingSearch && suggestions.length === 0 ? (
                <p className="px-4 py-3 text-xs text-muted-foreground">Searching products...</p>
              ) : suggestions.length === 0 ? (
                <p className="px-4 py-3 text-xs text-muted-foreground">
                  No published products matched &ldquo;{query.trim()}&rdquo;.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {suggestions.map((s) => (
                    <li key={s.id}>
                      <Link
                        href={`/customer/products?q=${encodeURIComponent(s.name)}`}
                        onClick={() => {
                          setShowSuggestions(false);
                          setQuery("");
                        }}
                        className="flex items-center gap-3 px-3.5 py-2.5 text-sm transition-colors hover:bg-muted-surface"
                      >
                        <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-md border border-border bg-muted-surface">
                          <ProductImage
                            src={s.imageUrl}
                            alt={s.name}
                            sizes="36px"
                            iconClassName="h-4 w-4"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-foreground">{s.name}</p>
                          <p className="text-[11px] text-muted-foreground">{s.categoryName}</p>
                        </div>
                        <span className="shrink-0 text-xs font-semibold tabular-nums text-brand-primary">
                          {Number(s.publicPriceInr ?? 0) > 0
                            ? formatINR(s.publicPriceInr)
                            : "Quote"}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* Right: Search (mobile), Wishlist (desktop), Notifications (desktop), Cart, Profile */}
        <div className="flex shrink-0 items-center gap-1 sm:gap-2">
          <button
            type="button"
            onClick={() => setMobileSearchOpen((prev) => !prev)}
            aria-label="Search products"
            className="inline-flex h-9 w-9 items-center justify-center rounded-full text-white/90 transition-colors hover:bg-white/10 md:hidden"
          >
            {mobileSearchOpen ? (
              <X className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Search className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          <Link
            href="/customer/wishlist"
            aria-label={`Wishlist (${wishlistCount} saved)`}
            className="relative hidden h-9 w-9 items-center justify-center rounded-full text-white/90 transition-colors hover:bg-white/10 sm:inline-flex"
          >
            <Heart className="h-5 w-5" aria-hidden="true" />
            {wishlistCount > 0 && (
              <span className="absolute right-0.5 top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-none text-white tabular-nums">
                {wishlistCount > 99 ? "99+" : wishlistCount}
              </span>
            )}
          </Link>

          <Link
            href="/customer/notifications"
            aria-label={`Notifications (${unreadNotifications} unread)`}
            className="relative hidden h-9 w-9 items-center justify-center rounded-full text-white/90 transition-colors hover:bg-white/10 sm:inline-flex"
          >
            <Bell className="h-5 w-5" aria-hidden="true" />
            {unreadNotifications > 0 && (
              <span className="absolute right-0.5 top-0.5 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-rose-500 px-1 text-[10px] font-bold leading-none text-white tabular-nums">
                {unreadNotifications > 99 ? "99+" : unreadNotifications}
              </span>
            )}
          </Link>

          <Link
            href="/customer/cart"
            aria-label={`Shopping cart (${itemCount} items)`}
            className="relative inline-flex h-9 w-9 items-center justify-center rounded-full text-white/90 transition-colors hover:bg-white/10"
          >
            <ShoppingCart className="h-5 w-5" aria-hidden="true" />
            {itemCount > 0 && (
              <span className="absolute right-0 top-0 inline-flex h-4 min-w-4 items-center justify-center rounded-full bg-[#f59e0b] px-1 text-[10px] font-bold leading-none text-brand-deep tabular-nums">
                {itemCount > 99 ? "99+" : itemCount}
              </span>
            )}
          </Link>

          <CustomerProfileDropdown profile={profile} signOutRedirectTo={signOutRedirectTo} />
        </div>
      </div>

      {/* Expandable Mobile Search Bar */}
      {mobileSearchOpen && (
        <div className="border-t border-white/15 bg-brand-primary px-3 py-2.5 md:hidden">
          <form onSubmit={handleSearchSubmit} className="relative flex gap-2">
            <div className="relative flex-1">
              <Search
                className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/70"
                aria-hidden="true"
              />
              <input
                type="search"
                autoFocus
                value={query}
                onChange={(e) => {
                  const next = e.target.value;
                  setQuery(next);
                  if (next.trim().length < 2) setSuggestions([]);
                }}
                placeholder="Search packaging products..."
                aria-label="Search PacknTry products"
                className="h-9 w-full rounded-full border border-white/25 bg-white/15 pl-9 pr-3 text-sm text-white placeholder:text-white/70 focus:border-white focus:outline-none"
              />
            </div>
            <button
              type="submit"
              className="rounded-full bg-white px-4 text-xs font-semibold text-brand-primary"
            >
              Go
            </button>
          </form>
          {query.trim().length >= 2 && (
            <div className="mt-2 overflow-hidden rounded-xl border border-border bg-surface text-foreground shadow-lg">
              {loadingSearch && suggestions.length === 0 ? (
                <p className="px-4 py-3 text-xs text-muted-foreground">Searching products...</p>
              ) : suggestions.length === 0 ? (
                <p className="px-4 py-3 text-xs text-muted-foreground">
                  No published products matched &ldquo;{query.trim()}&rdquo;.
                </p>
              ) : (
                <ul className="divide-y divide-border">
                  {suggestions.map((s) => (
                    <li key={s.id}>
                      <Link
                        href={`/customer/products?q=${encodeURIComponent(s.name)}`}
                        onClick={() => {
                          setMobileSearchOpen(false);
                          setQuery("");
                        }}
                        className="flex items-center gap-3 px-3.5 py-2.5 text-sm transition-colors hover:bg-muted-surface"
                      >
                        <div className="relative h-9 w-9 shrink-0 overflow-hidden rounded-md border border-border bg-muted-surface">
                          <ProductImage
                            src={s.imageUrl}
                            alt={s.name}
                            sizes="36px"
                            iconClassName="h-4 w-4"
                          />
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate font-medium text-foreground">{s.name}</p>
                          <p className="text-[11px] text-muted-foreground">{s.categoryName}</p>
                        </div>
                        <span className="shrink-0 text-xs font-semibold tabular-nums text-brand-primary">
                          {Number(s.publicPriceInr ?? 0) > 0
                            ? formatINR(s.publicPriceInr)
                            : "Quote"}
                        </span>
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>
      )}
    </header>
  );
}
