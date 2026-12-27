import { getClientCustomerSession } from "@/lib/customer-session-client";

export type WishlistAction = "toggle" | "add" | "remove";

export type WishlistMutationResult =
  | { status: "ok"; saved: boolean; productId: string }
  | { status: "unauthenticated" }
  | { status: "forbidden"; message: string }
  | { status: "error"; message: string };

let cachedIds: Set<string> | null = null;
let cachedAt = 0;
let inFlightPromise: Promise<Set<string>> | null = null;
const CACHE_TTL_MS = 15_000;
const listeners = new Set<(ids: Set<string>) => void>();

function notifyListeners(ids: Set<string>) {
  const snapshot = new Set(ids);
  for (const listener of listeners) {
    listener(snapshot);
  }
}

export function subscribeWishlistIds(listener: (ids: Set<string>) => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function invalidateWishlistCache() {
  cachedIds = null;
  cachedAt = 0;
  inFlightPromise = null;
}

/**
 * Fetches the authenticated customer's saved wishlist product IDs once per TTL window.
 * Checks `/api/auth/me` (always HTTP 200) first so guests never trigger a 401 console error.
 */
export async function getClientWishlistIds(options?: { force?: boolean }): Promise<Set<string>> {
  const force = options?.force ?? false;
  const now = Date.now();

  if (!force && cachedIds && now - cachedAt < CACHE_TTL_MS) {
    return new Set(cachedIds);
  }
  if (!force && inFlightPromise) {
    const ids = await inFlightPromise;
    return new Set(ids);
  }

  const load = async (): Promise<Set<string>> => {
    const session = await getClientCustomerSession();
    if (!session.authenticated) {
      cachedIds = new Set();
      cachedAt = Date.now();
      return cachedIds;
    }

    try {
      const res = await fetch("/api/customer/wishlist", { cache: "no-store" });
      if (!res.ok) {
        cachedIds = new Set();
        cachedAt = Date.now();
        return cachedIds;
      }
      const json = (await res.json()) as {
        ok?: boolean;
        data?: Array<{ id?: string }>;
      };
      const next = new Set<string>();
      if (Array.isArray(json.data)) {
        for (const item of json.data) {
          if (typeof item?.id === "string" && item.id) {
            next.add(item.id);
          }
        }
      }
      cachedIds = next;
      cachedAt = Date.now();
      notifyListeners(next);
      return next;
    } catch {
      return cachedIds ?? new Set();
    } finally {
      inFlightPromise = null;
    }
  };

  inFlightPromise = load();
  const result = await inFlightPromise;
  return new Set(result);
}

/**
 * Mutates a wishlist item via POST /api/customer/wishlist and updates the shared client cache.
 */
export async function mutateWishlistItem(
  productId: string,
  action: WishlistAction = "toggle"
): Promise<WishlistMutationResult> {
  try {
    const res = await fetch("/api/customer/wishlist", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ productId, action }),
    });

    const json = (await res.json().catch(() => null)) as {
      ok?: boolean;
      data?: { saved?: boolean; productId?: string };
      error?: { message?: string };
      message?: string;
    } | null;

    if (res.status === 401) {
      return { status: "unauthenticated" };
    }
    if (res.status === 403) {
      const message =
        json?.error?.message ||
        json?.message ||
        "Please verify your email address to use wishlist.";
      return { status: "forbidden", message };
    }
    if (!res.ok || !json?.ok || typeof json.data?.saved !== "boolean") {
      const message =
        json?.error?.message || json?.message || "Unable to update wishlist right now.";
      return { status: "error", message };
    }

    const saved = json.data.saved;
    const next = new Set(cachedIds ?? []);
    if (saved) {
      next.add(productId);
    } else {
      next.delete(productId);
    }
    cachedIds = next;
    cachedAt = Date.now();
    notifyListeners(next);

    return { status: "ok", saved, productId };
  } catch {
    return { status: "error", message: "Network error while updating wishlist." };
  }
}
