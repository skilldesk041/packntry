import { NextResponse } from "next/server";
import { getCustomerProfile } from "@/modules/commerce/customer-portal-service";
import { requireActiveUser } from "@/server/auth/guards";

/**
 * Lightweight, non-erroring session probe for public storefront UI (header, footer, quick-buy).
 * Always returns HTTP 200 with `no-store` so guests never trigger 401 console spam.
 * Never exposes sensitive auth tokens, permissions, or private tenant data.
 */
export async function GET() {
  try {
    const user = await requireActiveUser();
    const profile = await getCustomerProfile(user.userId).catch(() => null);
    const fullName = profile?.profile?.fullName?.trim() || "";
    const email = profile?.email?.trim() || "";
    return NextResponse.json(
      {
        authenticated: true,
        user: {
          name: fullName || email.split("@")[0] || "Account",
          email,
        },
      },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return NextResponse.json(
      { authenticated: false, user: null },
      { status: 200, headers: { "Cache-Control": "no-store" } }
    );
  }
}
