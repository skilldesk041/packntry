"use client";

import { signOut } from "firebase/auth";
import {
  Bell,
  ChevronDown,
  CreditCard,
  Factory,
  FileText,
  Heart,
  HelpCircle,
  LogOut,
  MapPin,
  Package,
  Settings,
  Shield,
  User,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { useCustomerCart } from "@/components/customer/CustomerCartContext";
import {
  useCustomerPortal,
  type CustomerProfileSummary,
} from "@/components/customer/CustomerPortalContext";
import {
  formatCustomerTier,
  getInitials,
  maskPhoneNumber,
} from "@/components/customer/order-status";
import { authClient } from "@/lib/auth-client";
import { getFirebaseAuth } from "@/lib/firebase";
import { cn } from "@/lib/utils";

interface CustomerProfileDropdownProps {
  profile: CustomerProfileSummary | null;
  signOutRedirectTo?: string;
}

const MENU_ITEMS = [
  { label: "My Profile", href: "/customer/profile", icon: User },
  { label: "My Orders", href: "/customer/orders", icon: Package },
  { label: "Saved Addresses", href: "/customer/addresses", icon: MapPin },
  { label: "Wishlist", href: "/customer/wishlist", icon: Heart },
  { label: "Payments & Refunds", href: "/customer/payments", icon: CreditCard },
  { label: "Bulk Quotations", href: "/customer/enquiries", icon: FileText },
  { label: "Notifications", href: "/customer/notifications", icon: Bell },
  { label: "Account Settings", href: "/customer/profile", icon: Settings },
  { label: "Help & Support", href: "/customer/support", icon: HelpCircle },
];

export function CustomerProfileDropdown({
  profile,
  signOutRedirectTo = "/customer/login",
}: CustomerProfileDropdownProps) {
  const router = useRouter();
  const { clearCart } = useCustomerCart();
  const { unreadNotifications } = useCustomerPortal();
  const [open, setOpen] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  const displayName = profile?.displayName?.trim() || profile?.email.split("@")[0] || "Account";
  const initials = getInitials(profile?.displayName, profile?.email);
  const accountTypeLabel = formatCustomerTier(profile?.customerTier);
  const secondaryIdentity = profile?.email || maskPhoneNumber(profile?.phone);

  useEffect(() => {
    if (!open) return;

    function handleOutside(event: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(event.target as Node)) {
        setOpen(false);
      }
    }

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    }

    document.addEventListener("mousedown", handleOutside);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handleOutside);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  async function handleSignOut() {
    if (signingOut) return;
    setSigningOut(true);
    try {
      clearCart();
      await Promise.allSettled([
        authClient.signOut(),
        fetch("/api/auth/firebase-session", { method: "DELETE" }),
        (() => {
          const fbAuth = getFirebaseAuth();
          return fbAuth ? signOut(fbAuth) : Promise.resolve();
        })(),
      ]);
      setOpen(false);
      router.push(signOutRedirectTo);
      router.refresh();
    } finally {
      setSigningOut(false);
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-expanded={open}
        aria-haspopup="menu"
        aria-label="Open customer account menu"
        className="flex items-center gap-2 rounded-full p-0.5 pr-1 text-white transition-colors hover:bg-white/10 focus-visible:outline-white"
      >
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full border-2 border-white/80 bg-white text-xs font-bold text-brand-primary shadow-sm">
          {initials}
        </span>
        <span className="hidden max-w-[120px] truncate text-xs font-medium text-white md:inline">
          {displayName}
        </span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 shrink-0 text-white/85 transition-transform duration-150",
            open && "rotate-180"
          )}
          aria-hidden="true"
        />
      </button>

      {open && (
        <div
          role="menu"
          aria-label="Customer account options"
          className="fixed inset-x-3 top-[60px] z-[var(--z-dropdown)] max-h-[calc(100vh-76px)] overflow-y-auto rounded-[var(--radius-xl)] border border-border bg-surface p-2 text-foreground shadow-lg sm:absolute sm:inset-x-auto sm:right-0 sm:top-full sm:mt-2 sm:w-72"
        >
          {/* Identity Summary */}
          <div className="flex items-center gap-3 rounded-[var(--radius-lg)] bg-brand-light-green/70 p-3">
            <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-brand-primary text-sm font-bold text-white">
              {initials}
            </span>
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-foreground">{displayName}</p>
              {secondaryIdentity && (
                <p className="truncate text-xs text-muted-foreground">{secondaryIdentity}</p>
              )}
              <span className="mt-1 inline-block rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold uppercase tracking-wide text-brand-primary">
                {accountTypeLabel}
              </span>
            </div>
          </div>

          <div className="my-2 h-px bg-border" role="separator" />

          <div className="space-y-0.5">
            {MENU_ITEMS.map((item) => {
              const Icon = item.icon;
              return (
                <Link
                  key={item.label}
                  href={item.href}
                  role="menuitem"
                  onClick={() => setOpen(false)}
                  className="flex items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-sm text-foreground transition-colors hover:bg-muted-surface focus-visible:bg-muted-surface"
                >
                  <Icon className="h-4 w-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                  <span className="flex-1 truncate">{item.label}</span>
                  {item.href === "/customer/notifications" && unreadNotifications > 0 && (
                    <span
                      aria-label={`${unreadNotifications} unread notifications`}
                      className="inline-flex h-2 w-2 shrink-0 rounded-full bg-brand-primary"
                    />
                  )}
                </Link>
              );
            })}
          </div>

          {(profile?.hasFactoryAccess || profile?.isPlatformAdmin) && (
            <>
              <div className="my-2 h-px bg-border" role="separator" />
              <div className="space-y-0.5">
                {profile.hasFactoryAccess && (
                  <Link
                    href="/factory"
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium text-brand-primary transition-colors hover:bg-brand-light-green"
                  >
                    <Factory className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Switch to Factory Portal</span>
                  </Link>
                )}
                {profile.isPlatformAdmin && (
                  <Link
                    href="/su"
                    role="menuitem"
                    onClick={() => setOpen(false)}
                    className="flex items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium text-brand-primary transition-colors hover:bg-brand-light-green"
                  >
                    <Shield className="h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>Switch to Admin Portal</span>
                  </Link>
                )}
              </div>
            </>
          )}

          <div className="my-2 h-px bg-border" role="separator" />

          <button
            type="button"
            role="menuitem"
            onClick={handleSignOut}
            disabled={signingOut}
            className="flex w-full items-center gap-2.5 rounded-[var(--radius-md)] px-3 py-2 text-left text-sm font-medium text-danger transition-colors hover:bg-[var(--status-danger-bg)] disabled:opacity-60"
          >
            <LogOut className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{signingOut ? "Signing out..." : "Sign Out"}</span>
          </button>
        </div>
      )}
    </div>
  );
}
