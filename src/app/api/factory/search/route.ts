import { and, eq, ilike, or } from "drizzle-orm";
import { NextResponse } from "next/server";
import { requireFactoryContext } from "@/modules/manufacturing/factory-context";
import { PERMISSION_CODES } from "@/server/auth/constants";
import { getDb } from "@/server/db/client";
import { customers, invoices, manufacturingOrders, products } from "@/server/db/schema";
import { toSafeErrorResponse } from "@/server/errors";

export async function GET(request: Request) {
  try {
    const ctx = await requireFactoryContext(PERMISSION_CODES.FACTORY_DASHBOARD_READ);
    const url = new URL(request.url);
    const q = (url.searchParams.get("q") ?? "").trim();

    if (q.length < 2) {
      return NextResponse.json(
        { ok: true, results: [] },
        { headers: { "Cache-Control": "no-store" } }
      );
    }

    const pattern = `%${q.slice(0, 64)}%`;
    const db = getDb();

    const [prodRows, custRows, moRows, invRows] = await Promise.all([
      db
        .select({ id: products.id, label: products.name, meta: products.productCode })
        .from(products)
        .where(
          and(
            eq(products.organizationId, ctx.organizationId),
            or(ilike(products.name, pattern), ilike(products.productCode, pattern))
          )
        )
        .limit(4),
      db
        .select({ id: customers.id, label: customers.name, meta: customers.customerCode })
        .from(customers)
        .where(
          and(
            eq(customers.organizationId, ctx.organizationId),
            or(ilike(customers.name, pattern), ilike(customers.customerCode, pattern))
          )
        )
        .limit(4),
      db
        .select({
          id: manufacturingOrders.id,
          label: manufacturingOrders.moNumber,
          meta: manufacturingOrders.status,
        })
        .from(manufacturingOrders)
        .where(
          and(
            eq(manufacturingOrders.organizationId, ctx.organizationId),
            ilike(manufacturingOrders.moNumber, pattern)
          )
        )
        .limit(4),
      db
        .select({
          id: invoices.id,
          label: invoices.invoiceNumber,
          meta: invoices.buyerName,
        })
        .from(invoices)
        .where(
          and(
            eq(invoices.organizationId, ctx.organizationId),
            or(ilike(invoices.invoiceNumber, pattern), ilike(invoices.buyerName, pattern))
          )
        )
        .limit(4),
    ]);

    const results = [
      ...prodRows.map((r) => ({
        type: "Product",
        id: r.id,
        label: r.label,
        meta: r.meta,
        href: `/factory/products/${r.id}`,
      })),
      ...custRows.map((r) => ({
        type: "Customer",
        id: r.id,
        label: r.label,
        meta: r.meta,
        href: `/factory/customers/${r.id}`,
      })),
      ...moRows.map((r) => ({
        type: "MO",
        id: r.id,
        label: r.label,
        meta: r.meta,
        href: `/factory/manufacturing/orders/${r.id}`,
      })),
      ...invRows.map((r) => ({
        type: "Invoice",
        id: r.id,
        label: r.label,
        meta: r.meta,
        href: `/factory/accounts`,
      })),
    ];

    return NextResponse.json({ ok: true, results }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    const safe = toSafeErrorResponse(error);
    return NextResponse.json(safe.body, {
      status: safe.statusCode,
      headers: { "Cache-Control": "no-store" },
    });
  }
}
