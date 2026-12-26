import { NextResponse } from "next/server";
import {
  addSupportTicketReply,
  createSupportTicket,
  getCustomerSupportTickets,
} from "@/modules/commerce/customer-portal-service";
import { requireActiveUser } from "@/server/auth/guards";
import { toSafeErrorResponse, ValidationError } from "@/server/errors";
import { createSupportTicketSchema, ticketReplySchema } from "@/validations/customer";

export async function GET() {
  try {
    const user = await requireActiveUser();
    const data = await getCustomerSupportTickets(user.userId);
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
    const parsed = createSupportTicketSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid support ticket.");
    }
    const created = await createSupportTicket(user.userId, parsed.data);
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
    const parsed = ticketReplySchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid reply.");
    }
    const msg = await addSupportTicketReply(user.userId, parsed.data.ticketId, parsed.data.body);
    return NextResponse.json({ ok: true, data: msg }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, {
      status: safe.statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
