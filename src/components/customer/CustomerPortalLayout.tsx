"use client";

import { usePathname } from "next/navigation";
import { useState, type ReactNode } from "react";
import { CustomerMobileNavigation } from "@/components/customer/CustomerMobileNavigation";
import {
  CustomerPortalProvider,
  type CustomerProfileSummary,
} from "@/components/customer/CustomerPortalContext";
import { CustomerPortalHeader } from "@/components/customer/CustomerPortalHeader";
import { AppSidebar } from "@/components/layout/AppSidebar";
import type { NavGroupConfig } from "@/config/navigation";

export interface CustomerPortalLayoutProps {
  portalName: string;
  loginPath: string;
  authPaths?: string[];
  signOutRedirectTo: string;
  navGroups: NavGroupConfig[];
  profile: CustomerProfileSummary | null;
  initialWishlistCount: number;
  initialUnreadNotifications: number;
  children: ReactNode;
}

export function CustomerPortalLayout({
  portalName,
  loginPath,
  authPaths,
  signOutRedirectTo,
  navGroups,
  profile,
  initialWishlistCount,
  initialUnreadNotifications,
  children,
}: CustomerPortalLayoutProps) {
  const pathname = usePathname();
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  const excludedPaths = [loginPath, ...(authPaths ?? [])];
  if (excludedPaths.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return <>{children}</>;
  }

  return (
    <CustomerPortalProvider
      profile={profile}
      initialWishlistCount={initialWishlistCount}
      initialUnreadNotifications={initialUnreadNotifications}
    >
      <div className="flex h-screen overflow-hidden bg-background text-foreground">
        <AppSidebar
          portalName={portalName}
          groups={navGroups}
          collapsed={collapsed}
          mobileOpen={mobileOpen}
          onCloseMobile={() => setMobileOpen(false)}
          userEmail={profile?.email}
        />
        <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
          <CustomerPortalHeader
            collapsed={collapsed}
            onToggleCollapse={() => setCollapsed((prev) => !prev)}
            onOpenMobile={() => setMobileOpen(true)}
            signOutRedirectTo={signOutRedirectTo}
          />
          <main className="flex-1 overflow-y-auto px-3 py-4 pb-24 sm:px-6 sm:py-6 lg:pb-8">
            <div className="mx-auto w-full max-w-[1400px]">{children}</div>
          </main>
        </div>
        <CustomerMobileNavigation />
      </div>
    </CustomerPortalProvider>
  );
}
