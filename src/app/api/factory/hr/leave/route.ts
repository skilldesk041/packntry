import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { factoryEmployees, hrLeaveRequests } from "@/server/db/schema";
import { NotFoundError, toSafeErrorResponse, ValidationError } from "@/server/errors";
import { hrLeaveRequestSchema, hrLeaveReviewSchema } from "@/validations/hr";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_EMPLOYEES_READ);
    const db = getDb();
    const items = await db
      .select({
        id: hrLeaveRequests.id,
        employeeId: hrLeaveRequests.employeeId,
        employeeCode: factoryEmployees.employeeCode,
        fullName: factoryEmployees.fullName,
        leaveType: hrLeaveRequests.leaveType,
        isPaid: hrLeaveRequests.isPaid,
        startDate: hrLeaveRequests.startDate,
        endDate: hrLeaveRequests.endDate,
        totalDays: hrLeaveRequests.totalDays,
        isHalfDay: hrLeaveRequests.isHalfDay,
        reason: hrLeaveRequests.reason,
        status: hrLeaveRequests.status,
        reviewRemarks: hrLeaveRequests.reviewRemarks,
        createdAt: hrLeaveRequests.createdAt,
      })
      .from(hrLeaveRequests)
      .innerJoin(factoryEmployees, eq(hrLeaveRequests.employeeId, factoryEmployees.id))
      .where(eq(hrLeaveRequests.organizationId, ctx.organizationId))
      .orderBy(desc(hrLeaveRequests.createdAt))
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
    const parsed = hrLeaveRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid leave request.");
    }

    const start = new Date(`${parsed.data.startDate}T00:00:00Z`);
    const end = new Date(`${parsed.data.endDate}T00:00:00Z`);
    if (end < start) {
      throw new ValidationError("End date cannot be before start date.");
    }
    const diffDays = parsed.data.isHalfDay
      ? 0.5
      : Math.max(1, Math.round((end.getTime() - start.getTime()) / 86_400_000) + 1);

    const db = getDb();
    const [created] = await db
      .insert(hrLeaveRequests)
      .values({
        organizationId: ctx.organizationId,
        employeeId: parsed.data.employeeId,
        leaveType: parsed.data.leaveType,
        isPaid: parsed.data.isPaid,
        startDate: parsed.data.startDate,
        endDate: parsed.data.endDate,
        totalDays: diffDays.toFixed(1),
        isHalfDay: parsed.data.isHalfDay,
        reason: parsed.data.reason,
        status: "pending",
      })
      .returning();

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
    const parsed = hrLeaveReviewSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid review payload.");
    }

    const db = getDb();
    const [updated] = await db
      .update(hrLeaveRequests)
      .set({
        status: parsed.data.decision,
        reviewRemarks: parsed.data.remarks ?? null,
        reviewedByUserId: ctx.user.userId,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(hrLeaveRequests.id, parsed.data.leaveId),
          eq(hrLeaveRequests.organizationId, ctx.organizationId)
        )
      )
      .returning();

    if (!updated) throw new NotFoundError("Leave request not found.");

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
