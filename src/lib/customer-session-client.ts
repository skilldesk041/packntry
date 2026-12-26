export interface ClientSessionUser {
  name: string;
  email: string;
}

export interface ClientSessionState {
  authenticated: boolean;
  user: ClientSessionUser | null;
}

let cachedPromise: Promise<ClientSessionState> | null = null;
let cachedAt = 0;
const CACHE_TTL_MS = 15_000;

/**
 * Fetches the lightweight public session state from `/api/auth/me` (always HTTP 200).
 * Deduplicates concurrent calls from header, footer, and buy-now actions so guests
 * only trigger one non-erroring request per page load.
 */
export function getClientCustomerSession(options?: {
  force?: boolean;
}): Promise<ClientSessionState> {
  const force = options?.force ?? false;
  const now = Date.now();
  if (!force && cachedPromise && now - cachedAt < CACHE_TTL_MS) {
    return cachedPromise;
  }

  cachedAt = now;
  cachedPromise = fetch("/api/auth/me", { cache: "no-store" })
    .then(async (res) => {
      if (!res.ok) return { authenticated: false, user: null };
      const json = (await res.json()) as Partial<ClientSessionState>;
      return {
        authenticated: Boolean(json.authenticated && json.user),
        user: json.user ?? null,
      };
    })
    .catch(() => ({ authenticated: false, user: null }));

  return cachedPromise;
}

export function invalidateClientCustomerSession() {
  cachedPromise = null;
  cachedAt = 0;
}
