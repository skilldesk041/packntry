import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  getStaffOnboardingState,
  updateStaffOnboardingState,
} from "@/modules/manufacturing/onboarding-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PORTAL_ACCESS);
    const state = await getStaffOnboardingState(ctx);
    return NextResponse.json({ state });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_PORTAL_ACCESS);
    const body = (await request.json()) as unknown;
    const state = await updateStaffOnboardingState(ctx, body);
    return NextResponse.json({ state });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
