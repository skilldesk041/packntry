"use client";

import { useEffect, useSyncExternalStore, type ReactNode } from "react";
import { getClientCustomerSession } from "@/lib/customer-session-client";

type AuthVisibilityState = "unknown" | "guest" | "authenticated";

let cachedAuthState: AuthVisibilityState = "unknown";
const listeners = new Set<() => void>();

function setAuthState(next: AuthVisibilityState) {
  if (cachedAuthState === next) return;
  cachedAuthState = next;
  for (const listener of listeners) listener();
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function getSnapshot(): AuthVisibilityState {
  return cachedAuthState;
}

function getServerSnapshot(): AuthVisibilityState {
  return "unknown";
}

async function checkAnyAuthenticatedSession(): Promise<boolean> {
  const state = await getClientCustomerSession();
  return state.authenticated;
}

/**
 * Renders the public footer ONLY for logged-out (guest) visitors across the entire software.
 * Starts in `"unknown"` (hidden) so logged-in users never see a flash of the footer.
 * Checks both `/api/customer/profile` and `/api/auth/get-session` on the client so
 * Next.js 16 static/PPR prerendering stays completely unblocked.
 */
export function GuestOnlyFooter({ children }: { children: ReactNode }) {
  const authState = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  useEffect(() => {
    let cancelled = false;

    checkAnyAuthenticatedSession()
      .then((loggedIn) => {
        if (!cancelled) {
          setAuthState(loggedIn ? "authenticated" : "guest");
        }
      })
      .catch(() => {
        if (!cancelled && cachedAuthState === "unknown") {
          setAuthState("guest");
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  if (authState !== "guest") {
    return null;
  }

  return <>{children}</>;
}
