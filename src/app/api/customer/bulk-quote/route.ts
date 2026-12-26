import crypto from "node:crypto";
import { NextResponse } from "next/server";
import { requireActiveUser } from "@/server/auth/guards";
import { getDb } from "@/server/db/client";
import { publicEnquiries } from "@/server/db/schema";
import { toSafeErrorResponse, ValidationError } from "@/server/errors";
import { bulkOrderEnquirySchema } from "@/validations/customer";

export async function POST(request: Request) {
  try {
    const user = await requireActiveUser();
    const body = await request.json().catch(() => null);
    const parsed = bulkOrderEnquirySchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message ?? "Invalid bulk order request.");
    }

    const db = getDb();
    const ref = `BLK-${Date.now().toString(36).toUpperCase()}-${crypto.randomBytes(2).toString("hex").toUpperCase()}`;

    const [created] = await db
      .insert(publicEnquiries)
      .values({
        referenceNumber: ref,
        enquiryType: "wholesale_enquiry",
        contactName: user.displayName ?? user.email.split("@")[0] ?? "Customer",
        businessName: parsed.data.businessName ?? null,
        email: user.email,
        phone: parsed.data.phone,
        city: parsed.data.city,
        state: parsed.data.state,
        productPublicationId: parsed.data.productPublicationId ?? null,
        estimatedQuantity: parsed.data.estimatedQuantity,
        quantityUnit: parsed.data.quantityUnit,
        subject: parsed.data.productName
          ? `Bulk Quote: ${parsed.data.productName}`
          : "Bulk Order Quotation Request",
        message: parsed.data.message,
        status: "new",
      })
      .returning({
        id: publicEnquiries.id,
        referenceNumber: publicEnquiries.referenceNumber,
        status: publicEnquiries.status,
        createdAt: publicEnquiries.createdAt,
      });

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
