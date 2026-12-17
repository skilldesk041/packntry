import { NextResponse } from "next/server";
import { exportProductsCsv } from "@/modules/manufacturing/product-service";
import { toSafeErrorResponse } from "@/server/errors";

export async function GET() {
  try {
    const csv = await exportProductsCsv();
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="packntry-products.csv"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, { status: safe.statusCode });
  }
}
