import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { exportLogisticsShipmentsCsv } from "@/modules/manufacturing/logistics-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.LOGISTICS_REPORTS_EXPORT);
    const csv = await exportLogisticsShipmentsCsv(ctx.organizationId);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="logistics-shipments.csv"',
      },
    });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
