import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { convertEnquiryToLead, convertLeadToCustomer } from "@/modules/manufacturing/crm-service";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { mode?: string };
    if (body.mode === "enquiry_to_lead") {
      const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_CRM_ENQUIRIES_MANAGE);
      const lead = await convertEnquiryToLead(ctx, body);
      return NextResponse.json({ lead }, { status: 201 });
    }
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_CRM_LEADS_CONVERT);
    const result = await convertLeadToCustomer(ctx, body);
    return NextResponse.json(result, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
