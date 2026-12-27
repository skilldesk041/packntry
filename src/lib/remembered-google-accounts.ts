export interface RememberedGoogleAccount {
  email: string;
  displayName: string;
  photoURL: string | null;
  lastUsedAt: number;
}

const STORAGE_KEY = "packntry_remembered_google_accounts_v1";
const MAX_ACCOUNTS = 5;

function sanitizeAccount(raw: unknown): RememberedGoogleAccount | null {
  if (!raw || typeof raw !== "object") return null;
  const item = raw as Record<string, unknown>;
  const email = typeof item.email === "string" ? item.email.trim().toLowerCase() : "";
  if (!email || !email.includes("@")) return null;
  const displayName =
    typeof item.displayName === "string" && item.displayName.trim()
      ? item.displayName.trim().slice(0, 120)
      : email.split("@")[0] || "Account";
  const photoURL =
    typeof item.photoURL === "string" && /^https?:\/\//i.test(item.photoURL.trim())
      ? item.photoURL.trim()
      : null;
  const lastUsedAt =
    typeof item.lastUsedAt === "number" && Number.isFinite(item.lastUsedAt) ? item.lastUsedAt : 0;
  return { email, displayName, photoURL, lastUsedAt };
}

/**
 * Reads non-sensitive metadata for accounts that previously completed genuine
 * Google authentication on PacknTry from this browser.
 * Never stores passwords, OAuth tokens, or refresh tokens.
 */
export function readRememberedGoogleAccounts(): RememberedGoogleAccount[] {
  if (typeof window === "undefined") return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map(sanitizeAccount)
      .filter((a): a is RememberedGoogleAccount => a !== null)
      .sort((a, b) => b.lastUsedAt - a.lastUsedAt)
      .slice(0, MAX_ACCOUNTS);
  } catch {
    return [];
  }
}

export function rememberGoogleAccount(input: {
  email: string | null | undefined;
  displayName?: string | null;
  photoURL?: string | null;
}): RememberedGoogleAccount[] {
  if (typeof window === "undefined") return [];
  const normalized = sanitizeAccount({
    email: input.email ?? "",
    displayName: input.displayName ?? "",
    photoURL: input.photoURL ?? null,
    lastUsedAt: Date.now(),
  });
  if (!normalized) return readRememberedGoogleAccounts();

  const existing = readRememberedGoogleAccounts().filter((a) => a.email !== normalized.email);
  const next = [normalized, ...existing].slice(0, MAX_ACCOUNTS);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}

export function removeRememberedGoogleAccount(email: string): RememberedGoogleAccount[] {
  if (typeof window === "undefined") return [];
  const target = email.trim().toLowerCase();
  const next = readRememberedGoogleAccounts().filter((a) => a.email !== target);
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage quota errors
  }
  return next;
}
