import { NextResponse } from "next/server";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { getOrDefaultHrSettings } from "@/modules/manufacturing/hr-service";
import { recordSecurityEvent } from "@/server/auth/audit";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { hrSettings } from "@/server/db/schema";
import { toSafeErrorResponse, ValidationError } from "@/server/errors";
import { hrSettingsUpdateSchema } from "@/validations/hr";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_EMPLOYEES_READ);
    const data = await getOrDefaultHrSettings(ctx.organizationId);
    return NextResponse.json({ ok: true, data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, {
      status: safe.statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }
}

export async function PUT(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_SETTINGS_MANAGE);
    const body = await request.json().catch(() => null);
    const parsed = hrSettingsUpdateSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid HR settings.");
    }

    const db = getDb();
    const payload = {
      payrollFrequency: parsed.data.payrollFrequency,
      salaryPayDay: parsed.data.salaryPayDay,
      prorationDivisorDays: parsed.data.prorationDivisorDays,
      gracePeriodMinutes: parsed.data.gracePeriodMinutes,
      weeklyOffDay: parsed.data.weeklyOffDay,
      monetaryDeductionsEnabled: parsed.data.monetaryDeductionsEnabled,
      overtimeMultiplier: parsed.data.overtimeMultiplier.toFixed(2),
      employeeCodePrefix: parsed.data.employeeCodePrefix.toUpperCase(),
      updatedAt: new Date(),
    };

    const [saved] = await db
      .insert(hrSettings)
      .values({ organizationId: ctx.organizationId, ...payload })
      .onConflictDoUpdate({
        target: hrSettings.organizationId,
        set: payload,
      })
      .returning();

    await recordSecurityEvent({
      eventType: "factory.hr.settings_updated",
      actorUserId: ctx.user.userId,
      organizationId: ctx.organizationId,
      outcome: "success",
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
