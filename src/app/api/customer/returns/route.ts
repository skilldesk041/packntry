import { NextResponse } from "next/server";
import {
  createReturnRequest,
  getCustomerReturns,
} from "@/modules/commerce/customer-portal-service";
import { requireActiveUser } from "@/server/auth/guards";
import { toSafeErrorResponse, ValidationError } from "@/server/errors";
import { createReturnRequestSchema } from "@/validations/customer";

export async function GET() {
  try {
    const user = await requireActiveUser();
    const data = await getCustomerReturns(user.userId);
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
    const parsed = createReturnRequestSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid return request.");
    }
    const created = await createReturnRequest(user.userId, parsed.data);
    return NextResponse.json(
      { ok: true, data: created },
      { status: 201, headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, {
      status: safe.statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
