import "server-only";
import { eq } from "drizzle-orm";
import { getServerEnv } from "@/config/env";
import { getDb } from "@/server/db/client";
import { siteSettings } from "@/server/db/schema";

export const MOBILE_FLOATING_DOCK_KEY = "mobile_floating_dock";
export const HOMEPAGE_HERO_VARIANT_KEY = "homepage_hero_variant";
export type HomepageHeroVariant = "marketplace" | "classic";

function hasDb(): boolean {
  try {
    return Boolean(getServerEnv().DATABASE_URL);
  } catch {
    return false;
  }
}

/**
 * Defaults to OFF (`false`) until explicitly enabled by Super Admin in /su/settings.
 */
export async function getMobileFloatingDockEnabled(): Promise<boolean> {
  if (!hasDb()) return false;
  try {
    const db = getDb();
    const [row] = await db
      .select({ value: siteSettings.value })
      .from(siteSettings)
      .where(eq(siteSettings.key, MOBILE_FLOATING_DOCK_KEY))
      .limit(1);
    const val = row?.value as { enabled?: unknown } | undefined;
    return val?.enabled === true;
  } catch {
    return false;
  }
}

export async function setMobileFloatingDockEnabled(enabled: boolean): Promise<boolean> {
  const db = getDb();
  const payload = { enabled: Boolean(enabled) };

  await db
    .insert(siteSettings)
    .values({
      key: MOBILE_FLOATING_DOCK_KEY,
      value: payload,
      status: "published",
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: siteSettings.key,
      set: {
        value: payload,
        status: "published",
        updatedAt: new Date(),
      },
    });

  return Boolean(enabled);
}

/**
 * Defaults to "marketplace" (new 3-column marketplace hero).
 * Super Admin can switch to "classic" (previous dark-green brand hero) in /su/settings.
 */
export async function getHomepageHeroVariant(): Promise<HomepageHeroVariant> {
  if (!hasDb()) return "marketplace";
  try {
    const db = getDb();
    const [row] = await db
      .select({ value: siteSettings.value })
      .from(siteSettings)
      .where(eq(siteSettings.key, HOMEPAGE_HERO_VARIANT_KEY))
      .limit(1);
    const val = row?.value as { variant?: unknown } | undefined;
    return val?.variant === "classic" ? "classic" : "marketplace";
  } catch {
    return "marketplace";
  }
}

export async function setHomepageHeroVariant(
  variant: HomepageHeroVariant
): Promise<HomepageHeroVariant> {
  const db = getDb();
  const normalized: HomepageHeroVariant = variant === "classic" ? "classic" : "marketplace";
  const payload = { variant: normalized };

  await db
    .insert(siteSettings)
    .values({
      key: HOMEPAGE_HERO_VARIANT_KEY,
      value: payload,
      status: "published",
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: siteSettings.key,
      set: {
        value: payload,
        status: "published",
        updatedAt: new Date(),
      },
    });

  return normalized;
}
