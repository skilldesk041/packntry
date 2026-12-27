import { desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { factoryEmployees, hrPerformanceReviews } from "@/server/db/schema";
import { toSafeErrorResponse, ValidationError } from "@/server/errors";
import { hrPerformanceReviewSchema } from "@/validations/hr";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_EMPLOYEES_READ);
    const db = getDb();
    const items = await db
      .select({
        id: hrPerformanceReviews.id,
        employeeId: hrPerformanceReviews.employeeId,
        employeeCode: factoryEmployees.employeeCode,
        fullName: factoryEmployees.fullName,
        reviewPeriod: hrPerformanceReviews.reviewPeriod,
        attendanceScore: hrPerformanceReviews.attendanceScore,
        qualityNotes: hrPerformanceReviews.qualityNotes,
        supervisorFeedback: hrPerformanceReviews.supervisorFeedback,
        createdAt: hrPerformanceReviews.createdAt,
      })
      .from(hrPerformanceReviews)
      .innerJoin(factoryEmployees, eq(hrPerformanceReviews.employeeId, factoryEmployees.id))
      .where(eq(hrPerformanceReviews.organizationId, ctx.organizationId))
      .orderBy(desc(hrPerformanceReviews.createdAt))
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
    const parsed = hrPerformanceReviewSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid review data.");
    }

    const db = getDb();
    const [created] = await db
      .insert(hrPerformanceReviews)
      .values({
        organizationId: ctx.organizationId,
        employeeId: parsed.data.employeeId,
        reviewPeriod: parsed.data.reviewPeriod,
        qualityNotes: parsed.data.qualityNotes ?? null,
        supervisorFeedback: parsed.data.supervisorFeedback,
        reviewerUserId: ctx.user.userId,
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
