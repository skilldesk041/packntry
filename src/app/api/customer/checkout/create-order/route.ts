import { inArray, eq } from "drizzle-orm";
import { NextResponse } from "next/server";
import { z } from "zod";
import { requireActiveUser } from "@/server/auth/guards";
import { getDb } from "@/server/db/client";
import { organizations, paymentTransactions, publicProducts } from "@/server/db/schema";
import { getRazorpayServerConfig } from "@/server/payments/razorpay-config";
import { toSafeErrorResponse } from "@/server/errors";

const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.string().uuid(),
        quantity: z.coerce.number().int().min(1).max(1000),
      })
    )
    .min(1, "Your cart is empty."),
  customerName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(8).max(20),
  shippingAddress: z.string().trim().min(10).max(500),
});

export async function POST(request: Request) {
  try {
    const user = await requireActiveUser();
    const json = (await request.json()) as unknown;
    const parsed = createOrderSchema.safeParse(json);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: {
            code: "VALIDATION_ERROR",
            message: parsed.error.issues[0]?.message ?? "Invalid checkout payload.",
          },
        },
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
              "Razorpay checkout is not configured yet. Please add Razorpay credentials in Super Admin → Integrations (/su/integrations).",
          },
        },
        { status: 503 }
      );
    }

    const db = getDb();
    const productIds = parsed.data.items.map((i) => i.productId);
    const dbProducts = await db
      .select({
        id: publicProducts.id,
        name: publicProducts.name,
        publicPriceInr: publicProducts.publicPriceInr,
        status: publicProducts.status,
      })
      .from(publicProducts)
      .where(inArray(publicProducts.id, productIds));

    const productMap = new Map(dbProducts.map((p) => [p.id, p]));
    let totalInr = 0;

    for (const item of parsed.data.items) {
      const prod = productMap.get(item.productId);
      if (!prod || prod.status !== "published") {
        return NextResponse.json(
          {
            error: {
              code: "PRODUCT_UNAVAILABLE",
              message: "One or more items in your cart are no longer available.",
            },
          },
          { status: 400 }
        );
      }
      const price = Number(prod.publicPriceInr ?? 0);
      if (!Number.isFinite(price) || price <= 0) {
        return NextResponse.json(
          {
            error: {
              code: "PRICE_UNAVAILABLE",
              message: `${prod.name} does not have a published online price. Please submit a bulk enquiry instead.`,
            },
          },
          { status: 400 }
        );
      }
      totalInr += price * item.quantity;
    }

    const amountPaise = Math.round(totalInr * 100);
    if (amountPaise < 100) {
      return NextResponse.json(
        {
          error: {
            code: "INVALID_AMOUNT",
            message: "Minimum payable order amount is ₹1.00.",
          },
        },
        { status: 400 }
      );
    }

    const orderNumber = `ORD-${Date.now().toString(36).toUpperCase()}-${Math.floor(100 + Math.random() * 900)}`;

    const [internalOrg] = await db
      .select({ id: organizations.id })
      .from(organizations)
      .where(eq(organizations.organizationType, "packntry_internal"))
      .limit(1);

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
        receipt: orderNumber,
        notes: {
          organizationId: internalOrg?.id ?? "",
          orderNumber,
          customerUserId: user.userId,
          customerEmail: user.email,
          customerName: parsed.data.customerName,
          phone: parsed.data.phone,
          shippingAddress: parsed.data.shippingAddress.slice(0, 250),
        },
      }),
      cache: "no-store",
    });

    if (!rzpRes.ok) {
      const errBody = await rzpRes.text().catch(() => "");
      return NextResponse.json(
        {
          error: {
            code: "RAZORPAY_ORDER_FAILED",
            message: errBody
              ? "Razorpay rejected the order request. Please verify Key ID & Secret in /su/integrations."
              : `Razorpay order creation failed (${rzpRes.status}).`,
          },
        },
        { status: 502 }
      );
    }

    const rzpOrder = (await rzpRes.json()) as { id: string; amount: number; currency: string };

    if (internalOrg) {
      await db.insert(paymentTransactions).values({
        organizationId: internalOrg.id,
        paymentNumber: orderNumber,
        gateway: "razorpay",
        gatewayOrderId: rzpOrder.id,
        sourceOrderNumber: `${orderNumber}|${user.email}`,
        amount: (amountPaise / 100).toFixed(2),
        gatewayFee: "0.00",
        gatewayTax: "0.00",
        status: "pending",
        settlementStatus: "not_applicable",
        idempotencyKey: `cust_ord_${rzpOrder.id}`,
      });
    }

    return NextResponse.json({
      keyId: rzp.keyId,
      mode: rzp.mode,
      razorpayOrderId: rzpOrder.id,
      amountPaise: rzpOrder.amount,
      currency: rzpOrder.currency || "INR",
      orderNumber,
      prefill: {
        name: parsed.data.customerName,
        email: user.email,
        contact: parsed.data.phone,
      },
    });
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, { status: safe.statusCode });
  }
}
