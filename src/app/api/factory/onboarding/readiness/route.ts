import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { getOperationalReadiness } from "@/modules/manufacturing/onboarding-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_DASHBOARD_READ);
    const readiness = await getOperationalReadiness(ctx.organizationId);
    return NextResponse.json(readiness);
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
