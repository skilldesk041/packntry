import "server-only";
import { desc, eq, sql } from "drizzle-orm";
import { getServerEnv } from "@/config/env";
import { computeOrderKpis } from "@/modules/manufacturing/order-state-machine";
import { getDb } from "@/server/db/client";
import {
  invoices,
  marketplaceOrderEvents,
  marketplaceOrderItems,
  marketplaceOrders,
  marketplaceReturnRequests,
} from "@/server/db/schema";

function hasDb(): boolean {
  try {
    return Boolean(getServerEnv().DATABASE_URL);
  } catch {
    return false;
  }
}

export interface FactoryOrderRowDTO {
  orderItemId: string;
  orderId: string;
  orderNumber: string;
  source: string;
  productName: string;
  productSlug: string | null;
  quantity: number;
  unitPrice: string;
  lineTotal: string;
  fulfillmentStatus: string;
  paymentStatus: string;
  paymentMethod: string;
  customerName: string;
  customerPhone: string;
  shippingCity: string;
  shippingAddressText: string;
  createdAt: string;
}

export interface FactoryReturnRowDTO {
  id: string;
  reason: string;
  status: string;
  requestedAt: string;
}

export interface FactoryInvoiceRowDTO {
  id: string;
  invoiceNumber: string;
  totalAmount: string;
  status: string;
  issuedAt: string;
}

export async function getFactoryOrdersDashboardData(organizationId: string) {
  if (!hasDb()) {
    return {
      orders: [] as FactoryOrderRowDTO[],
      kpis: computeOrderKpis([], 0),
      returns: [] as FactoryReturnRowDTO[],
      invoicesList: [] as FactoryInvoiceRowDTO[],
      eventsByOrder: {} as Record<
        string,
        Array<{ status: string; title: string; description: string | null; createdAt: string }>
      >,
    };
  }

  const db = getDb();

  let orders: FactoryOrderRowDTO[] = [];
  let returns: FactoryReturnRowDTO[] = [];
  let invoicesList: FactoryInvoiceRowDTO[] = [];
  const eventsByOrder: Record<
    string,
    Array<{ status: string; title: string; description: string | null; createdAt: string }>
  > = {};

  try {
    const dbRows = await db
      .select({
        orderItemId: marketplaceOrderItems.id,
        orderId: marketplaceOrders.id,
        orderNumber: marketplaceOrders.orderNumber,
        productName: marketplaceOrderItems.productNameSnapshot,
        quantity: marketplaceOrderItems.quantity,
        unitPrice: marketplaceOrderItems.unitPriceSnapshot,
        lineTotal: marketplaceOrderItems.lineTotal,
        fulfillmentStatus: marketplaceOrderItems.fulfillmentStatus,
        paymentStatus: marketplaceOrders.paymentStatus,
        shippingAddress: marketplaceOrders.shippingAddressSnapshot,
        createdAt: marketplaceOrders.createdAt,
      })
      .from(marketplaceOrderItems)
      .innerJoin(marketplaceOrders, eq(marketplaceOrderItems.orderId, marketplaceOrders.id))
      .where(eq(marketplaceOrderItems.organizationId, organizationId))
      .orderBy(desc(marketplaceOrders.createdAt))
      .limit(200);

    orders = dbRows.map((r) => {
      const addr = (r.shippingAddress ?? {}) as unknown as Record<string, unknown>;
      const customerName =
        typeof addr.fullName === "string" && addr.fullName.trim()
          ? addr.fullName.trim()
          : typeof addr.name === "string" && addr.name.trim()
            ? addr.name.trim()
            : "Marketplace Customer";
      const customerPhone =
        typeof addr.phone === "string" && addr.phone.trim() ? addr.phone.trim() : "";
      const cityParts = [addr.city, addr.state, addr.pincode]
        .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
        .map((v) => v.trim());
      const fullAddressParts = [addr.addressLine1, addr.addressLine2, ...cityParts]
        .filter((v): v is string => typeof v === "string" && v.trim().length > 0)
        .map((v) => v.trim());

      return {
        orderItemId: r.orderItemId,
        orderId: r.orderId,
        orderNumber: r.orderNumber,
        source: "Marketplace",
        productName: r.productName,
        productSlug: null,
        quantity: r.quantity,
        unitPrice: r.unitPrice,
        lineTotal: r.lineTotal,
        fulfillmentStatus: r.fulfillmentStatus,
        paymentStatus: r.paymentStatus,
        paymentMethod: r.paymentStatus === "cod_pending" ? "COD" : "Online",
        customerName,
        customerPhone,
        shippingCity: cityParts.join(", "),
        shippingAddressText: fullAddressParts.join(", ") || "Address recorded on order",
        createdAt: r.createdAt.toISOString(),
      };
    });

    if (orders.length > 0) {
      const orderIds = [...new Set(orders.map((o) => o.orderId))].slice(0, 50);
      const events = await db
        .select({
          orderId: marketplaceOrderEvents.orderId,
          status: marketplaceOrderEvents.status,
          title: marketplaceOrderEvents.title,
          description: marketplaceOrderEvents.description,
          createdAt: marketplaceOrderEvents.createdAt,
        })
        .from(marketplaceOrderEvents)
        .where(
          sql`${marketplaceOrderEvents.orderId} = ANY(ARRAY[${sql.join(
            orderIds.map((id) => sql`${id}::uuid`),
            sql`, `
          )}])`
        )
        .orderBy(desc(marketplaceOrderEvents.createdAt))
        .limit(200)
        .catch(() => []);

      for (const ev of events) {
        if (!eventsByOrder[ev.orderId]) eventsByOrder[ev.orderId] = [];
        eventsByOrder[ev.orderId].push({
          status: ev.status,
          title: ev.title,
          description: ev.description,
          createdAt: ev.createdAt.toISOString(),
        });
      }
    }
  } catch {
    orders = [];
  }

  try {
    const returnRows = await db
      .select({
        id: marketplaceReturnRequests.id,
        reason: marketplaceReturnRequests.reason,
        status: marketplaceReturnRequests.status,
        requestedAt: marketplaceReturnRequests.createdAt,
      })
      .from(marketplaceReturnRequests)
      .orderBy(desc(marketplaceReturnRequests.createdAt))
      .limit(50);
    returns = returnRows.map((r) => ({
      id: r.id,
      reason: r.reason,
      status: r.status,
      requestedAt: r.requestedAt.toISOString(),
    }));
  } catch {
    returns = [];
  }

  try {
    const invRows = await db
      .select({
        id: invoices.id,
        invoiceNumber: invoices.invoiceNumber,
        totalAmount: invoices.totalAmount,
        status: invoices.status,
        issuedAt: invoices.createdAt,
      })
      .from(invoices)
      .where(eq(invoices.organizationId, organizationId))
      .orderBy(desc(invoices.createdAt))
      .limit(50);
    invoicesList = invRows.map((inv) => ({
      id: inv.id,
      invoiceNumber: inv.invoiceNumber,
      totalAmount: inv.totalAmount,
      status: inv.status,
      issuedAt: inv.issuedAt.toISOString(),
    }));
  } catch {
    invoicesList = [];
  }

  return {
    orders,
    kpis: computeOrderKpis(orders, returns.length),
    returns,
    invoicesList,
    eventsByOrder,
  };
}
