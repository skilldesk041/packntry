"use client";

import { useEffect, useState, type ReactNode } from "react";

/**
 * Renders the public footer only for logged-out (guest) visitors.
 * Checks `/api/customer/profile` on the client so Next.js 16 static/PPR prerendering
 * stays completely unblocked.
 */
export function GuestOnlyFooter({ children }: { children: ReactNode }) {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();

    fetch("/api/customer/profile", { cache: "no-store", signal: controller.signal })
      .then((res) => {
        if (!cancelled && res.ok) {
          setIsLoggedIn(true);
        }
      })
      .catch(() => {
        // guest or aborted
      });

    return () => {
      cancelled = true;
      controller.abort();
    };
  }, []);

  if (isLoggedIn) {
    return null;
  }

  return <>{children}</>;
}
