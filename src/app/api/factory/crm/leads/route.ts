import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { createLead, listLeads, updateLeadStage } from "@/modules/manufacturing/crm-service";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { PERMISSION_CODES } from "@/server/auth/constants";
import type { LeadStage } from "@/server/db/schema";

export async function GET(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_CRM_LEADS_READ);
    const url = new URL(request.url);
    const data = await listLeads(ctx, {
      stage: (url.searchParams.get("stage") as LeadStage) || undefined,
      search: url.searchParams.get("search") || undefined,
      page: Number(url.searchParams.get("page") || 1) || 1,
    });
    return NextResponse.json(data);
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_CRM_LEADS_CREATE);
    const body = (await request.json()) as unknown;
    const lead = await createLead(ctx, body);
    return NextResponse.json({ lead }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_CRM_LEADS_UPDATE);
    const body = (await request.json()) as unknown;
    const lead = await updateLeadStage(ctx, body);
    return NextResponse.json({ lead });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
