import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getHomepageHeroVariant,
  setHomepageHeroVariant,
} from "@/modules/platform/ui-settings.server";
import { recordSecurityEvent } from "@/server/auth/audit";
import { requireSuperAdminWithMfa } from "@/server/auth/guards";
import { toSafeErrorResponse, ValidationError } from "@/server/errors";

const variantSchema = z.object({
  variant: z.enum(["marketplace", "classic"]),
});

export async function GET() {
  try {
    await requireSuperAdminWithMfa();
    const variant = await getHomepageHeroVariant();
    return NextResponse.json({ ok: true, variant }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, {
      status: safe.statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }
}

export async function POST(request: Request) {
  try {
    const admin = await requireSuperAdminWithMfa();
    const body = await request.json().catch(() => null);
    const parsed = variantSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Variant must be either 'marketplace' or 'classic'.");
    }

    const variant = await setHomepageHeroVariant(parsed.data.variant);

    await recordSecurityEvent({
      eventType: "su.settings.homepage_hero_variant_updated",
      actorUserId: admin.userId,
      targetId: "homepage_hero_variant",
      outcome: "success",
      metadata: { variant },
    });

    revalidatePath("/", "layout");

    return NextResponse.json({ ok: true, variant }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, {
      status: safe.statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
