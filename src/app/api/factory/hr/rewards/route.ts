import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { recordSecurityEvent } from "@/server/auth/audit";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { factoryEmployees, hrRewards } from "@/server/db/schema";
import { NotFoundError, toSafeErrorResponse, ValidationError } from "@/server/errors";
import { hrRewardCreateSchema, hrRewardReviewSchema } from "@/validations/hr";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_EMPLOYEES_READ);
    const db = getDb();
    const items = await db
      .select({
        id: hrRewards.id,
        employeeId: hrRewards.employeeId,
        employeeCode: factoryEmployees.employeeCode,
        fullName: factoryEmployees.fullName,
        category: hrRewards.category,
        amount: hrRewards.amount,
        reason: hrRewards.reason,
        achievementDate: hrRewards.achievementDate,
        payoutMode: hrRewards.payoutMode,
        payrollMonth: hrRewards.payrollMonth,
        status: hrRewards.status,
      })
      .from(hrRewards)
      .innerJoin(factoryEmployees, eq(hrRewards.employeeId, factoryEmployees.id))
      .where(eq(hrRewards.organizationId, ctx.organizationId))
      .orderBy(desc(hrRewards.createdAt))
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
    const parsed = hrRewardCreateSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid reward payload.");
    }

    const db = getDb();
    const [created] = await db
      .insert(hrRewards)
      .values({
        organizationId: ctx.organizationId,
        employeeId: parsed.data.employeeId,
        category: parsed.data.category,
        amount:
          parsed.data.payoutMode === "recognition_only" ? "0.00" : parsed.data.amount.toFixed(2),
        reason: parsed.data.reason,
        achievementDate: parsed.data.achievementDate,
        payoutMode: parsed.data.payoutMode,
        payrollMonth: parsed.data.payrollMonth || null,
        status: "pending",
      })
      .returning();

    await recordSecurityEvent({
      eventType: "factory.hr.reward_created",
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
    const parsed = hrRewardReviewSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid reward decision.");
    }

    const db = getDb();
    const [updated] = await db
      .update(hrRewards)
      .set({
        status: parsed.data.decision,
        approvedByUserId: ctx.user.userId,
        reviewedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(
        and(
          eq(hrRewards.id, parsed.data.rewardId),
          eq(hrRewards.organizationId, ctx.organizationId)
        )
      )
      .returning();

    if (!updated) throw new NotFoundError("Reward record not found.");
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
