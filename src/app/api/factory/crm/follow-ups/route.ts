import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import {
  createFollowUp,
  listFollowUps,
  updateFollowUpStatus,
} from "@/modules/manufacturing/crm-service";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_CRM_FOLLOWUPS_READ);
    const items = await listFollowUps(ctx);
    return NextResponse.json({ items });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_CRM_FOLLOWUPS_MANAGE);
    const body = (await request.json()) as unknown;
    const followUp = await createFollowUp(ctx, body);
    return NextResponse.json({ followUp }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_CRM_FOLLOWUPS_MANAGE);
    const body = (await request.json()) as unknown;
    const followUp = await updateFollowUpStatus(ctx, body);
    return NextResponse.json({ followUp });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
