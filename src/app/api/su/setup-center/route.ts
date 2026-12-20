import { NextResponse } from "next/server";
import { eq } from "drizzle-orm";
import { getOperationalReadiness } from "@/modules/manufacturing/onboarding-service";
import { requireSuperAdminWithMfa } from "@/server/auth/guards";
import { getDb } from "@/server/db/client";
import { organizations } from "@/server/db/schema";
import { toSafeErrorResponse } from "@/server/errors";

export async function GET(request: Request) {
  try {
    await requireSuperAdminWithMfa();
    const db = getDb();
    const orgIdParam = new URL(request.url).searchParams.get("organizationId");

    let targetOrgId = orgIdParam;
    if (!targetOrgId) {
      const [firstFactory] = await db
        .select({ id: organizations.id })
        .from(organizations)
        .where(eq(organizations.organizationType, "packntry_internal"))
        .limit(1);
      targetOrgId = firstFactory?.id ?? null;
    }

    if (!targetOrgId) {
      return NextResponse.json({
        organizationId: null,
        items: [],
        summary: {
          totalSteps: 0,
          completedSteps: 0,
          requiredSteps: 0,
          completedRequiredSteps: 0,
          completionPercent: 0,
          operationallyReady: false,
          pendingRequired: [],
        },
      });
    }

    const readiness = await getOperationalReadiness(targetOrgId);
    return NextResponse.json({ organizationId: targetOrgId, ...readiness });
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, { status: safe.statusCode });
  }
}
