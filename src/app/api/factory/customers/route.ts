import { NextResponse } from "next/server";
import { handleFactoryApiError } from "@/app/api/factory/_helpers";
import {
  createCustomer,
  findPotentialCustomerDuplicates,
  listCustomers,
  searchCustomersForSelector,
  updateCustomer,
} from "@/modules/manufacturing/crm-service";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { PERMISSION_CODES } from "@/server/auth/constants";
import type { CustomerStatus, CustomerType } from "@/server/db/schema";

export async function GET(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_CUSTOMERS_READ);
    const url = new URL(request.url);
    const mode = url.searchParams.get("mode");

    if (mode === "selector") {
      const q = url.searchParams.get("q") || "";
      const items = await searchCustomersForSelector(ctx, q);
      return NextResponse.json({ items });
    }

    if (mode === "duplicates") {
      const items = await findPotentialCustomerDuplicates(ctx, {
        mobile: url.searchParams.get("mobile") || undefined,
        email: url.searchParams.get("email") || undefined,
        gstin: url.searchParams.get("gstin") || undefined,
      });
      return NextResponse.json({ items });
    }

    const data = await listCustomers(ctx, {
      search: url.searchParams.get("search") || undefined,
      customerType: (url.searchParams.get("type") as CustomerType) || undefined,
      status: (url.searchParams.get("status") as CustomerStatus) || undefined,
      page: Number(url.searchParams.get("page") || 1) || 1,
    });
    return NextResponse.json(data);
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function POST(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_CUSTOMERS_CREATE);
    const body = (await request.json()) as unknown;
    const customer = await createCustomer(ctx, body);
    return NextResponse.json({ customer }, { status: 201 });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}

export async function PATCH(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_CUSTOMERS_UPDATE);
    const body = (await request.json()) as unknown;
    const customer = await updateCustomer(ctx, body);
    return NextResponse.json({ customer });
  } catch (error) {
    return handleFactoryApiError(error);
  }
}
