import { NextResponse } from "next/server";
import { z } from "zod";
import {
  createSavedAddress,
  deleteSavedAddress,
  getCustomerSavedAddresses,
  setDefaultAddress,
} from "@/modules/commerce/customer-portal-service";
import { requireActiveUser } from "@/server/auth/guards";
import { toSafeErrorResponse, ValidationError } from "@/server/errors";
import { savedAddressSchema } from "@/validations/customer";

const addressActionSchema = z.object({
  addressId: z.string().uuid(),
});

export async function GET() {
  try {
    const user = await requireActiveUser();
    const data = await getCustomerSavedAddresses(user.userId);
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
    const parsed = savedAddressSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid address.");
    }
    const created = await createSavedAddress(user.userId, parsed.data);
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

export async function PATCH(request: Request) {
  try {
    const user = await requireActiveUser();
    const body = await request.json().catch(() => null);
    const parsed = addressActionSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Valid addressId is required.");
    }
    const updated = await setDefaultAddress(user.userId, parsed.data.addressId);
    return NextResponse.json(
      { ok: true, data: updated },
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

export async function DELETE(request: Request) {
  try {
    const user = await requireActiveUser();
    const url = new URL(request.url);
    const addressId = url.searchParams.get("id");
    const parsed = addressActionSchema.safeParse({ addressId });
    if (!parsed.success) {
      throw new ValidationError("Valid address id query param is required.");
    }
    await deleteSavedAddress(user.userId, parsed.data.addressId);
    return NextResponse.json({ ok: true }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, {
      status: safe.statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
