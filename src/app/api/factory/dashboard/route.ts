import { NextResponse } from "next/server";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import {
  getFactoryDashboardData,
  type DashboardRange,
} from "@/modules/manufacturing/factory-dashboard-service";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { toSafeErrorResponse } from "@/server/errors";

export async function GET(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_DASHBOARD_READ);
    const url = new URL(request.url);
    const rawRange = url.searchParams.get("range") ?? "30";
    const range: DashboardRange = rawRange === "7" || rawRange === "90" ? rawRange : "30";

    const data = await getFactoryDashboardData(ctx.organizationId, ctx.organizationName, range);
    return NextResponse.json({ ok: true, data }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, {
      status: safe.statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
