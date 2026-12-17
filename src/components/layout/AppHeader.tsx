"use client";

import { Menu, PanelLeftClose, PanelLeftOpen } from "lucide-react";
import { SignOutButton } from "@/components/auth/SignOutButton";
import { Breadcrumbs, type BreadcrumbItem } from "@/components/navigation/Navigation";

export interface AppHeaderProps {
  title: string;
  breadcrumbs?: BreadcrumbItem[];
  collapsed: boolean;
  onToggleCollapse: () => void;
  onOpenMobile: () => void;
  signOutRedirectTo?: string;
  userEmail?: string;
}

export function AppHeader({
  title,
  breadcrumbs,
  collapsed,
  onToggleCollapse,
  onOpenMobile,
  signOutRedirectTo = "/",
  userEmail,
}: AppHeaderProps) {
  return (
    <header className="flex h-16 shrink-0 items-center justify-between gap-4 border-b border-border bg-surface px-4 sm:px-6">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobile}
          aria-label="Open navigation menu"
          className="rounded-md p-2 text-muted-foreground hover:bg-muted-surface hover:text-foreground lg:hidden"
        >
          <Menu className="h-5 w-5" aria-hidden="true" />
        </button>
        <button
          type="button"
          onClick={onToggleCollapse}
          aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
          className="hidden rounded-md p-2 text-muted-foreground hover:bg-muted-surface hover:text-foreground lg:inline-flex"
        >
          {collapsed ? (
            <PanelLeftOpen className="h-4 w-4" aria-hidden="true" />
          ) : (
            <PanelLeftClose className="h-4 w-4" aria-hidden="true" />
          )}
        </button>
        <div className="min-w-0">
          {breadcrumbs && breadcrumbs.length > 0 && <Breadcrumbs items={breadcrumbs} />}
          <h1 className="truncate text-base font-semibold text-foreground">{title}</h1>
        </div>
      </div>

      <div className="flex items-center gap-3 shrink-0">
        {userEmail && (
          <span className="hidden text-xs text-muted-foreground sm:inline">{userEmail}</span>
        )}
        <SignOutButton redirectTo={signOutRedirectTo} />
      </div>
    </header>
  );
}
