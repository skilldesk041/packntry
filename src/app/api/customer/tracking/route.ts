import { NextResponse } from "next/server";
import { getCustomerTrackingData } from "@/modules/commerce/customer-tracking-service";
import { requireActiveUser } from "@/server/auth/guards";
import { toSafeErrorResponse, ValidationError } from "@/server/errors";
import { trackingQuerySchema } from "@/validations/tracking";

export async function GET(request: Request) {
  try {
    const user = await requireActiveUser();
    const url = new URL(request.url);
    const parsed = trackingQuerySchema.safeParse({
      q: url.searchParams.get("q") ?? undefined,
      tab: url.searchParams.get("tab") ?? "all",
      paymentStatus: url.searchParams.get("paymentStatus") ?? "all",
      from: url.searchParams.get("from") ?? undefined,
      to: url.searchParams.get("to") ?? undefined,
      page: url.searchParams.get("page") ?? 1,
      pageSize: url.searchParams.get("pageSize") ?? 10,
    });

    if (!parsed.success) {
      throw new ValidationError("Invalid tracking query parameters.");
    }

    const data = await getCustomerTrackingData(user.userId, user.email, parsed.data);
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
