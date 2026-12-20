"use client";

import { usePathname } from "next/navigation";
import { type ReactNode } from "react";
import { PortalLayout } from "@/components/layout/PortalLayout";
import type { NavGroupConfig } from "@/config/navigation";

interface PersistentPortalFrameProps {
  portalName: string;
  portalHref: string;
  loginPath: string;
  signOutRedirectTo: string;
  navGroups: NavGroupConfig[];
  userEmail?: string;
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
  signOutRedirectTo,
  navGroups,
  userEmail,
  children,
}: PersistentPortalFrameProps) {
  const pathname = usePathname();
  if (pathname === loginPath || pathname.startsWith(`${loginPath}/`)) {
    return <>{children}</>;
  }

  const pageTitle = resolveActiveTitle(pathname, navGroups, portalName);

  return (
    <PortalLayout
      portalName={portalName}
      pageTitle={pageTitle}
      breadcrumbs={[{ label: portalName, href: portalHref }, { label: pageTitle }]}
      navGroups={navGroups}
      userEmail={userEmail}
      signOutRedirectTo={signOutRedirectTo}
    >
      {children}
    </PortalLayout>
  );
}
