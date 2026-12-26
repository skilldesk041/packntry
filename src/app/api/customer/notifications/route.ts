import { NextResponse } from "next/server";
import {
  getCustomerNotifications,
  markNotificationsRead,
} from "@/modules/commerce/customer-portal-service";
import { requireActiveUser } from "@/server/auth/guards";
import { toSafeErrorResponse, ValidationError } from "@/server/errors";
import { markNotificationSchema } from "@/validations/customer";

export async function GET() {
  try {
    const user = await requireActiveUser();
    const data = await getCustomerNotifications(user.userId);
    return NextResponse.json({ ok: true, data }, { headers: { "Cache-Control": "no-store" } });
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
    const parsed = markNotificationSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError("Invalid notification payload.");
    }
    const result = await markNotificationsRead(user.userId, parsed.data);
    return NextResponse.json(result, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, {
      status: safe.statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
