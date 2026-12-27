"use client";

import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from "react";

export interface CustomerProfileSummary {
  userId: string;
  email: string;
  displayName: string | null;
  phone: string | null;
  customerTier: string | null;
  hasFactoryAccess: boolean;
  isPlatformAdmin: boolean;
}

interface CustomerPortalContextValue {
  profile: CustomerProfileSummary | null;
  wishlistCount: number;
  unreadNotifications: number;
  setWishlistCount: (value: number) => void;
  adjustWishlistCount: (delta: number) => void;
  setUnreadNotifications: (value: number) => void;
  adjustUnreadNotifications: (delta: number) => void;
  refreshCounts: () => Promise<void>;
}

const CustomerPortalContext = createContext<CustomerPortalContextValue | null>(null);

export function CustomerPortalProvider({
  profile,
  initialWishlistCount,
  initialUnreadNotifications,
  children,
}: {
  profile: CustomerProfileSummary | null;
  initialWishlistCount: number;
  initialUnreadNotifications: number;
  children: ReactNode;
}) {
  const [wishlistCount, setWishlistCount] = useState(initialWishlistCount);
  const [unreadNotifications, setUnreadNotifications] = useState(initialUnreadNotifications);

  const adjustWishlistCount = useCallback((delta: number) => {
    setWishlistCount((prev) => Math.max(0, prev + delta));
  }, []);

  const adjustUnreadNotifications = useCallback((delta: number) => {
    setUnreadNotifications((prev) => Math.max(0, prev + delta));
  }, []);

  const refreshCounts = useCallback(async () => {
    if (!profile) return;
    try {
      const res = await fetch("/api/customer/shell-counts", { cache: "no-store" });
      if (!res.ok) return;
      const json = (await res.json()) as {
        ok?: boolean;
        data?: { wishlistCount?: number; unreadNotifications?: number };
      };
      if (json.ok && json.data) {
        if (typeof json.data.wishlistCount === "number") {
          setWishlistCount(json.data.wishlistCount);
        }
        if (typeof json.data.unreadNotifications === "number") {
          setUnreadNotifications(json.data.unreadNotifications);
        }
      }
    } catch {
      // Keep current counts on transient network failure
    }
  }, [profile]);

  const value = useMemo<CustomerPortalContextValue>(
    () => ({
      profile,
      wishlistCount,
      unreadNotifications,
      setWishlistCount,
      adjustWishlistCount,
      setUnreadNotifications,
      adjustUnreadNotifications,
      refreshCounts,
    }),
    [
      profile,
      wishlistCount,
      unreadNotifications,
      adjustWishlistCount,
      adjustUnreadNotifications,
      refreshCounts,
    ]
  );

  return <CustomerPortalContext.Provider value={value}>{children}</CustomerPortalContext.Provider>;
}

export function useCustomerPortal(): CustomerPortalContextValue {
  const ctx = useContext(CustomerPortalContext);
  if (!ctx) {
    return {
      profile: null,
      wishlistCount: 0,
      unreadNotifications: 0,
      setWishlistCount: () => {},
      adjustWishlistCount: () => {},
      setUnreadNotifications: () => {},
      adjustUnreadNotifications: () => {},
      refreshCounts: async () => {},
    };
  }
  return ctx;
}
