import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { exportInventoryCsv } from "@/modules/manufacturing/inventory-service";
import { PERMISSION_CODES } from "@/server/auth/constants";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_INVENTORY_REPORTS_EXPORT);
    const includeCost = ctx.permissions.has(PERMISSION_CODES.FACTORY_INVENTORY_COST_VIEW);
    const csv = await exportInventoryCsv(ctx.organizationId, includeCost);
    return new NextResponse(csv, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="packntry-inventory-report.csv"',
      },
    });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
