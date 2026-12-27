"use client";

import { Heart, Home, LayoutGrid, Package, ShoppingCart } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCustomerCart } from "@/components/customer/CustomerCartContext";
import { useCustomerPortal } from "@/components/customer/CustomerPortalContext";
import { cn } from "@/lib/utils";

const NAV_ITEMS = [
  { label: "Home", href: "/customer", icon: Home, exact: true },
  { label: "Categories", href: "/customer/categories", icon: LayoutGrid, exact: false },
  { label: "Orders", href: "/customer/orders", icon: Package, exact: false },
  { label: "Wishlist", href: "/customer/wishlist", icon: Heart, exact: false },
  { label: "Cart", href: "/customer/cart", icon: ShoppingCart, exact: false },
] as const;

export function CustomerMobileNavigation() {
  const pathname = usePathname();
  const { wishlistCount } = useCustomerPortal();
  const { itemCount } = useCustomerCart();

  // Hide on focused checkout workflow so sticky checkout actions are never overlapped.
  if (pathname === "/customer/checkout" || pathname.startsWith("/customer/checkout/")) {
    return null;
  }

  return (
    <nav
      aria-label="Customer mobile navigation"
      className="fixed inset-x-0 bottom-0 z-[var(--z-sticky)] border-t border-border bg-surface/95 backdrop-blur supports-[backdrop-filter]:bg-surface/90 lg:hidden"
      style={{ paddingBottom: "env(safe-area-inset-bottom, 0px)" }}
    >
      <ul className="mx-auto grid max-w-lg grid-cols-5 px-1.5 py-1.5">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = item.exact
            ? pathname === item.href
            : pathname === item.href || pathname.startsWith(`${item.href}/`);
          return (
            <li key={item.href}>
              <Link
                href={item.href}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "relative flex flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 text-[11px] font-medium transition-colors",
                  active
                    ? "bg-brand-light-green text-brand-primary font-semibold"
                    : "text-muted-foreground hover:text-foreground"
                )}
              >
                <span className="relative">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                  {item.href === "/customer/wishlist" && wishlistCount > 0 && (
                    <span className="absolute -right-2 -top-1 inline-flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-rose-500 px-0.5 text-[9px] font-bold leading-none text-white tabular-nums">
                      {wishlistCount > 9 ? "9+" : wishlistCount}
                    </span>
                  )}
                  {item.href === "/customer/cart" && itemCount > 0 && (
                    <span className="absolute -right-2 -top-1 inline-flex h-3.5 min-w-3.5 items-center justify-center rounded-full bg-[#f59e0b] px-0.5 text-[9px] font-bold leading-none text-brand-deep tabular-nums">
                      {itemCount > 99 ? "99+" : itemCount}
                    </span>
                  )}
                </span>
                <span className="truncate">{item.label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
