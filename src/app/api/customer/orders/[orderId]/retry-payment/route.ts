import { eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { getCustomerOrderDetail } from "@/modules/commerce/customer-orders-service";
import { requireActiveUser } from "@/server/auth/guards";
import { getDb } from "@/server/db/client";
import { marketplaceOrders, paymentTransactions } from "@/server/db/schema";
import { toSafeErrorResponse } from "@/server/errors";
import { getRazorpayServerConfig } from "@/server/payments/razorpay-config";

export async function POST(_request: Request, context: { params: Promise<{ orderId: string }> }) {
  try {
    const user = await requireActiveUser();
    const { orderId } = await context.params;

    const order = await getCustomerOrderDetail(user.userId, user.email, orderId);
    if (!order) {
      return NextResponse.json(
        { error: { code: "NOT_FOUND", message: "Order not found." } },
        { status: 404 }
      );
    }

    if (order.paymentStatus === "captured" || order.paymentStatus === "paid") {
      return NextResponse.json(
        { error: { code: "ALREADY_PAID", message: "This order has already been paid." } },
        { status: 400 }
      );
    }

    if (order.status === "cancelled") {
      return NextResponse.json(
        { error: { code: "ORDER_CANCELLED", message: "Cancelled orders cannot be paid." } },
        { status: 400 }
      );
    }

    const rzp = await getRazorpayServerConfig();
    if (!rzp || !rzp.enabled) {
      return NextResponse.json(
        {
          error: {
            code: "GATEWAY_NOT_CONFIGURED",
            message:
              "Online payment gateway is currently unavailable. Please contact PacknTry support.",
          },
        },
        { status: 503 }
      );
    }

    const amountPaise = Math.round(Number(order.totalAmount) * 100);
    if (!Number.isFinite(amountPaise) || amountPaise < 100) {
      return NextResponse.json(
        { error: { code: "INVALID_AMOUNT", message: "Order payable amount is invalid." } },
        { status: 400 }
      );
    }

    let razorpayOrderId = order.razorpayOrderId;

    // Create a fresh Razorpay order only if none exists yet or previous payment failed.
    if (!razorpayOrderId || order.paymentStatus === "failed") {
      const basicAuth = Buffer.from(`${rzp.keyId}:${rzp.keySecret}`).toString("base64");
      const rzpRes = await fetch("https://api.razorpay.com/v1/orders", {
        method: "POST",
        headers: {
          Authorization: `Basic ${basicAuth}`,
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          amount: amountPaise,
          currency: "INR",
          receipt: order.orderNumber,
          notes: {
            orderNumber: order.orderNumber,
            customerUserId: user.userId,
            customerEmail: user.email,
            retry: "true",
          },
        }),
        cache: "no-store",
      });

      if (!rzpRes.ok) {
        return NextResponse.json(
          {
            error: {
              code: "RAZORPAY_ORDER_FAILED",
              message: "Could not initialize payment session with Razorpay. Please try again.",
            },
          },
          { status: 502 }
        );
      }

      const rzpOrder = (await rzpRes.json()) as { id: string; amount: number; currency: string };
      razorpayOrderId = rzpOrder.id;

      const db = getDb();
      if (order.source === "marketplace") {
        await db
          .update(marketplaceOrders)
          .set({ razorpayOrderId, paymentStatus: "pending", updatedAt: new Date() })
          .where(eq(marketplaceOrders.id, order.id));
      } else {
        await db
          .update(paymentTransactions)
          .set({ gatewayOrderId: razorpayOrderId, status: "pending" })
          .where(eq(paymentTransactions.id, order.id));
      }
    }

    return NextResponse.json(
      {
        ok: true,
        keyId: rzp.keyId,
        mode: rzp.mode,
        razorpayOrderId,
        amountPaise,
        currency: "INR",
        orderNumber: order.orderNumber,
        prefill: {
          name: order.shippingAddress?.recipientName ?? user.displayName ?? user.email,
          email: user.email,
          contact: order.shippingAddress?.phone ?? "",
        },
      },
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
