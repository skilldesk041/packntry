import { NextResponse } from "next/server";
import {
  getCustomerWishlist,
  toggleWishlistItem,
} from "@/modules/commerce/customer-portal-service";
import { requireActiveUser } from "@/server/auth/guards";
import { toSafeErrorResponse, ValidationError } from "@/server/errors";
import { wishlistToggleSchema } from "@/validations/customer";

export async function GET() {
  try {
    const user = await requireActiveUser();
    const data = await getCustomerWishlist(user.userId);
    return NextResponse.json({ ok: true, data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, {
      status: safe.statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }
}

export async function POST(request: Request) {
  try {
    const user = await requireActiveUser();
    const body = await request.json().catch(() => null);
    const parsed = wishlistToggleSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Valid productId is required.");
    }
    const result = await toggleWishlistItem(user.userId, parsed.data.productId, parsed.data.action);
    return NextResponse.json(
      { ok: true, data: result },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, {
      status: safe.statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
