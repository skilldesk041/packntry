import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import {
  getMobileFloatingDockEnabled,
  setMobileFloatingDockEnabled,
} from "@/modules/platform/ui-settings.server";
import { recordSecurityEvent } from "@/server/auth/audit";
import { requireSuperAdminWithMfa } from "@/server/auth/guards";
import { toSafeErrorResponse, ValidationError } from "@/server/errors";

const toggleSchema = z.object({
  enabled: z.boolean(),
});

export async function GET() {
  try {
    await requireSuperAdminWithMfa();
    const enabled = await getMobileFloatingDockEnabled();
    return NextResponse.json({ ok: true, enabled }, { headers: { "Cache-Control": "no-store" } });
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
    const parsed = toggleSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Boolean 'enabled' field is required.");
    }

    const enabled = await setMobileFloatingDockEnabled(parsed.data.enabled);

    await recordSecurityEvent({
      eventType: "su.settings.mobile_floating_dock_updated",
      actorUserId: admin.userId,
      targetId: "mobile_floating_dock",
      outcome: "success",
      metadata: { enabled },
    });

    revalidatePath("/", "layout");

    return NextResponse.json({ ok: true, enabled }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, {
      status: safe.statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
