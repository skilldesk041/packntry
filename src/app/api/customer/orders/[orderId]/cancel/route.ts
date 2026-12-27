import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { cancelCustomerOrder } from "@/modules/commerce/customer-orders-service";
import { requireActiveUser } from "@/server/auth/guards";
import { toSafeErrorResponse, ValidationError } from "@/server/errors";

const cancelOrderSchema = z.object({
  reason: z.string().trim().min(3, "Please select or enter a cancellation reason.").max(300),
});

export async function POST(request: Request, context: { params: Promise<{ orderId: string }> }) {
  try {
    const user = await requireActiveUser();
    const { orderId } = await context.params;
    const body = await request.json().catch(() => null);
    const parsed = cancelOrderSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid cancellation reason.");
    }

    const updated = await cancelCustomerOrder(user.userId, orderId, parsed.data.reason);

    revalidatePath("/customer/orders");
    revalidatePath(`/customer/orders/${orderId}`);
    revalidatePath("/customer");
    revalidatePath("/factory/orders");

    return NextResponse.json(
      { ok: true, data: updated },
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
