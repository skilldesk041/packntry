import { NextResponse } from "next/server";
import { getCustomerOrderDetail } from "@/modules/commerce/customer-orders-service";
import { requireActiveUser } from "@/server/auth/guards";
import { NotFoundError, toSafeErrorResponse } from "@/server/errors";

export async function GET(_request: Request, context: { params: Promise<{ orderId: string }> }) {
  try {
    const user = await requireActiveUser();
    const { orderId } = await context.params;
    const detail = await getCustomerOrderDetail(user.userId, user.email, orderId);
    if (!detail) {
      throw new NotFoundError("Order not found.");
    }
    return NextResponse.json(
      { ok: true, data: detail },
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
