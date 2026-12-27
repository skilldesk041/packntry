import { NextResponse } from "next/server";
import {
  getCustomerOrdersEnriched,
  type CustomerOrderDateRange,
  type CustomerOrderTabKey,
} from "@/modules/commerce/customer-orders-service";
import { requireActiveUser } from "@/server/auth/guards";
import { toSafeErrorResponse } from "@/server/errors";

const VALID_TABS = new Set<CustomerOrderTabKey>([
  "all",
  "pending_payment",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "returns",
]);

const VALID_RANGES = new Set<CustomerOrderDateRange>(["all", "30d", "90d", "180d", "year"]);

export async function GET(request: Request) {
  try {
    const user = await requireActiveUser();
    const { searchParams } = new URL(request.url);
    const rawTab = (searchParams.get("tab") ?? "all") as CustomerOrderTabKey;
    const rawRange = (searchParams.get("range") ?? "all") as CustomerOrderDateRange;
    const q = searchParams.get("q") ?? "";

    const data = await getCustomerOrdersEnriched(user.userId, user.email, {
      tab: VALID_TABS.has(rawTab) ? rawTab : "all",
      range: VALID_RANGES.has(rawRange) ? rawRange : "all",
      q,
    });

    return NextResponse.json(
      { ok: true, data },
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
