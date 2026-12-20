export const DEFAULT_MERA_VYAPAR_URL = "https://vyapar.sbci.online/";

export const MERA_VYAPAR_PLACEMENTS = ["after_hero", "after_distributor", "before_footer"] as const;
export type MeraVyaparPlacement = (typeof MERA_VYAPAR_PLACEMENTS)[number];

export interface MeraVyaparPromotionConfig {
  isVisible: boolean;
  showOnCustomerDashboard: boolean;
  placement: MeraVyaparPlacement;
  badgeText: string;
  headline: string;
  description: string;
  disclaimer: string;
  imageUrl: string;
  registerCtaLabel: string;
  registerUrl: string;
  accessCtaLabel: string;
  accessUrl: string;
}

export const DEFAULT_MERA_VYAPAR_PROMO: MeraVyaparPromotionConfig = {
  isVisible: true,
  showOnCustomerDashboard: true,
  placement: "after_distributor",
  badgeText: "Independent Business Software",
  headline: "Mera Vyapar — Business Management & Billing Software",
  description:
    "An independently owned and operated business management, billing, and inventory software built for retailers, wholesalers, distributors, and business owners.",
  disclaimer:
    "Mera Vyapar is a separate, independently operated software platform at vyapar.sbci.online. PacknTry does not transfer your account credentials or business data automatically.",
  imageUrl: "/images/landing/mera-vyapar-showcase.jpg",
  registerCtaLabel: "Register Now",
  registerUrl: DEFAULT_MERA_VYAPAR_URL,
  accessCtaLabel: "Access Mera Vyapar",
  accessUrl: DEFAULT_MERA_VYAPAR_URL,
};

/**
 * Validates external destination URLs and falls back to the verified Mera Vyapar URL
 * if missing, malformed, or non-HTTPS.
 */
export function resolveSafeExternalUrl(
  rawUrl: unknown,
  fallback: string = DEFAULT_MERA_VYAPAR_URL
): string {
  if (typeof rawUrl !== "string") {
    return fallback;
  }
  const trimmed = rawUrl.trim();
  if (!trimmed) {
    return fallback;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== "https:") {
      return fallback;
    }
    if (parsed.username || parsed.password) {
      return fallback;
    }
    return parsed.toString();
  } catch {
    return fallback;
  }
}

export function resolveSafePromoImageUrl(rawUrl: unknown): string {
  if (typeof rawUrl !== "string" || !rawUrl.trim()) {
    return DEFAULT_MERA_VYAPAR_PROMO.imageUrl;
  }
  const trimmed = rawUrl.trim();
  if (trimmed.startsWith("/")) {
    return trimmed;
  }
  return resolveSafeExternalUrl(trimmed, DEFAULT_MERA_VYAPAR_PROMO.imageUrl);
}
