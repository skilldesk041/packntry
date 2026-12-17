import { NextResponse } from "next/server";
import { submitPublicEnquiry } from "@/modules/commerce/public-enquiries";
import { checkRateLimit } from "@/server/auth/rate-limit";
import { toSafeErrorResponse, ValidationError } from "@/server/errors";
import { publicEnquirySchema } from "@/validations/public";

export async function POST(request: Request) {
  try {
    const ip = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
    const rate = checkRateLimit(`public-enquiry:${ip}`, {
      windowMs: 15 * 60 * 1000,
      maxAttempts: 10,
    });
    if (!rate.allowed) {
      return NextResponse.json(
        {
          error: {
            code: "RATE_LIMITED",
            message: "Too many enquiries submitted. Please try again later.",
          },
        },
        { status: 429, headers: { "Cache-Control": "no-store" } }
      );
    }

    const body = await request.json().catch(() => null);
    const parsed = publicEnquirySchema.safeParse(body);
    if (!parsed.success) {
      throw new ValidationError(parsed.error.issues[0]?.message || "Invalid enquiry submission.");
    }

    const result = await submitPublicEnquiry(parsed.data);
    return NextResponse.json(
      {
        referenceNumber: result.referenceNumber,
        status: "new",
        deduplicated: result.deduplicated,
      },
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
