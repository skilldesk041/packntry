import { NextResponse } from "next/server";
import { and, eq } from "drizzle-orm";
import { verifyRazorpayWebhookSignature } from "@/modules/manufacturing/finance-math";
import { getDb } from "@/server/db/client";
import { paymentTransactions } from "@/server/db/schema";
import { getRazorpayServerConfig } from "@/server/payments/razorpay-config";

interface RazorpayWebhookPayload {
  event?: string;
  payload?: {
    payment?: {
      entity?: {
        id?: string;
        order_id?: string;
        amount?: number;
        fee?: number;
        tax?: number;
        status?: string;
        notes?: {
          organizationId?: string;
          orderNumber?: string;
        };
      };
    };
  };
}

export async function POST(request: Request) {
  const rzpConfig = await getRazorpayServerConfig();
  const secret = rzpConfig?.webhookSecret ?? process.env.RAZORPAY_WEBHOOK_SECRET;
  if (!secret || secret.trim().length === 0) {
    return NextResponse.json(
      { error: "Razorpay webhook secret is not configured." },
      { status: 503 }
    );
  }

  const signature = request.headers.get("x-razorpay-signature") ?? "";
  const rawBody = await request.text();

  if (!verifyRazorpayWebhookSignature(rawBody, signature, secret)) {
    return NextResponse.json({ error: "Invalid Razorpay webhook signature." }, { status: 401 });
  }

  let parsed: RazorpayWebhookPayload;
  try {
    parsed = JSON.parse(rawBody) as RazorpayWebhookPayload;
  } catch {
    return NextResponse.json({ error: "Malformed JSON payload." }, { status: 400 });
  }

  const payment = parsed.payload?.payment?.entity;
  if (!payment?.id) {
    return NextResponse.json({ received: true, ignored: true });
  }

  const organizationId = payment.notes?.organizationId;
  if (!organizationId) {
    return NextResponse.json({ received: true, ignored: true, reason: "missing_organization_id" });
  }

  const db = getDb();
  const idempotencyKey = `rzp_wh_${payment.id}_${parsed.event ?? "event"}`;

  const [existing] = await db
    .select({ id: paymentTransactions.id })
    .from(paymentTransactions)
    .where(
      and(
        eq(paymentTransactions.organizationId, organizationId),
        eq(paymentTransactions.idempotencyKey, idempotencyKey)
      )
    )
    .limit(1);

  if (existing) {
    return NextResponse.json({ received: true, deduplicated: true, id: existing.id });
  }

  const amountInr = ((payment.amount ?? 0) / 100).toFixed(2);
  const feeInr = ((payment.fee ?? 0) / 100).toFixed(2);
  const taxInr = ((payment.tax ?? 0) / 100).toFixed(2);

  const [created] = await db
    .insert(paymentTransactions)
    .values({
      organizationId,
      paymentNumber: `RZP-${payment.id.slice(-8).toUpperCase()}`,
      gateway: "razorpay",
      gatewayPaymentId: payment.id,
      gatewayOrderId: payment.order_id ?? null,
      sourceOrderNumber: payment.notes?.orderNumber ?? payment.order_id ?? payment.id,
      amount: amountInr,
      gatewayFee: feeInr,
      gatewayTax: taxInr,
      status: payment.status === "captured" ? "captured" : "pending",
      settlementStatus: payment.status === "captured" ? "pending_settlement" : "not_applicable",
      idempotencyKey,
    })
    .returning({ id: paymentTransactions.id });

  return NextResponse.json({ received: true, deduplicated: false, id: created.id });
}
