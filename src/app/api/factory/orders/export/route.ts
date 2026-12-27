import { NextResponse } from "next/server";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { getFactoryOrdersDashboardData } from "@/modules/manufacturing/factory-orders-service";
import { sanitizeCsvCell } from "@/modules/manufacturing/product-math";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { toSafeErrorResponse } from "@/server/errors";

export async function GET() {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_DASHBOARD_READ);
    const { orders } = await getFactoryOrdersDashboardData(ctx.organizationId);

    const headers = [
      "Order Number",
      "Source",
      "Customer",
      "Phone",
      "Product",
      "Quantity",
      "Unit Price (INR)",
      "Total (INR)",
      "Payment Status",
      "Fulfillment Status",
      "Order Date",
    ];
    const lines = [headers.join(",")];
    for (const o of orders) {
      lines.push(
        [
          sanitizeCsvCell(o.orderNumber),
          sanitizeCsvCell(o.source),
          sanitizeCsvCell(o.customerName),
          sanitizeCsvCell(o.customerPhone),
          sanitizeCsvCell(o.productName),
          String(o.quantity),
          sanitizeCsvCell(o.unitPrice),
          sanitizeCsvCell(o.lineTotal),
          sanitizeCsvCell(o.paymentStatus),
          sanitizeCsvCell(o.fulfillmentStatus),
          sanitizeCsvCell(o.createdAt.slice(0, 10)),
        ].join(",")
      );
    }

    return new NextResponse(lines.join("\n"), {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'attachment; filename="packntry-factory-orders.csv"',
        "Cache-Control": "no-store",
      },
    });
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, {
      status: safe.statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
