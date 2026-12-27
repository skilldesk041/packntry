import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { getTodayIso, markAttendanceBulk } from "@/modules/manufacturing/hr-service";
import { recordSecurityEvent } from "@/server/auth/audit";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { factoryEmployees, hrAttendanceRecords } from "@/server/db/schema";
import { toSafeErrorResponse, ValidationError } from "@/server/errors";
import { hrMarkAttendanceSchema } from "@/validations/hr";

export async function GET(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_EMPLOYEES_READ);
    const url = new URL(request.url);
    const workDate = url.searchParams.get("date") || getTodayIso();
    const db = getDb();

    const rows = await db
      .select({
        id: hrAttendanceRecords.id,
        employeeId: hrAttendanceRecords.employeeId,
        employeeCode: factoryEmployees.employeeCode,
        fullName: factoryEmployees.fullName,
        workDate: hrAttendanceRecords.workDate,
        status: hrAttendanceRecords.status,
        workingHours: hrAttendanceRecords.workingHours,
        overtimeHours: hrAttendanceRecords.overtimeHours,
        lateMinutes: hrAttendanceRecords.lateMinutes,
        remarks: hrAttendanceRecords.remarks,
      })
      .from(hrAttendanceRecords)
      .innerJoin(factoryEmployees, eq(hrAttendanceRecords.employeeId, factoryEmployees.id))
      .where(
        and(
          eq(hrAttendanceRecords.organizationId, ctx.organizationId),
          eq(hrAttendanceRecords.workDate, workDate)
        )
      )
      .catch(() => []);

    return NextResponse.json(
      { ok: true, data: { workDate, items: rows } },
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
    const parsed = hrMarkAttendanceSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid attendance payload.");
    }

    const result = await markAttendanceBulk(
      ctx.organizationId,
      ctx.user.userId,
      parsed.data.workDate,
      parsed.data.entries
    );

    await recordSecurityEvent({
      eventType: "factory.hr.attendance_marked",
      actorUserId: ctx.user.userId,
      organizationId: ctx.organizationId,
      outcome: "success",
      metadata: { workDate: parsed.data.workDate, count: result.updated },
    });

    return NextResponse.json(
      { ok: true, data: result },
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
