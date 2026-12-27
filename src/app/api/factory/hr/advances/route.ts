import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { getTodayIso, recordAdvanceAction } from "@/modules/manufacturing/hr-service";
import { recordSecurityEvent } from "@/server/auth/audit";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { factoryEmployees, hrAdvances } from "@/server/db/schema";
import { toSafeErrorResponse, ValidationError } from "@/server/errors";
import { hrAdvanceActionSchema, hrAdvanceCreateSchema } from "@/validations/hr";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_EMPLOYEES_READ);
    const db = getDb();
    const items = await db
      .select({
        id: hrAdvances.id,
        employeeId: hrAdvances.employeeId,
        employeeCode: factoryEmployees.employeeCode,
        fullName: factoryEmployees.fullName,
        requestedAmount: hrAdvances.requestedAmount,
        approvedAmount: hrAdvances.approvedAmount,
        disbursedAmount: hrAdvances.disbursedAmount,
        recoveredAmount: hrAdvances.recoveredAmount,
        remainingBalance: hrAdvances.remainingBalance,
        installmentAmount: hrAdvances.installmentAmount,
        installmentCount: hrAdvances.installmentCount,
        recoveryStartMonth: hrAdvances.recoveryStartMonth,
        reason: hrAdvances.reason,
        paymentMethod: hrAdvances.paymentMethod,
        status: hrAdvances.status,
        requestDate: hrAdvances.requestDate,
        remarks: hrAdvances.remarks,
      })
      .from(hrAdvances)
      .innerJoin(factoryEmployees, eq(hrAdvances.employeeId, factoryEmployees.id))
      .where(eq(hrAdvances.organizationId, ctx.organizationId))
      .orderBy(desc(hrAdvances.createdAt))
      .limit(100)
      .catch(() => []);

    return NextResponse.json(
      { ok: true, data: items },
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

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_EMPLOYEES_UPDATE);
    const body = await request.json().catch(() => null);
    const parsed = hrAdvanceCreateSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid advance request.");
    }

    const db = getDb();
    const instCount = Math.max(1, parsed.data.installmentCount);
    const estInst = (parsed.data.requestedAmount / instCount).toFixed(2);
    const [created] = await db
      .insert(hrAdvances)
      .values({
        organizationId: ctx.organizationId,
        employeeId: parsed.data.employeeId,
        requestedAmount: parsed.data.requestedAmount.toFixed(2),
        installmentCount: instCount,
        installmentAmount: estInst,
        recoveryStartMonth: parsed.data.recoveryStartMonth || null,
        paymentMethod: parsed.data.paymentMethod,
        reason: parsed.data.reason,
        status: "requested",
        requestDate: getTodayIso(),
      })
      .returning();

    await recordSecurityEvent({
      eventType: "factory.hr.advance_requested",
      actorUserId: ctx.user.userId,
      organizationId: ctx.organizationId,
      targetId: created.id,
      outcome: "success",
    });

    return NextResponse.json(
      { ok: true, data: created },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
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
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_EMPLOYEES_UPDATE);
    const body = await request.json().catch(() => null);
    const parsed = hrAdvanceActionSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid advance action.");
    }

    const updated = await recordAdvanceAction(ctx.organizationId, ctx.user.userId, parsed.data);
    await recordSecurityEvent({
      eventType: `factory.hr.advance_${parsed.data.action}`,
      actorUserId: ctx.user.userId,
      organizationId: ctx.organizationId,
      targetId: parsed.data.advanceId,
      outcome: "success",
    });

    return NextResponse.json(
      { ok: true, data: updated },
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
