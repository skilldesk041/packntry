import { NextResponse } from "next/server";
import { getCustomerDashboardData } from "@/modules/commerce/customer-portal-service";
import { requireActiveUser } from "@/server/auth/guards";
import { toSafeErrorResponse, ValidationError } from "@/server/errors";
import { dashboardQuerySchema } from "@/validations/customer";

export async function GET(request: Request) {
  try {
    const user = await requireActiveUser();
    const url = new URL(request.url);
    const parsed = dashboardQuerySchema.safeParse({
      period: url.searchParams.get("period") ?? "30d",
      from: url.searchParams.get("from") ?? undefined,
      to: url.searchParams.get("to") ?? undefined,
    });

    if (!parsed.success) {
      throw new ValidationError("Invalid dashboard filter parameters.");
    }

    const data = await getCustomerDashboardData(user.userId, user.email, parsed.data);
    return NextResponse.json(
      { ok: true, data },
      { headers: { "Cache-Control": "no-store, private" } }
    );
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, {
      status: safe.statusCode,
      headers: { "Cache-Control": "no-store, private" },
    });
  }
}
