import { and, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { getFactoryOrdersDashboardData } from "@/modules/manufacturing/factory-orders-service";
import {
  canTransitionOrderStatus,
  getNextAllowedStatuses,
} from "@/modules/manufacturing/order-state-machine";
import { recordSecurityEvent } from "@/server/auth/audit";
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
    const data = await getFactoryOrdersDashboardData(ctx.organizationId);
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
          currentStatus: marketplaceOrderItems.fulfillmentStatus,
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

      if (!canTransitionOrderStatus(item.currentStatus, parsed.data.fulfillmentStatus)) {
        const allowed = getNextAllowedStatuses(item.currentStatus);
        throw new ValidationError(
          allowed.length > 0
            ? `Cannot transition order from '${item.currentStatus}' to '${parsed.data.fulfillmentStatus}'. Allowed: ${allowed.join(", ")}.`
            : `Order is already '${item.currentStatus}' and cannot be modified.`
        );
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

      return {
        orderItemId: item.id,
        previousStatus: item.currentStatus,
        status: parsed.data.fulfillmentStatus,
      };
    });

    await recordSecurityEvent({
      eventType: "factory.order.status_updated",
      actorUserId: ctx.user.userId,
      organizationId: ctx.organizationId,
      targetId: result.orderItemId,
      outcome: "success",
      metadata: { from: result.previousStatus, to: result.status },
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
