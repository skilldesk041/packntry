"use client";

import { usePathname } from "next/navigation";
import { type ReactNode } from "react";
import { PortalLayout } from "@/components/layout/PortalLayout";
import type { NavGroupConfig } from "@/config/navigation";

interface PersistentPortalFrameProps {
  portalName: string;
  portalHref: string;
  loginPath: string;
  authPaths?: string[];
  signOutRedirectTo: string;
  navGroups: NavGroupConfig[];
  userEmail?: string;
  unlockedHrefs?: string[];
  hideChromeWhenUnauthorized?: boolean;
  isAuthorized?: boolean;
  children: ReactNode;
}

function resolveActiveTitle(
  pathname: string,
  navGroups: NavGroupConfig[],
  fallback: string
): string {
  let bestMatch: { label: string; len: number } | null = null;
  for (const group of navGroups) {
    for (const item of group.items) {
      if (pathname === item.href || (item.href !== "/" && pathname.startsWith(`${item.href}/`))) {
        if (!bestMatch || item.href.length > bestMatch.len) {
          bestMatch = { label: item.label, len: item.href.length };
        }
      }
    }
  }
  return bestMatch?.label ?? fallback;
}

export function PersistentPortalFrame({
  portalName,
  portalHref,
  loginPath,
  authPaths,
  signOutRedirectTo,
  navGroups,
  userEmail,
  unlockedHrefs,
  hideChromeWhenUnauthorized = false,
  isAuthorized = true,
  children,
}: PersistentPortalFrameProps) {
  const pathname = usePathname();
  const excludedPaths = [loginPath, ...(authPaths ?? [])];
  if (excludedPaths.some((p) => pathname === p || pathname.startsWith(`${p}/`))) {
    return <>{children}</>;
  }

  // Strictly prevent leaking portal sidebar/navigation chrome to unauthorized sessions.
  if (hideChromeWhenUnauthorized && !isAuthorized) {
    return <>{children}</>;
  }

  const pageTitle = resolveActiveTitle(pathname, navGroups, portalName);

  return (
    <PortalLayout
      portalName={portalName}
      pageTitle={pageTitle}
      breadcrumbs={
        pageTitle === portalName
          ? [{ label: portalName }]
          : [{ label: portalName, href: portalHref }, { label: pageTitle }]
      }
      navGroups={navGroups}
      userEmail={userEmail}
      unlockedHrefs={unlockedHrefs}
      signOutRedirectTo={signOutRedirectTo}
    >
      {children}
    </PortalLayout>
  );
}
