import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { maskBankAccount } from "@/modules/manufacturing/hr-math";
import { getHrEmployeeProfile } from "@/modules/manufacturing/hr-service";
import { recordSecurityEvent } from "@/server/auth/audit";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { factoryEmployees, hrEmployeeDetails } from "@/server/db/schema";
import { NotFoundError, toSafeErrorResponse, ValidationError } from "@/server/errors";
import { hrUpdateEmployeeSchema } from "@/validations/hr";

export async function GET(_request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_EMPLOYEES_READ);
    const { id } = await context.params;
    const data = await getHrEmployeeProfile(ctx.organizationId, id);
    if (!data) throw new NotFoundError("Employee not found.");
    return NextResponse.json({ ok: true, data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, {
      status: safe.statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }
}

export async function PATCH(request: Request, context: { params: Promise<{ id: string }> }) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_EMPLOYEES_UPDATE);
    const { id } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = hrUpdateEmployeeSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid update payload.");
    }

    const db = getDb();
    const [existing] = await db
      .select({ id: factoryEmployees.id })
      .from(factoryEmployees)
      .where(
        and(eq(factoryEmployees.id, id), eq(factoryEmployees.organizationId, ctx.organizationId))
      )
      .limit(1);
    if (!existing) throw new NotFoundError("Employee not found.");

    const data = parsed.data;
    const empUpdates: Record<string, unknown> = { updatedAt: new Date() };
    if (data.fullName !== undefined) empUpdates.fullName = data.fullName;
    if (data.contactNumber !== undefined) empUpdates.contactNumber = data.contactNumber || null;
    if (data.designation !== undefined) empUpdates.designation = data.designation || null;
    if (data.departmentId !== undefined) empUpdates.departmentId = data.departmentId || null;
    if (data.archive) empUpdates.employmentStatus = "resigned";
    else if (data.employmentStatus !== undefined)
      empUpdates.employmentStatus = data.employmentStatus;

    await db.update(factoryEmployees).set(empUpdates).where(eq(factoryEmployees.id, id));

    const detUpdates: Record<string, unknown> = { updatedAt: new Date() };
    if (data.employmentType !== undefined) detUpdates.employmentType = data.employmentType;
    if (data.salaryType !== undefined) detUpdates.salaryType = data.salaryType;
    if (data.baseSalary !== undefined) detUpdates.baseSalary = data.baseSalary.toFixed(2);
    if (data.allowances !== undefined) detUpdates.allowances = data.allowances.toFixed(2);
    if (data.overtimeEligible !== undefined) detUpdates.overtimeEligible = data.overtimeEligible;
    if (data.overtimeRateHourly !== undefined)
      detUpdates.overtimeRateHourly = data.overtimeRateHourly.toFixed(2);
    if (data.bankAccountHolder !== undefined)
      detUpdates.bankAccountHolder = data.bankAccountHolder || null;
    if (data.bankName !== undefined) detUpdates.bankName = data.bankName || null;
    if (data.bankAccountNumber !== undefined)
      detUpdates.bankAccountNumberMasked = maskBankAccount(data.bankAccountNumber);
    if (data.bankIfsc !== undefined) detUpdates.bankIfsc = data.bankIfsc?.toUpperCase() || null;
    if (data.address !== undefined) detUpdates.address = data.address || null;
    if (data.emergencyContactName !== undefined)
      detUpdates.emergencyContactName = data.emergencyContactName || null;
    if (data.emergencyContactPhone !== undefined)
      detUpdates.emergencyContactPhone = data.emergencyContactPhone || null;
    if (data.archive) {
      detUpdates.archivedAt = new Date();
      detUpdates.exitReason = data.exitReason ?? "Archived via HR Hub";
    }

    await db
      .update(hrEmployeeDetails)
      .set(detUpdates)
      .where(
        and(
          eq(hrEmployeeDetails.employeeId, id),
          eq(hrEmployeeDetails.organizationId, ctx.organizationId)
        )
      )
      .catch(() => undefined);

    await recordSecurityEvent({
      eventType: data.archive ? "factory.hr.employee_archived" : "factory.hr.employee_updated",
      actorUserId: ctx.user.userId,
      organizationId: ctx.organizationId,
      targetId: id,
      outcome: "success",
    });

    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, {
      status: safe.statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
