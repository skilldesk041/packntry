import { NextResponse } from "next/server";
import { getCustomerShellCounts } from "@/modules/commerce/customer-portal-service";
import { requireActiveUser } from "@/server/auth/guards";
import { toSafeErrorResponse } from "@/server/errors";

export async function GET() {
  try {
    const user = await requireActiveUser();
    const counts = await getCustomerShellCounts(user.userId);
    return NextResponse.json(
      { ok: true, data: counts },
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
