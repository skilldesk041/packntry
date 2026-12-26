import { and, desc, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import {
  marketplaceNotifications,
  marketplaceOrderEvents,
  marketplaceOrderItems,
  marketplaceOrders,
} from "@/server/db/schema";
import { NotFoundError, toSafeErrorResponse, ValidationError } from "@/server/errors";

const updateFulfillmentSchema = z.object({
  orderItemId: z.string().uuid(),
  fulfillmentStatus: z.enum([
    "confirmed",
    "processing",
    "packed",
    "dispatched",
    "out_for_delivery",
    "delivered",
    "cancelled",
  ]),
  note: z.string().trim().max(300).optional(),
});

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_DASHBOARD_READ);
    const db = getDb();

    const rows = await db
      .select({
        orderItemId: marketplaceOrderItems.id,
        orderId: marketplaceOrders.id,
        orderNumber: marketplaceOrders.orderNumber,
        productName: marketplaceOrderItems.productNameSnapshot,
        quantity: marketplaceOrderItems.quantity,
        unitPrice: marketplaceOrderItems.unitPriceSnapshot,
        lineTotal: marketplaceOrderItems.lineTotal,
        fulfillmentStatus: marketplaceOrderItems.fulfillmentStatus,
        paymentStatus: marketplaceOrders.paymentStatus,
        shippingAddress: marketplaceOrders.shippingAddressSnapshot,
        createdAt: marketplaceOrders.createdAt,
      })
      .from(marketplaceOrderItems)
      .innerJoin(marketplaceOrders, eq(marketplaceOrderItems.orderId, marketplaceOrders.id))
      .where(eq(marketplaceOrderItems.organizationId, ctx.organizationId))
      .orderBy(desc(marketplaceOrders.createdAt))
      .limit(100);

    return NextResponse.json(
      { ok: true, data: rows },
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
    const ctx = await requireFactoryContext(PERMISSION_CODES.WAREHOUSE_FULFILLMENT_VIEW);
    const body = await request.json().catch(() => null);
    const parsed = updateFulfillmentSchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid order update.");
    }

    const db = getDb();
    const result = await db.transaction(async (tx) => {
      const [item] = await tx
        .select({
          id: marketplaceOrderItems.id,
          orderId: marketplaceOrderItems.orderId,
          orderNumber: marketplaceOrders.orderNumber,
          userId: marketplaceOrders.userId,
        })
        .from(marketplaceOrderItems)
        .innerJoin(marketplaceOrders, eq(marketplaceOrderItems.orderId, marketplaceOrders.id))
        .where(
          and(
            eq(marketplaceOrderItems.id, parsed.data.orderItemId),
            eq(marketplaceOrderItems.organizationId, ctx.organizationId)
          )
        )
        .limit(1);

      if (!item) {
        throw new NotFoundError("Order item not found for this factory.");
      }

      await tx
        .update(marketplaceOrderItems)
        .set({ fulfillmentStatus: parsed.data.fulfillmentStatus })
        .where(eq(marketplaceOrderItems.id, item.id));

      await tx
        .update(marketplaceOrders)
        .set({ status: parsed.data.fulfillmentStatus, updatedAt: new Date() })
        .where(eq(marketplaceOrders.id, item.orderId));

      await tx.insert(marketplaceOrderEvents).values({
        orderId: item.orderId,
        status: parsed.data.fulfillmentStatus,
        title: `Order ${parsed.data.fulfillmentStatus.replaceAll("_", " ")}`,
        description: parsed.data.note ?? `Updated by ${ctx.organizationName}`,
        actorUserId: ctx.user.userId,
      });

      await tx.insert(marketplaceNotifications).values({
        userId: item.userId,
        title: `Order ${item.orderNumber} Updated`,
        message: `Status changed to ${parsed.data.fulfillmentStatus.replaceAll("_", " ")}.`,
        type: "order",
        linkHref: "/customer/track",
      });

      return { orderItemId: item.id, status: parsed.data.fulfillmentStatus };
    });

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
