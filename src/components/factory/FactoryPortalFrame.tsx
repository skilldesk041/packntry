"use client";

import {
  BarChart3,
  Bell,
  Box,
  ChevronDown,
  ChevronRight,
  Factory,
  Headphones,
  HelpCircle,
  LayoutDashboard,
  Menu,
  Package,
  PanelLeftClose,
  PanelLeftOpen,
  Search,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Truck,
  Users,
  Wallet,
  Warehouse,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ReactNode } from "react";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { cn } from "@/lib/utils";

interface NavChild {
  label: string;
  href: string;
}

interface NavSection {
  id: string;
  label: string;
  href?: string;
  icon: typeof LayoutDashboard;
  children?: NavChild[];
}

const FACTORY_NAV_SECTIONS: NavSection[] = [
  { id: "dashboard", label: "Dashboard", href: "/factory", icon: LayoutDashboard },
  {
    id: "orders",
    label: "Orders & Sales",
    icon: ShoppingCart,
    children: [
      { label: "All Orders", href: "/factory/orders" },
      { label: "CRM & Leads", href: "/factory/crm" },
      { label: "Approvals", href: "/factory/approvals" },
    ],
  },
  {
    id: "products",
    label: "Products & Catalog",
    icon: Package,
    children: [
      { label: "All Products", href: "/factory/products" },
      { label: "Add Product", href: "/factory/products/new" },
      { label: "Categories", href: "/factory/products/categories" },
      { label: "Units", href: "/factory/products/units" },
      { label: "Pricing", href: "/factory/products/pricing" },
      { label: "Taxes", href: "/factory/products/taxes" },
    ],
  },
  {
    id: "manufacturing",
    label: "Manufacturing",
    icon: Factory,
    children: [
      { label: "Overview", href: "/factory/manufacturing" },
      { label: "Production Plans", href: "/factory/manufacturing/plans" },
      { label: "Manufacturing Orders", href: "/factory/manufacturing/orders" },
      { label: "Batches", href: "/factory/manufacturing/batches" },
      { label: "Bill of Materials", href: "/factory/manufacturing/boms" },
      { label: "Quality Control", href: "/factory/manufacturing/quality" },
      { label: "Machines", href: "/factory/manufacturing/machines" },
      { label: "Wastage & Scrap", href: "/factory/manufacturing/wastage" },
    ],
  },
  {
    id: "inventory",
    label: "Inventory & Stock",
    icon: Box,
    children: [
      { label: "Inventory Overview", href: "/factory/inventory" },
      { label: "Items", href: "/factory/inventory/items" },
      { label: "Stock Ledger", href: "/factory/inventory/ledger" },
      { label: "Adjustments", href: "/factory/inventory/adjustments" },
      { label: "Transfers", href: "/factory/inventory/transfers" },
      { label: "Valuation", href: "/factory/inventory/valuation" },
    ],
  },
  {
    id: "warehouse",
    label: "Warehouse",
    icon: Warehouse,
    children: [
      { label: "Overview", href: "/factory/warehouse" },
      { label: "Fulfillments", href: "/factory/warehouse/fulfillments" },
      { label: "Picking", href: "/factory/warehouse/picking" },
      { label: "Packing", href: "/factory/warehouse/packing" },
      { label: "Dispatch", href: "/factory/warehouse/dispatch" },
      { label: "Locations", href: "/factory/warehouse/locations" },
    ],
  },
  {
    id: "logistics",
    label: "Dispatch & Delivery",
    icon: Truck,
    children: [
      { label: "Overview", href: "/factory/logistics" },
      { label: "Shipments", href: "/factory/logistics/shipments" },
      { label: "Delivery Partners", href: "/factory/logistics/partners" },
      { label: "COD Collections", href: "/factory/logistics/cod" },
      { label: "RTO Shipments", href: "/factory/logistics/rto" },
    ],
  },
  {
    id: "purchase",
    label: "Purchases",
    icon: ShoppingCart,
    children: [
      { label: "Overview", href: "/factory/purchase" },
      { label: "Suppliers", href: "/factory/purchase/suppliers" },
      { label: "Purchase Orders", href: "/factory/purchase/orders" },
      { label: "Material Receipts", href: "/factory/purchase/receipts" },
      { label: "Supplier Bills", href: "/factory/purchase/bills" },
      { label: "Purchase Returns", href: "/factory/purchase/returns" },
    ],
  },
  {
    id: "customers",
    label: "Business & Customers",
    icon: Users,
    children: [
      { label: "Customers", href: "/factory/customers" },
      { label: "Add Customer", href: "/factory/customers/new" },
    ],
  },
  {
    id: "finance",
    label: "Finance & Accounts",
    icon: Wallet,
    children: [
      { label: "Accounts Overview", href: "/factory/accounts" },
      { label: "Opening Balances", href: "/factory/opening-balances" },
    ],
  },
  {
    id: "reports",
    label: "Setup & Imports",
    icon: BarChart3,
    children: [
      { label: "Setup Readiness", href: "/factory/setup" },
      { label: "Bulk Imports", href: "/factory/imports" },
      { label: "Attendance", href: "/factory/attendance" },
    ],
  },
  {
    id: "team",
    label: "Team & Access",
    icon: Users,
    children: [
      { label: "Employees", href: "/factory/employees" },
      { label: "Departments", href: "/factory/departments" },
      { label: "Roles & Permissions", href: "/factory/roles" },
      { label: "Activity History", href: "/factory/activity" },
    ],
  },
  {
    id: "settings",
    label: "Settings",
    icon: Settings,
    children: [
      { label: "Factory Settings", href: "/factory/settings" },
      { label: "My Profile", href: "/factory/profile" },
    ],
  },
];

