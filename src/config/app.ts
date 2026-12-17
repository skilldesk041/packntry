/**
 * Public-safe application configuration.
 * Never import server-only secrets or private environment variables here.
 */

export const APP_IDENTITY = {
  name: process.env.NEXT_PUBLIC_APP_NAME?.trim() || "Packntry",
  tagline: "Manufacturing, Commerce & Business Software Platform",
  description:
    "Packntry operates disposable paper product manufacturing and commerce alongside the Mera Vyapar business ERP SaaS platform.",
} as const;

export const APP_DEFAULTS = {
  locale: process.env.NEXT_PUBLIC_DEFAULT_LOCALE?.trim() || "en-IN",
  currency: process.env.NEXT_PUBLIC_DEFAULT_CURRENCY?.trim() || "INR",
  displayTimezone: process.env.NEXT_PUBLIC_DISPLAY_TIMEZONE?.trim() || "Asia/Kolkata",
  databaseTimezone: "UTC",
} as const;

export function getPublicAppUrl(): string {
  const configured = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (configured && configured.length > 0) {
    return configured.replace(/\/+$/, "");
  }
  return "http://localhost:3000";
}
