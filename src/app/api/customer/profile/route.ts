import { NextResponse } from "next/server";
import {
  getCustomerProfile,
  upsertCustomerProfile,
} from "@/modules/commerce/customer-portal-service";
import { requireActiveUser } from "@/server/auth/guards";
import { toSafeErrorResponse, ValidationError } from "@/server/errors";
import { updateProfileSchema } from "@/validations/customer";

export async function GET() {
  try {
    const user = await requireActiveUser();
    const profile = await getCustomerProfile(user.userId);
    return NextResponse.json(
      { ok: true, data: profile },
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

export async function PATCH(request: Request) {
  try {
    const user = await requireActiveUser();
    const body = await request.json().catch(() => null);
    const parsed = updateProfileSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid profile data.");
    }
    const saved = await upsertCustomerProfile(user.userId, parsed.data);
    return NextResponse.json(
      { ok: true, data: saved },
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
