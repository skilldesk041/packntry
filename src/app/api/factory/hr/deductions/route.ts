import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { getOrDefaultHrSettings } from "@/modules/manufacturing/hr-service";
import { recordSecurityEvent } from "@/server/auth/audit";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { factoryEmployees, hrDeductions } from "@/server/db/schema";
import { NotFoundError, toSafeErrorResponse, ValidationError } from "@/server/errors";
import { hrDeductionCreateSchema, hrDeductionReviewSchema } from "@/validations/hr";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_EMPLOYEES_READ);
    const db = getDb();
    const items = await db
      .select({
        id: hrDeductions.id,
        employeeId: hrDeductions.employeeId,
        employeeCode: factoryEmployees.employeeCode,
        fullName: factoryEmployees.fullName,
        category: hrDeductions.category,
        isMonetary: hrDeductions.isMonetary,
        amount: hrDeductions.amount,
        incidentDate: hrDeductions.incidentDate,
        description: hrDeductions.description,
        employeeExplanation: hrDeductions.employeeExplanation,
        payrollMonth: hrDeductions.payrollMonth,
        status: hrDeductions.status,
        resolutionRemarks: hrDeductions.resolutionRemarks,
      })
      .from(hrDeductions)
      .innerJoin(factoryEmployees, eq(hrDeductions.employeeId, factoryEmployees.id))
      .where(eq(hrDeductions.organizationId, ctx.organizationId))
      .orderBy(desc(hrDeductions.createdAt))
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
    const parsed = hrDeductionCreateSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid deduction record.");
    }

    const settings = await getOrDefaultHrSettings(ctx.organizationId);
    if (parsed.data.isMonetary && !settings.monetaryDeductionsEnabled) {
      throw new ValidationError(
        "Monetary deductions are currently disabled. Enable and validate statutory compliance in HR Settings first."
      );
    }

    const db = getDb();
    const [created] = await db
      .insert(hrDeductions)
      .values({
        organizationId: ctx.organizationId,
        employeeId: parsed.data.employeeId,
        category: parsed.data.category,
        isMonetary: parsed.data.isMonetary,
        amount: parsed.data.isMonetary ? parsed.data.amount.toFixed(2) : "0.00",
        incidentDate: parsed.data.incidentDate,
        description: parsed.data.description,
        payrollMonth: parsed.data.payrollMonth || null,
        status: "pending",
      })
      .returning();

    await recordSecurityEvent({
      eventType: "factory.hr.deduction_recorded",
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
    const parsed = hrDeductionReviewSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid review payload.");
    }

    const db = getDb();
    const [updated] = await db
      .update(hrDeductions)
      .set({
        status: parsed.data.decision,
        employeeExplanation: parsed.data.employeeExplanation ?? undefined,
        resolutionRemarks: parsed.data.resolutionRemarks ?? null,
        approvedByUserId: ctx.user.userId,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(hrDeductions.id, parsed.data.deductionId),
          eq(hrDeductions.organizationId, ctx.organizationId)
        )
      )
      .returning();

    if (!updated) throw new NotFoundError("Deduction record not found.");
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
