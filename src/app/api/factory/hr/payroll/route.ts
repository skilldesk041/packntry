import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { calculateMonthlyPayroll, recordSalaryPayment } from "@/modules/manufacturing/hr-service";
import { recordSecurityEvent } from "@/server/auth/audit";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { factoryEmployees, hrPayrollItems, hrPayrollRuns } from "@/server/db/schema";
import { NotFoundError, toSafeErrorResponse, ValidationError } from "@/server/errors";
import {
  hrPayrollCalculateSchema,
  hrPayrollTransitionSchema,
  hrSalaryPaymentSchema,
} from "@/validations/hr";

const payrollActionSchema = z.discriminatedUnion("kind", [
  z.object({ kind: z.literal("calculate"), payload: hrPayrollCalculateSchema }),
  z.object({ kind: z.literal("transition"), payload: hrPayrollTransitionSchema }),
  z.object({ kind: z.literal("pay"), payload: hrSalaryPaymentSchema }),
]);

export async function GET(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_EMPLOYEES_READ);
    const url = new URL(request.url);
    const periodMonth = url.searchParams.get("month");
    const db = getDb();

    const runs = await db
      .select()
      .from(hrPayrollRuns)
      .where(eq(hrPayrollRuns.organizationId, ctx.organizationId))
      .orderBy(desc(hrPayrollRuns.periodMonth))
      .limit(12)
      .catch(() => []);

    const activeMonth = periodMonth || runs[0]?.periodMonth || null;
    const items = activeMonth
      ? await db
          .select({
            id: hrPayrollItems.id,
            employeeId: hrPayrollItems.employeeId,
            employeeCode: factoryEmployees.employeeCode,
            fullName: factoryEmployees.fullName,
            periodMonth: hrPayrollItems.periodMonth,
            presentDays: hrPayrollItems.presentDays,
            paidLeaveDays: hrPayrollItems.paidLeaveDays,
            absentDays: hrPayrollItems.absentDays,
            overtimeHours: hrPayrollItems.overtimeHours,
            earnedBase: hrPayrollItems.earnedBase,
            allowances: hrPayrollItems.allowances,
            overtimeEarnings: hrPayrollItems.overtimeEarnings,
            rewardsAmount: hrPayrollItems.rewardsAmount,
            grossEarnings: hrPayrollItems.grossEarnings,
            advanceRecovery: hrPayrollItems.advanceRecovery,
            otherDeductions: hrPayrollItems.otherDeductions,
            netPayable: hrPayrollItems.netPayable,
            paidAmount: hrPayrollItems.paidAmount,
            paymentStatus: hrPayrollItems.paymentStatus,
          })
          .from(hrPayrollItems)
          .innerJoin(factoryEmployees, eq(hrPayrollItems.employeeId, factoryEmployees.id))
          .where(
            and(
              eq(hrPayrollItems.organizationId, ctx.organizationId),
              eq(hrPayrollItems.periodMonth, activeMonth)
            )
          )
          .catch(() => [])
      : [];

    return NextResponse.json(
      { ok: true, data: { runs, activeMonth, items } },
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
    const parsed = payrollActionSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid payroll action.");
    }

    if (parsed.data.kind === "calculate") {
      const run = await calculateMonthlyPayroll(
        ctx.organizationId,
        ctx.user.userId,
        parsed.data.payload.periodMonth,
        parsed.data.payload.divisorDays
      );
      await recordSecurityEvent({
        eventType: "factory.hr.payroll_calculated",
        actorUserId: ctx.user.userId,
        organizationId: ctx.organizationId,
        targetId: run.id,
        outcome: "success",
      });
      return NextResponse.json(
        { ok: true, data: run },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    if (parsed.data.kind === "transition") {
      const db = getDb();
      const { payrollRunId, action } = parsed.data.payload;
      const nextStatus =
        action === "approve" ? "approved" : action === "finalize" ? "finalized" : "cancelled";
      const [updated] = await db
        .update(hrPayrollRuns)
        .set({
          status: nextStatus,
          ...(action === "approve"
            ? { approvedByUserId: ctx.user.userId, approvedAt: new Date() }
            : {}),
          ...(action === "finalize" ? { finalizedAt: new Date() } : {}),
          updatedAt: new Date(),
        })
        .where(
          and(
            eq(hrPayrollRuns.id, payrollRunId),
            eq(hrPayrollRuns.organizationId, ctx.organizationId)
          )
        )
        .returning();
      if (!updated) throw new NotFoundError("Payroll run not found.");
      return NextResponse.json(
        { ok: true, data: updated },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const payment = await recordSalaryPayment(
      ctx.organizationId,
      ctx.user.userId,
      parsed.data.payload
    );
    await recordSecurityEvent({
      eventType: "factory.hr.salary_paid",
      actorUserId: ctx.user.userId,
      organizationId: ctx.organizationId,
      targetId: payment.id,
      outcome: "success",
    });
    return NextResponse.json(
      { ok: true, data: payment },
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
