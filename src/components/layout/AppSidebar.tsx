"use client";

import {
  CreditCard,
  Factory,
  Home,
  Layers,
  LayoutDashboard,
  Lock,
  Package,
  Shield,
  Users,
  X,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { NavGroupConfig, NavItemConfig } from "@/config/navigation";
import { cn } from "@/lib/utils";

const ICONS: Record<NavItemConfig["iconName"], typeof Home> = {
  home: Home,
  "layout-dashboard": LayoutDashboard,
  package: Package,
  users: Users,
  factory: Factory,
  shield: Shield,
  "credit-card": CreditCard,
  layers: Layers,
};

export interface AppSidebarProps {
  portalName: string;
  groups: NavGroupConfig[];
  collapsed: boolean;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  userEmail?: string;
  unlockedHrefs?: string[];
}

export function AppSidebar({
  portalName,
  groups,
  collapsed,
  mobileOpen,
  onCloseMobile,
  userEmail,
  unlockedHrefs,
}: AppSidebarProps) {
  const pathname = usePathname();
  const unlockedSet = unlockedHrefs ? new Set(unlockedHrefs) : null;

  const sidebarBody = (
    <div className="flex h-full flex-col bg-surface border-r border-border">
      <div className="flex h-16 items-center justify-between border-b border-border px-4">
        <Link
          href="/"
          className="flex items-center gap-2 font-heading text-base font-bold text-brand-primary truncate"
        >
          <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[var(--radius-md)] bg-brand-primary text-xs font-bold text-white">
            P
          </span>
          {!collapsed && <span className="truncate">Packntry</span>}
        </Link>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="rounded-md p-1.5 text-muted-foreground hover:bg-muted-surface lg:hidden"
        >
          <X className="h-4 w-4" aria-hidden="true" />
        </button>
      </div>

      {!collapsed && (
        <div className="border-b border-border px-4 py-2.5">
          <p className="text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
            {portalName}
          </p>
        </div>
      )}

      <nav
        aria-label={`${portalName} navigation`}
        className="flex-1 overflow-y-auto px-3 py-4 space-y-5"
      >
        {groups.map((group) => (
          <div key={group.id}>
            {!collapsed && (
              <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-wider text-muted-foreground">
                {group.label}
              </p>
            )}
            <ul className="space-y-1">
              {group.items.map((item) => {
                const Icon = ICONS[item.iconName] ?? LayoutDashboard;
                const isRootHref =
                  item.href === "/" ||
                  item.href === "/factory" ||
                  item.href === "/su" ||
                  item.href === "/customer" ||
                  item.href === "/saas";
                const active =
                  pathname === item.href || (!isRootHref && pathname.startsWith(`${item.href}/`));
                const locked = unlockedSet !== null && !unlockedSet.has(item.href);

                return (
                  <li key={item.id}>
                    <Link
                      href={item.href}
                      onClick={onCloseMobile}
                      title={
                        locked
                          ? `${item.label} — Pending Super Admin approval`
                          : collapsed
                            ? item.label
                            : undefined
                      }
                      aria-label={collapsed ? item.label : undefined}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "flex items-center gap-3 rounded-[var(--radius-md)] px-3 py-2 text-sm font-medium transition-colors",
                        active
                          ? "bg-[var(--nav-active-bg)] text-[var(--nav-active-fg)]"
                          : locked
                            ? "text-muted-foreground/70 hover:bg-muted-surface hover:text-foreground"
                            : "text-muted-foreground hover:bg-muted-surface hover:text-foreground",
                        collapsed && "justify-center px-2"
                      )}
                    >
                      <Icon className="h-[18px] w-[18px] shrink-0" aria-hidden="true" />
                      {!collapsed && (
                        <>
                          <span className="flex-1 truncate">{item.label}</span>
                          {locked && (
                            <Lock
                              className="h-3.5 w-3.5 shrink-0 text-amber-600/80"
                              aria-label="Locked"
                            />
                          )}
                        </>
                      )}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>

      {userEmail && (
        <div className="border-t border-border p-3">
          <p className={cn("truncate text-xs text-muted-foreground", collapsed && "text-center")}>
            {collapsed ? userEmail[0]?.toUpperCase() : userEmail}
          </p>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside
        className={cn(
          "hidden lg:block shrink-0 transition-[width] duration-200",
          collapsed ? "w-[var(--sidebar-collapsed-width)]" : "w-[var(--sidebar-width)]"
        )}
      >
        {sidebarBody}
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-[var(--z-modal)] flex lg:hidden">
          <div
            className="fixed inset-0 bg-[var(--overlay-bg)]"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 w-[var(--sidebar-width)] max-w-[80vw]">
            {sidebarBody}
          </aside>
        </div>
      )}
    </>
  );
}