interface SearchResult {
  type: string;
  id: string;
  label: string;
  meta: string;
  href: string;
}

export interface FactoryPortalFrameProps {
  loginPath: string;
  signOutRedirectTo: string;
  isAuthorized: boolean;
  factoryName?: string;
  factoryCode?: string;
  isVerified?: boolean;
  userName?: string;
  userEmail?: string;
  children: ReactNode;
}

export function FactoryPortalFrame({
  loginPath,
  signOutRedirectTo,
  isAuthorized,
  factoryName = "Packntry Factory",
  factoryCode = "FAC",
  isVerified = false,
  userName,
  userEmail,
  children,
}: FactoryPortalFrameProps) {
  const pathname = usePathname();
  const router = useRouter();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [openGroups, setOpenGroups] = useState<Set<string>>(() => {
    const active = new Set<string>();
    for (const sec of FACTORY_NAV_SECTIONS) {
      if (sec.children?.some((c) => pathname === c.href || pathname.startsWith(`${c.href}/`))) {
        active.add(sec.id);
      }
    }
    return active;
  });

  // Global search state (debounced, Ctrl+K)
  const searchInputRef = useRef<HTMLInputElement>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<SearchResult[]>([]);
  const [searchOpen, setSearchOpen] = useState(false);
  const [searching, setSearching] = useState(false);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
      if (e.key === "Escape") {
        setSearchOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  useEffect(() => {
    const q = searchQuery.trim();
    if (q.length < 2) return;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await fetch(`/api/factory/search?q=${encodeURIComponent(q)}`);
        const json = (await res.json().catch(() => ({}))) as { results?: SearchResult[] };
        setSearchResults(Array.isArray(json.results) ? json.results : []);
        setSearchOpen(true);
      } catch {
        setSearchResults([]);
      } finally {
        setSearching(false);
      }
    }, 260);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Never show sidebar/header chrome on login page or unauthorized sessions
  if (pathname === loginPath || pathname.startsWith(`${loginPath}/`) || !isAuthorized) {
    return <>{children}</>;
  }

  function toggleGroup(id: string) {
    setOpenGroups((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  const initials = (userName || userEmail || "F").slice(0, 1).toUpperCase();

  const sidebarContent = (
    <div className="flex h-full flex-col bg-[#082B1B] text-emerald-50">
      {/* Brand */}
      <div className="flex h-16 shrink-0 items-center justify-between border-b border-emerald-900/80 px-4">
        <Link href="/factory" className="flex items-center gap-2.5 truncate">
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-emerald-500/20 text-sm font-bold text-emerald-300 ring-1 ring-emerald-400/30">
            P
          </span>
          {!collapsed && (
            <span className="flex flex-col leading-tight">
              <span className="font-heading text-sm font-bold tracking-tight text-white">
                Packntry
              </span>
              <span className="text-[11px] text-emerald-300/80">Factory Portal</span>
            </span>
          )}
        </Link>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          aria-label="Close sidebar"
          className="rounded-md p-1.5 text-emerald-200 hover:bg-emerald-900/60 lg:hidden"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {/* Active Factory Chip */}
      {!collapsed && (
        <div className="px-3 pt-3">
          <div className="flex items-center gap-2.5 rounded-lg border border-emerald-800/80 bg-[#0D3A25] px-3 py-2">
            <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-emerald-500/15 text-emerald-300">
              <Factory className="h-3.5 w-3.5" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">{factoryName}</p>
              <p className="truncate font-mono text-[10px] text-emerald-300/75">
                ID: {factoryCode}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Navigation */}
      <nav
        aria-label="Factory Portal navigation"
        className="scrollbar-dark flex-1 overflow-y-auto px-3 py-3 space-y-1"
      >
        {FACTORY_NAV_SECTIONS.map((sec) => {
          const Icon = sec.icon;
          if (!sec.children) {
            const active = pathname === sec.href;
            return (
              <Link
                key={sec.id}
                href={sec.href!}
                onClick={() => setMobileOpen(false)}
                className={cn(
                  "flex items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors",
                  active
                    ? "bg-[#E2F5E9] text-[#082B1B] font-semibold shadow-sm"
                    : "text-emerald-100/80 hover:bg-emerald-900/50 hover:text-white",
                  collapsed && "justify-center px-2"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed && <span className="truncate">{sec.label}</span>}
              </Link>
            );
          }

          const isOpen = openGroups.has(sec.id);
          const hasActiveChild = sec.children.some(
            (c) => pathname === c.href || pathname.startsWith(`${c.href}/`)
          );

          return (
            <div key={sec.id}>
              <button
                type="button"
                onClick={() => (collapsed ? setCollapsed(false) : toggleGroup(sec.id))}
                className={cn(
                  "flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-[13px] font-medium transition-colors",
                  hasActiveChild
                    ? "bg-emerald-900/70 text-white"
                    : "text-emerald-100/80 hover:bg-emerald-900/40 hover:text-white",
                  collapsed && "justify-center px-2"
                )}
              >
                <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
                {!collapsed && (
                  <>
                    <span className="flex-1 truncate text-left">{sec.label}</span>
                    {isOpen ? (
                      <ChevronDown className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                    ) : (
                      <ChevronRight className="h-3.5 w-3.5 opacity-70" aria-hidden="true" />
                    )}
                  </>
                )}
              </button>
              {!collapsed && isOpen && (
                <ul className="ml-6 mt-1 space-y-0.5 border-l border-emerald-800/70 pl-3">
                  {sec.children.map((child) => {
                    const active = pathname === child.href;
                    return (
                      <li key={child.href}>
                        <Link
                          href={child.href}
                          onClick={() => setMobileOpen(false)}
                          className={cn(
                            "block rounded-md px-2 py-1.5 text-xs transition-colors",
                            active
                              ? "bg-emerald-500/20 font-semibold text-emerald-200"
                              : "text-emerald-100/70 hover:bg-emerald-900/40 hover:text-white"
                          )}
                        >
                          {child.label}
                        </Link>
                      </li>
                    );
                  })}
                </ul>
              )}
            </div>
          );
        })}
      </nav>

      {/* Bottom Support Card */}
      {!collapsed && (
        <div className="shrink-0 border-t border-emerald-900/80 p-3 space-y-2">
          <Link
            href="/factory/training"
            className="flex items-center gap-2.5 rounded-lg border border-emerald-800/70 bg-[#0D3A25] px-3 py-2.5 transition-colors hover:border-emerald-600/60"
          >
            <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-md bg-emerald-500/20 text-emerald-300">
              <Headphones className="h-4 w-4" aria-hidden="true" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-xs font-semibold text-white">Factory Support</p>
              <p className="truncate text-[10px] text-emerald-300/75">Guides &amp; help center</p>
            </div>
          </Link>
          <p className="px-1 text-[10px] text-emerald-300/50">Packntry ERP · Live</p>
        </div>
      )}
    </div>
  );

  return (
    <div className="flex h-screen overflow-hidden bg-[#F5F7F5] text-foreground">
      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "hidden shrink-0 transition-[width] duration-200 lg:block",
          collapsed ? "w-[68px]" : "w-[252px]"
        )}
      >
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-[var(--z-modal)] flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/50"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[260px] max-w-[82vw]">{sidebarContent}</aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        {/* Global Header */}
        <header className="flex h-16 shrink-0 items-center justify-between gap-3 border-b border-border bg-white px-4 sm:px-6">
          <div className="flex min-w-0 items-center gap-2.5">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              aria-label="Open sidebar"
              className="rounded-md p-2 text-muted-foreground hover:bg-muted-surface lg:hidden"
            >
              <Menu className="h-5 w-5" aria-hidden="true" />
            </button>
            <button
              type="button"
              onClick={() => setCollapsed((v) => !v)}
              aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
              className="hidden rounded-md p-2 text-muted-foreground hover:bg-muted-surface lg:inline-flex"
            >
              {collapsed ? (
                <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
              ) : (
                <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
              )}
            </button>
            <span className="truncate text-sm font-bold text-foreground">{factoryName}</span>
            {isVerified && (
              <span className="hidden items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700 ring-1 ring-emerald-200 sm:inline-flex">
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                Verified Factory
              </span>
            )}
          </div>

          {/* Global Search */}
          <div className="relative hidden max-w-md flex-1 md:block">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              ref={searchInputRef}
              type="search"
              value={searchQuery}
              onFocus={() => searchResults.length > 0 && setSearchOpen(true)}
              onBlur={() => setTimeout(() => setSearchOpen(false), 180)}
              onChange={(e) => {
                const next = e.target.value;
                setSearchQuery(next);
                if (next.trim().length < 2) {
                  setSearchResults([]);
                  setSearching(false);
                  setSearchOpen(false);
                }
              }}
              placeholder="Search products, customers, MOs, invoices..."
              className="h-9 w-full rounded-lg border border-border bg-[#F8FAF8] pl-9 pr-16 text-xs text-foreground placeholder:text-muted-foreground focus:border-brand-primary focus:bg-white focus:outline-none"
            />
            <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 rounded border border-border bg-white px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground">
              Ctrl + K
            </span>

            {searchOpen && (
              <div className="absolute left-0 right-0 top-11 z-50 overflow-hidden rounded-lg border border-border bg-white shadow-lg">
                {searching ? (
                  <p className="px-3 py-2.5 text-xs text-muted-foreground">Searching...</p>
                ) : searchResults.length === 0 ? (
                  <p className="px-3 py-2.5 text-xs text-muted-foreground">No matches found.</p>
                ) : (
                  <ul className="divide-y divide-border">
                    {searchResults.map((item) => (
                      <li key={`${item.type}-${item.id}`}>
                        <button
                          type="button"
                          onMouseDown={() => {
                            setSearchOpen(false);
                            setSearchQuery("");
                            router.push(item.href);
                          }}
                          className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-muted-surface"
                        >
                          <span className="truncate font-medium text-foreground">{item.label}</span>
                          <span className="ml-2 shrink-0 rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700">
                            {item.type}
                          </span>
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            )}
          </div>

          {/* Right Utilities */}
          <div className="flex shrink-0 items-center gap-2">
            <Link
              href="/factory/activity"
              aria-label="Activity & Notifications"
              className="rounded-lg p-2 text-muted-foreground hover:bg-muted-surface hover:text-foreground"
            >
              <Bell className="h-4 w-4" aria-hidden="true" />
            </Link>
            <Link
              href="/factory/training"
              aria-label="Help & Guides"
              className="hidden rounded-lg p-2 text-muted-foreground hover:bg-muted-surface hover:text-foreground sm:inline-flex"
            >
              <HelpCircle className="h-4 w-4" aria-hidden="true" />
            </Link>
            <div className="hidden items-center gap-2 border-l border-border pl-3 sm:flex">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-full bg-brand-primary text-xs font-bold text-white">
                {initials}
              </span>
              <div className="leading-tight">
                <p className="max-w-[140px] truncate text-xs font-semibold text-foreground">
                  {userName || userEmail || "Factory User"}
                </p>
                <p className="text-[10px] text-muted-foreground">Factory Member</p>
              </div>
            </div>
            <SignOutButton redirectTo={signOutRedirectTo} />
          </div>
        </header>

        {/* Scrollable Content Area */}
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
