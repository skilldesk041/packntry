"use client";

import { useState, type ReactNode } from "react";
import { AppHeader } from "@/components/layout/AppHeader";
import { AppSidebar } from "@/components/layout/AppSidebar";
import type { BreadcrumbItem } from "@/components/navigation/Navigation";
import type { NavGroupConfig } from "@/config/navigation";

export interface PortalLayoutProps {
  portalName: string;
  pageTitle: string;
  breadcrumbs?: BreadcrumbItem[];
  navGroups: NavGroupConfig[];
  userEmail?: string;
  unlockedHrefs?: string[];
  signOutRedirectTo?: string;
  children: ReactNode;
}

export function PortalLayout({
  portalName,
  pageTitle,
  breadcrumbs,
  navGroups,
  userEmail,
  unlockedHrefs,
  signOutRedirectTo,
  children,
}: PortalLayoutProps) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="h-screen overflow-hidden flex bg-background text-foreground">
      <AppSidebar
        portalName={portalName}
        groups={navGroups}
        collapsed={collapsed}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        userEmail={userEmail}
        unlockedHrefs={unlockedHrefs}
      />
      <div className="flex min-w-0 flex-1 flex-col overflow-hidden">
        <AppHeader
          title={pageTitle}
          breadcrumbs={breadcrumbs}
          collapsed={collapsed}
          onToggleCollapse={() => setCollapsed((prev) => !prev)}
          onOpenMobile={() => setMobileOpen(true)}
          userEmail={userEmail}
          signOutRedirectTo={signOutRedirectTo}
        />
        <main className="flex-1 overflow-y-auto p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
