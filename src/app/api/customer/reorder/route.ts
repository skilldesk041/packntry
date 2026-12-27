import { NextResponse } from "next/server";
import { verifyReorderProduct } from "@/modules/commerce/customer-portal-service";
import { requireActiveUser } from "@/server/auth/guards";
import { toSafeErrorResponse, ValidationError } from "@/server/errors";
import { reorderVerifySchema } from "@/validations/customer";

export async function POST(request: Request) {
  try {
    await requireActiveUser();
    const body = await request.json().catch(() => null);
    const parsed = reorderVerifySchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Valid productId is required.");
    }
    const result = await verifyReorderProduct(
      parsed.data.productId,
      parsed.data.historicalUnitPriceInr
    );
    return NextResponse.json(
      { ok: true, data: result },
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
