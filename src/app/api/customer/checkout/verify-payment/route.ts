import { createHmac, timingSafeEqual } from "crypto";
import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireActiveUser } from "@/server/auth/guards";
import { getDb } from "@/server/db/client";
import {
  marketplaceNotifications,
  marketplaceOrderEvents,
  marketplaceOrders,
  paymentTransactions,
} from "@/server/db/schema";
import { getRazorpayServerConfig } from "@/server/payments/razorpay-config";
import { toSafeErrorResponse } from "@/server/errors";

const verifyPaymentSchema = z.object({
  razorpay_order_id: z.string().trim().min(5).max(120),
  razorpay_payment_id: z.string().trim().min(5).max(120),
  razorpay_signature: z.string().trim().min(10).max(256),
  orderNumber: z.string().trim().min(3).max(120),
});

export async function POST(request: Request) {
  try {
    const user = await requireActiveUser();
    const json = (await request.json()) as unknown;
    const parsed = verifyPaymentSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        { error: { code: "VALIDATION_ERROR", message: "Invalid payment verification payload." } },
        { status: 400 }
      );
    }

    const rzp = await getRazorpayServerConfig();
    if (!rzp) {
      return NextResponse.json(
        { error: { code: "GATEWAY_NOT_CONFIGURED", message: "Razorpay is not configured." } },
        { status: 503 }
      );
    }

    const expectedSig = createHmac("sha256", rzp.keySecret)
      .update(`${parsed.data.razorpay_order_id}|${parsed.data.razorpay_payment_id}`)
      .digest("hex");

    const expectedBuf = Buffer.from(expectedSig, "utf8");
    const providedBuf = Buffer.from(parsed.data.razorpay_signature, "utf8");
    if (expectedBuf.length !== providedBuf.length || !timingSafeEqual(expectedBuf, providedBuf)) {
      return NextResponse.json(
        { error: { code: "INVALID_SIGNATURE", message: "Payment signature verification failed." } },
        { status: 400 }
      );
    }

    const db = getDb();
    const [existingTxn] = await db
      .select({
        id: paymentTransactions.id,
        sourceOrderNumber: paymentTransactions.sourceOrderNumber,
        status: paymentTransactions.status,
      })
      .from(paymentTransactions)
      .where(eq(paymentTransactions.gatewayOrderId, parsed.data.razorpay_order_id))
      .limit(1);

    if (!existingTxn) {
      // Allow verifying marketplaceOrders created directly without a legacy paymentTransactions row
      try {
        const [mktOnly] = await db
          .select({
            id: marketplaceOrders.id,
            userId: marketplaceOrders.userId,
            orderNumber: marketplaceOrders.orderNumber,
            paymentStatus: marketplaceOrders.paymentStatus,
            status: marketplaceOrders.status,
          })
          .from(marketplaceOrders)
          .where(eq(marketplaceOrders.razorpayOrderId, parsed.data.razorpay_order_id))
          .limit(1);

        if (!mktOnly) {
          return NextResponse.json(
            { error: { code: "ORDER_NOT_FOUND", message: "Payment order record not found." } },
            { status: 404 }
          );
        }
        if (mktOnly.userId !== user.userId) {
          return NextResponse.json(
            {
              error: {
                code: "FORBIDDEN",
                message: "You are not authorized to verify this order.",
              },
            },
            { status: 403 }
          );
        }
        if (mktOnly.paymentStatus !== "captured") {
          await db
            .update(marketplaceOrders)
            .set({
              razorpayPaymentId: parsed.data.razorpay_payment_id,
              paymentStatus: "captured",
              status: mktOnly.status === "payment_pending" ? "confirmed" : mktOnly.status,
              updatedAt: new Date(),
            })
            .where(eq(marketplaceOrders.id, mktOnly.id));

          await db.insert(marketplaceOrderEvents).values({
            orderId: mktOnly.id,
            status: "confirmed",
            title: "Payment Verified & Order Confirmed",
            description: `Razorpay Payment ID: ${parsed.data.razorpay_payment_id}`,
            actorUserId: user.userId,
          });

          await db.insert(marketplaceNotifications).values({
            userId: user.userId,
            title: `Payment Verified for ${mktOnly.orderNumber}`,
            message: "Your payment was verified and your order is now confirmed.",
            type: "order",
            linkHref: `/customer/orders/${mktOnly.id}`,
          });
        }

        revalidatePath("/customer/orders");
        revalidatePath(`/customer/orders/${mktOnly.id}`);
        revalidatePath("/customer/track");
        revalidatePath("/customer/invoices");
        revalidatePath("/factory/orders");

        return NextResponse.json({
          ok: true,
          orderNumber: mktOnly.orderNumber,
          paymentId: parsed.data.razorpay_payment_id,
        });
      } catch {
        return NextResponse.json(
          { error: { code: "ORDER_NOT_FOUND", message: "Payment order record not found." } },
          { status: 404 }
        );
      }
    }

    // Ownership check (prevents IDOR verification against another customer's payment order).
    const ownerMarker = `|${user.email.toLowerCase()}`;
    if (!existingTxn.sourceOrderNumber.toLowerCase().endsWith(ownerMarker)) {
      return NextResponse.json(
        { error: { code: "FORBIDDEN", message: "You are not authorized to verify this order." } },
        { status: 403 }
      );
    }

    if (existingTxn.status !== "captured") {
      await db
        .update(paymentTransactions)
        .set({
          gatewayPaymentId: parsed.data.razorpay_payment_id,
          status: "captured",
          settlementStatus: "pending_settlement",
        })
        .where(eq(paymentTransactions.id, existingTxn.id));
    }

    try {
      const [mktOrder] = await db
        .select({
          id: marketplaceOrders.id,
          userId: marketplaceOrders.userId,
          orderNumber: marketplaceOrders.orderNumber,
          paymentStatus: marketplaceOrders.paymentStatus,
          status: marketplaceOrders.status,
        })
        .from(marketplaceOrders)
        .where(eq(marketplaceOrders.razorpayOrderId, parsed.data.razorpay_order_id))
        .limit(1);

      if (mktOrder && mktOrder.userId === user.userId && mktOrder.paymentStatus !== "captured") {
        await db
          .update(marketplaceOrders)
          .set({
            razorpayPaymentId: parsed.data.razorpay_payment_id,
            paymentStatus: "captured",
            status: mktOrder.status === "payment_pending" ? "confirmed" : mktOrder.status,
            updatedAt: new Date(),
          })
          .where(eq(marketplaceOrders.id, mktOrder.id));

        await db.insert(marketplaceOrderEvents).values({
          orderId: mktOrder.id,
          status: "confirmed",
          title: "Payment Verified & Order Confirmed",
          description: `Razorpay Payment ID: ${parsed.data.razorpay_payment_id}`,
          actorUserId: user.userId,
        });

        await db.insert(marketplaceNotifications).values({
          userId: user.userId,
          title: `Payment Verified for ${mktOrder.orderNumber}`,
          message: "Your payment was verified and your order is now confirmed.",
          type: "order",
          linkHref: `/customer/orders/${mktOrder.id}`,
        });
      }
    } catch {
      // Gracefully skip if marketplace_* tables are not migrated yet
    }

    revalidatePath("/customer/orders");
    revalidatePath("/customer/track");
    revalidatePath("/customer/invoices");
    revalidatePath("/factory/accounts/razorpay");
    revalidatePath("/factory/orders");

    return NextResponse.json({
      ok: true,
      orderNumber: parsed.data.orderNumber,
      paymentId: parsed.data.razorpay_payment_id,
    });
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, { status: safe.statusCode });
  }
}
