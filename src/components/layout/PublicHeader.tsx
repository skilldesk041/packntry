"use client";

import { ArrowRight, ChevronDown, Menu, Search, User, X } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { APP_IDENTITY } from "@/config/app";
import { cn } from "@/lib/utils";
import type { PublicCategorySummary } from "@/modules/commerce/public-catalogue";

const NAV_LINKS = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Products", hasDropdown: true },
  { href: "/manufacturing", label: "Manufacturing" },
  { href: "/business", label: "Wholesale" },
  { href: "/business-software", label: "Business Software" },
  { href: "/about", label: "About Us" },
  { href: "/contact", label: "Contact" },
];

const LOGIN_PORTALS = [
  { href: "/customer/login", label: "Customer Portal", desc: "B2B & retail orders" },
  { href: "/saas/login", label: "Mera Vyapar SaaS", desc: "Software subscriptions" },
  { href: "/factory/login", label: "Factory Portal", desc: "Authorized staff only" },
];

export function PublicHeader({ categories = [] }: { categories?: PublicCategorySummary[] }) {
  const pathname = usePathname();
  const router = useRouter();
  const [mobileOpen, setMobileOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [productsOpen, setProductsOpen] = useState(false);
  const [loginOpen, setLoginOpen] = useState(false);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");

  const headerRef = useRef<HTMLElement>(null);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 12);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setProductsOpen(false);
        setLoginOpen(false);
        setSearchOpen(false);
        setMobileOpen(false);
      }
    };
    const onClickOutside = (e: MouseEvent) => {
      if (headerRef.current && !headerRef.current.contains(e.target as Node)) {
        setProductsOpen(false);
        setLoginOpen(false);
        setSearchOpen(false);
      }
    };
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("mousedown", onClickOutside);
    return () => {
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("mousedown", onClickOutside);
    };
  }, []);

  function handleSearchSubmit(e: React.FormEvent) {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    setSearchOpen(false);
    setMobileOpen(false);
    router.push(trimmed ? `/products?search=${encodeURIComponent(trimmed)}` : "/products");
  }

  return (
    <header
      ref={headerRef}
      className={cn(
        "sticky top-0 z-[var(--z-sticky)] border-b transition-[background-color,box-shadow,border-color] duration-200",
        scrolled
          ? "border-border bg-surface/95 shadow-sm backdrop-blur-md"
          : "border-border/80 bg-surface"
      )}
    >
      <div className="mx-auto flex h-16 max-w-[var(--public-max-width)] items-center justify-between gap-4 px-4 sm:px-6">
        <Link
          href="/"
          className="flex shrink-0 items-center gap-2.5 font-heading text-lg font-bold tracking-tight text-brand-primary"
        >
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-[var(--radius-md)] bg-brand-primary text-xs font-bold text-white">
            P
          </span>
          <span className="flex flex-col leading-none">
            <span>{APP_IDENTITY.name}</span>
            <span className="text-[10px] font-medium tracking-normal text-muted-foreground">
              Packaging &amp; Business Tech
            </span>
          </span>
        </Link>

        <nav aria-label="Primary navigation" className="hidden items-center gap-5 xl:flex">
          {NAV_LINKS.map((link) => {
            const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
            if (link.hasDropdown) {
              return (
                <div key={link.href} className="relative">
                  <button
                    type="button"
                    aria-expanded={productsOpen}
                    aria-haspopup="menu"
                    onClick={() => {
                      setProductsOpen((p) => !p);
                      setLoginOpen(false);
                      setSearchOpen(false);
                    }}
                    className={cn(
                      "inline-flex items-center gap-1 text-sm font-medium transition-colors duration-150",
                      active ? "text-brand-primary" : "text-muted-foreground hover:text-foreground"
                    )}
                  >
                    <span>{link.label}</span>
                    <ChevronDown
                      className={cn(
                        "h-3.5 w-3.5 transition-transform duration-150",
                        productsOpen && "rotate-180"
                      )}
                      aria-hidden="true"
                    />
                  </button>
                  {productsOpen && (
                    <div
                      role="menu"
                      className="absolute left-0 top-full mt-3 w-72 rounded-[var(--radius-lg)] border border-border bg-surface p-3 shadow-md"
                    >
                      <Link
                        href="/products"
                        onClick={() => setProductsOpen(false)}
                        className="flex items-center justify-between rounded-[var(--radius-md)] px-3 py-2 text-sm font-semibold text-foreground hover:bg-brand-light-green hover:text-brand-primary"
                      >
                        <span>All Packaging Products</span>
                        <ArrowRight className="h-4 w-4" aria-hidden="true" />
                      </Link>
                      {categories.length > 0 && (
                        <div className="mt-2 border-t border-border pt-2">
                          <p className="px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                            Published Categories
                          </p>
                          <div className="mt-1 space-y-0.5">
                            {categories.slice(0, 6).map((cat) => (
                              <Link
                                key={cat.id}
                                href={`/products?category=${encodeURIComponent(cat.slug)}`}
                                onClick={() => setProductsOpen(false)}
                                className="block rounded-[var(--radius-md)] px-3 py-1.5 text-sm text-muted-foreground hover:bg-muted-surface hover:text-foreground"
                              >
                                {cat.name}
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}
                      <div className="mt-2 border-t border-border pt-2">
                        <Link
                          href="/quality"
                          onClick={() => setProductsOpen(false)}
                          className="block rounded-[var(--radius-md)] px-3 py-1.5 text-xs font-medium text-muted-foreground hover:bg-muted-surface hover:text-foreground"
                        >
                          Quality &amp; Standards
                        </Link>
                      </div>
                    </div>
                  )}
                </div>
              );
            }

            return (
              <Link
                key={link.href}
                href={link.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "text-sm font-medium transition-colors duration-150",
                  active ? "text-brand-primary" : "text-muted-foreground hover:text-foreground"
                )}
              >
                {link.label}
              </Link>
            );
          })}
        </nav>

        <div className="hidden items-center gap-2.5 xl:flex">
          <div className="relative">
            <button
              type="button"
              aria-label="Search products"
              aria-expanded={searchOpen}
              onClick={() => {
                setSearchOpen((p) => !p);
                setProductsOpen(false);
                setLoginOpen(false);
              }}
              className="inline-flex h-9 w-9 items-center justify-center rounded-[var(--radius-md)] text-muted-foreground transition-colors hover:bg-muted-surface hover:text-foreground"
            >
              <Search className="h-4 w-4" aria-hidden="true" />
            </button>
            {searchOpen && (
              <form
                onSubmit={handleSearchSubmit}
                className="absolute right-0 top-full mt-3 flex w-72 items-center gap-2 rounded-[var(--radius-lg)] border border-border bg-surface p-2 shadow-md"
              >
                <input
                  type="search"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search packaging products..."
                  aria-label="Search packaging products"
                  autoFocus
                  className="h-9 flex-1 rounded-[var(--radius-md)] border border-border bg-background px-3 text-sm text-foreground focus:border-brand-primary focus:outline-none"
                />
                <Button type="submit" size="sm">
                  Go
                </Button>
              </form>
            )}
          </div>

          <div className="relative">
            <button
              type="button"
              aria-expanded={loginOpen}
              aria-haspopup="menu"
              onClick={() => {
                setLoginOpen((p) => !p);
                setProductsOpen(false);
                setSearchOpen(false);
              }}
              className="inline-flex h-9 items-center gap-1.5 rounded-[var(--radius-md)] px-3 text-sm font-medium text-muted-foreground transition-colors hover:bg-muted-surface hover:text-foreground"
            >
              <User className="h-4 w-4" aria-hidden="true" />
              <span>Login</span>
              <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
            {loginOpen && (
              <div
                role="menu"
                className="absolute right-0 top-full mt-3 w-60 rounded-[var(--radius-lg)] border border-border bg-surface p-2 shadow-md"
              >
                {LOGIN_PORTALS.map((portal) => (
                  <Link
                    key={portal.href}
                    href={portal.href}
                    onClick={() => setLoginOpen(false)}
                    className="block rounded-[var(--radius-md)] px-3 py-2 hover:bg-muted-surface"
                  >
                    <p className="text-sm font-medium text-foreground">{portal.label}</p>
                    <p className="text-xs text-muted-foreground">{portal.desc}</p>
                  </Link>
                ))}
              </div>
            )}
          </div>

          <Link href="/business">
            <Button size="sm" className="gap-1.5">
              <span>Enquire Now</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Button>
          </Link>
        </div>

        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label={mobileOpen ? "Close menu" : "Open menu"}
          aria-expanded={mobileOpen}
          className="inline-flex h-10 w-10 items-center justify-center rounded-[var(--radius-md)] text-muted-foreground hover:bg-muted-surface hover:text-foreground xl:hidden"
        >
          {mobileOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>
      </div>

      {mobileOpen && (
        <div className="border-t border-border bg-surface px-4 py-4 xl:hidden">
          <form onSubmit={handleSearchSubmit} className="mb-3 flex items-center gap-2">
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search packaging products..."
              aria-label="Search packaging products"
              className="h-10 flex-1 rounded-[var(--radius-md)] border border-border bg-background px-3 text-sm text-foreground focus:border-brand-primary focus:outline-none"
            />
            <Button type="submit" size="sm">
              Search
            </Button>
          </form>

          <nav aria-label="Mobile navigation" className="flex flex-col gap-1">
            {NAV_LINKS.map((link) => {
              const active = link.href === "/" ? pathname === "/" : pathname.startsWith(link.href);
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={() => setMobileOpen(false)}
                  className={cn(
                    "rounded-[var(--radius-md)] px-3 py-2.5 text-sm font-medium",
                    active
                      ? "bg-brand-light-green text-brand-primary"
                      : "text-foreground hover:bg-muted-surface"
                  )}
                >
                  {link.label}
                </Link>
              );
            })}
            <div className="mt-3 flex flex-col gap-2 border-t border-border pt-3">
              <Link
                href="/business"
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-10 items-center justify-center gap-2 rounded-[var(--radius-md)] bg-brand-primary px-4 text-sm font-medium text-white"
              >
                <span>Enquire Now</span>
                <ArrowRight className="h-4 w-4" aria-hidden="true" />
              </Link>
              <Link
                href="/customer/login"
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-10 items-center justify-center rounded-[var(--radius-md)] border border-border px-4 text-sm font-medium text-foreground"
              >
                Customer Login
              </Link>
            </div>
          </nav>
        </div>
      )}
    </header>
  );
}
