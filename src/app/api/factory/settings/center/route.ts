import { NextResponse } from "next/server";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  getFactorySettingsCenterData,
  saveFactorySettingDomain,
  saveGeneralFactorySettings,
} from "@/modules/manufacturing/factory-settings-service";
import { recordSecurityEvent } from "@/server/auth/audit";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { toSafeErrorResponse, ValidationError } from "@/server/errors";
import { settingsCenterPatchSchema } from "@/validations/factory-settings-center";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_SETTINGS_READ);
    const data = await getFactorySettingsCenterData(ctx.organizationId);
    return NextResponse.json({ ok: true, data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, {
      status: safe.statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_SETTINGS_MANAGE);
    const body = await request.json().catch(() => null);
    const parsed = settingsCenterPatchSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid settings payload.");
    }

    if (parsed.data.kind === "general") {
      const updated = await saveGeneralFactorySettings(ctx.organizationId, parsed.data.payload);
      await recordSecurityEvent({
        eventType: "factory.settings.general_updated",
        actorUserId: ctx.user.userId,
        organizationId: ctx.organizationId,
        targetId: updated.id,
        outcome: "success",
      });
      return NextResponse.json(
        { ok: true, data: updated },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const saved = await saveFactorySettingDomain(
      ctx.organizationId,
      ctx.user.userId,
      parsed.data.payload.domain,
      parsed.data.payload.config
    );
    await recordSecurityEvent({
      eventType: `factory.settings.${parsed.data.payload.domain}_updated`,
      actorUserId: ctx.user.userId,
      organizationId: ctx.organizationId,
      targetId: saved.id,
      outcome: "success",
      metadata: { version: saved.version },
    });
    return NextResponse.json(
      { ok: true, data: saved },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, {
      status: safe.statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
