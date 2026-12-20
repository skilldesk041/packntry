import "server-only";
import { and, eq } from "drizzle-orm";
import {
  DEFAULT_MERA_VYAPAR_PROMO,
  MERA_VYAPAR_PLACEMENTS,
  resolveSafeExternalUrl,
  resolveSafePromoImageUrl,
  type MeraVyaparPlacement,
  type MeraVyaparPromotionConfig,
} from "@/modules/commerce/mera-vyapar-promo";
import { getDb } from "@/server/db/client";
import { siteSettings } from "@/server/db/schema";

export async function getMeraVyaparPromotionConfig(): Promise<MeraVyaparPromotionConfig> {
  try {
    const db = getDb();
    const [row] = await db
      .select({ value: siteSettings.value })
      .from(siteSettings)
      .where(
        and(eq(siteSettings.key, "mera_vyapar_promotion"), eq(siteSettings.status, "published"))
      )
      .limit(1);

    if (!row || !row.value) {
      return DEFAULT_MERA_VYAPAR_PROMO;
    }

    const v = row.value;
    const placement = MERA_VYAPAR_PLACEMENTS.includes(v.placement as MeraVyaparPlacement)
      ? (v.placement as MeraVyaparPlacement)
      : DEFAULT_MERA_VYAPAR_PROMO.placement;

    return {
      isVisible:
        typeof v.isVisible === "boolean" ? v.isVisible : DEFAULT_MERA_VYAPAR_PROMO.isVisible,
      showOnCustomerDashboard:
        typeof v.showOnCustomerDashboard === "boolean"
          ? v.showOnCustomerDashboard
          : DEFAULT_MERA_VYAPAR_PROMO.showOnCustomerDashboard,
      placement,
      badgeText:
        typeof v.badgeText === "string" && v.badgeText.trim()
          ? v.badgeText.trim()
          : DEFAULT_MERA_VYAPAR_PROMO.badgeText,
      headline:
        typeof v.headline === "string" && v.headline.trim()
          ? v.headline.trim()
          : DEFAULT_MERA_VYAPAR_PROMO.headline,
      description:
        typeof v.description === "string" && v.description.trim()
          ? v.description.trim()
          : DEFAULT_MERA_VYAPAR_PROMO.description,
      disclaimer:
        typeof v.disclaimer === "string" && v.disclaimer.trim()
          ? v.disclaimer.trim()
          : DEFAULT_MERA_VYAPAR_PROMO.disclaimer,
      imageUrl: resolveSafePromoImageUrl(v.imageUrl),
      registerCtaLabel:
        typeof v.registerCtaLabel === "string" && v.registerCtaLabel.trim()
          ? v.registerCtaLabel.trim()
          : DEFAULT_MERA_VYAPAR_PROMO.registerCtaLabel,
      registerUrl: resolveSafeExternalUrl(v.registerUrl),
      accessCtaLabel:
        typeof v.accessCtaLabel === "string" && v.accessCtaLabel.trim()
          ? v.accessCtaLabel.trim()
          : DEFAULT_MERA_VYAPAR_PROMO.accessCtaLabel,
      accessUrl: resolveSafeExternalUrl(v.accessUrl),
    };
  } catch {
    return DEFAULT_MERA_VYAPAR_PROMO;
  }
}
