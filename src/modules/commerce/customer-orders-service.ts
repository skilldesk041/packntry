import "server-only";
import { and, desc, eq, ilike, inArray, or } from "drizzle-orm";
import { getServerEnv } from "@/config/env";
import { getDb } from "@/server/db/client";
import {
  marketplaceNotifications,
  marketplaceOrderEvents,
  marketplaceOrderItems,
  marketplaceOrders,
  marketplaceReturnRequests,
  organizations,
  paymentTransactions,
  publicProducts,
  type OrderAddressSnapshot,
} from "@/server/db/schema";
import { AuthorizationError, NotFoundError } from "@/server/errors";

export type CustomerOrderTabKey =
  "all" | "pending_payment" | "processing" | "shipped" | "delivered" | "cancelled" | "returns";

export type CustomerOrderDateRange = "all" | "30d" | "90d" | "180d" | "year";

export interface CustomerOrderItemView {
  id: string;
  productId: string | null;
  productName: string;
  productSlug: string;
  variantLabel: string;
  unitPrice: string;
  quantity: number;
  lineTotal: string;
  fulfillmentStatus: string;
  imageUrl: string | null;
  organizationId: string | null;
  sellerName: string;
}

export interface CustomerOrderEventView {
  id: string;
  status: string;
  title: string;
  description: string | null;
  createdAt: string;
}

export interface CustomerOrderReturnView {
  id: string;
  returnNumber: string;
  reason: string;
  details: string | null;
  status: string;
  refundAmount: string | null;
  adminNotes: string | null;
  createdAt: string;
}

export interface CustomerOrderListItem {
  id: string;
  orderNumber: string;
  source: "marketplace" | "payment_legacy";
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  razorpayOrderId: string | null;
  razorpayPaymentId: string | null;
  subtotalAmount: string;
  taxAmount: string;
  shippingAmount: string;
  totalAmount: string;
  createdAt: string;
  updatedAt: string;
  itemCount: number;
  factoryCount: number;
  items: CustomerOrderItemView[];
  events: CustomerOrderEventView[];
  hasReturnRequest: boolean;
  canCancel: boolean;
  canRetryPayment: boolean;
  canReturn: boolean;
}

export interface CustomerOrderTabCounts {
  all: number;
  pending_payment: number;
  processing: number;
  shipped: number;
  delivered: number;
  cancelled: number;
  returns: number;
}

export interface CustomerOrdersQueryResult {
  orders: CustomerOrderListItem[];
  counts: CustomerOrderTabCounts;
  totalMatched: number;
}

export interface CustomerOrderDetail extends CustomerOrderListItem {
  shippingAddress: OrderAddressSnapshot | null;
  notes: string | null;
  returns: CustomerOrderReturnView[];
  sellerGroups: Array<{
    organizationId: string | null;
    sellerName: string;
    items: CustomerOrderItemView[];
  }>;
}

function isDbConfigured(): boolean {
  try {
    return Boolean(getServerEnv().DATABASE_URL);
  } catch {
    return false;
  }
}

const CANCELLABLE_STATUSES = new Set(["payment_pending", "placed", "confirmed", "processing"]);

export function getOrderTabForStatus(status: string, paymentStatus: string): CustomerOrderTabKey {
  const s = status.toLowerCase();
  const p = paymentStatus.toLowerCase();
  if (
    s === "return_requested" ||
    s === "returned" ||
    s === "refund_processing" ||
    s === "refunded"
  ) {
    return "returns";
  }
  if (s === "cancelled") return "cancelled";
  if (s === "delivered") return "delivered";
  if (s === "dispatched" || s === "shipped" || s === "out_for_delivery") return "shipped";
  if (s === "payment_pending" || p === "pending" || p === "failed") return "pending_payment";
  return "processing";
}

function resolveStartDate(range: CustomerOrderDateRange): Date | null {
  const now = new Date();
  switch (range) {
    case "30d":
      return new Date(now.getTime() - 30 * 24 * 60 * 60 * 1000);
    case "90d":
      return new Date(now.getTime() - 90 * 24 * 60 * 60 * 1000);
    case "180d":
      return new Date(now.getTime() - 180 * 24 * 60 * 60 * 1000);
    case "year":
      return new Date(now.getFullYear(), 0, 1);
    default:
      return null;
  }
}

function isUuid(val: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(val);
}

function emptyCounts(): CustomerOrderTabCounts {
  return {
    all: 0,
    pending_payment: 0,
    processing: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
    returns: 0,
  };
}

export async function getCustomerOrdersEnriched(
  userId: string,
  email: string,
  options?: {
    tab?: CustomerOrderTabKey;
    q?: string;
    range?: CustomerOrderDateRange;
    limit?: number;
  }
): Promise<CustomerOrdersQueryResult> {
  if (!isDbConfigured()) {
    return { orders: [], counts: emptyCounts(), totalMatched: 0 };
  }

  const db = getDb();
  const limit = Math.min(Math.max(options?.limit ?? 100, 1), 200);
  const tab = options?.tab ?? "all";
  const query = options?.q?.trim().toLowerCase() ?? "";
  const startDate = resolveStartDate(options?.range ?? "all");

  let allOrders: CustomerOrderListItem[] = [];

  try {
    const orderRows = await db
      .select({
        id: marketplaceOrders.id,
        orderNumber: marketplaceOrders.orderNumber,
        status: marketplaceOrders.status,
        paymentStatus: marketplaceOrders.paymentStatus,
        paymentMethod: marketplaceOrders.paymentMethod,
        razorpayOrderId: marketplaceOrders.razorpayOrderId,
        razorpayPaymentId: marketplaceOrders.razorpayPaymentId,
        subtotalAmount: marketplaceOrders.subtotalAmount,
        taxAmount: marketplaceOrders.taxAmount,
        shippingAmount: marketplaceOrders.shippingAmount,
        totalAmount: marketplaceOrders.totalAmount,
        createdAt: marketplaceOrders.createdAt,
        updatedAt: marketplaceOrders.updatedAt,
      })
      .from(marketplaceOrders)
      .where(eq(marketplaceOrders.userId, userId))
      .orderBy(desc(marketplaceOrders.createdAt))
      .limit(limit);

    if (orderRows.length > 0) {
      const orderIds = orderRows.map((o) => o.id);

      const [itemRows, eventRows, returnRows] = await Promise.all([
        db
          .select({
            id: marketplaceOrderItems.id,
            orderId: marketplaceOrderItems.orderId,
            organizationId: marketplaceOrderItems.organizationId,
            publicProductId: marketplaceOrderItems.publicProductId,
            productName: marketplaceOrderItems.productNameSnapshot,
            productSlug: marketplaceOrderItems.productSlugSnapshot,
            variantLabel: marketplaceOrderItems.variantLabel,
            unitPrice: marketplaceOrderItems.unitPriceSnapshot,
            quantity: marketplaceOrderItems.quantity,
            lineTotal: marketplaceOrderItems.lineTotal,
            fulfillmentStatus: marketplaceOrderItems.fulfillmentStatus,
            images: publicProducts.images,
            sellerName: organizations.name,
          })
          .from(marketplaceOrderItems)
          .leftJoin(publicProducts, eq(marketplaceOrderItems.publicProductId, publicProducts.id))
          .leftJoin(organizations, eq(marketplaceOrderItems.organizationId, organizations.id))
          .where(inArray(marketplaceOrderItems.orderId, orderIds)),
        db
          .select({
            id: marketplaceOrderEvents.id,
            orderId: marketplaceOrderEvents.orderId,
            status: marketplaceOrderEvents.status,
            title: marketplaceOrderEvents.title,
            description: marketplaceOrderEvents.description,
            createdAt: marketplaceOrderEvents.createdAt,
          })
          .from(marketplaceOrderEvents)
          .where(inArray(marketplaceOrderEvents.orderId, orderIds))
          .orderBy(marketplaceOrderEvents.createdAt),
        db
          .select({
            orderId: marketplaceReturnRequests.orderId,
          })
          .from(marketplaceReturnRequests)
          .where(
            and(
              eq(marketplaceReturnRequests.userId, userId),
              inArray(marketplaceReturnRequests.orderId, orderIds)
            )
          ),
      ]);

      const itemsByOrder = new Map<string, CustomerOrderItemView[]>();
      const orgsByOrder = new Map<string, Set<string>>();
      for (const row of itemRows) {
        const list = itemsByOrder.get(row.orderId) ?? [];
        list.push({
          id: row.id,
          productId: row.publicProductId,
          productName: row.productName,
          productSlug: row.productSlug,
          variantLabel: row.variantLabel,
          unitPrice: row.unitPrice,
          quantity: Number(row.quantity),
          lineTotal: row.lineTotal,
          fulfillmentStatus: row.fulfillmentStatus,
          imageUrl: row.images?.[0]?.url ?? null,
          organizationId: row.organizationId,
          sellerName: row.sellerName ?? "PacknTry Seller",
        });
        itemsByOrder.set(row.orderId, list);
        if (row.organizationId) {
          const set = orgsByOrder.get(row.orderId) ?? new Set<string>();
          set.add(row.organizationId);
          orgsByOrder.set(row.orderId, set);
        }
      }

      const eventsByOrder = new Map<string, CustomerOrderEventView[]>();
      for (const ev of eventRows) {
        const list = eventsByOrder.get(ev.orderId) ?? [];
        list.push({
          id: ev.id,
          status: ev.status,
          title: ev.title,
          description: ev.description,
          createdAt: ev.createdAt.toISOString(),
        });
        eventsByOrder.set(ev.orderId, list);
      }

      const ordersWithReturns = new Set(returnRows.map((r) => r.orderId));

      allOrders = orderRows.map((o) => {
        const items = itemsByOrder.get(o.id) ?? [];
        const events = eventsByOrder.get(o.id) ?? [];
        const orgs = orgsByOrder.get(o.id);
        const itemCount = items.reduce((sum, i) => sum + i.quantity, 0);
        const isUnpaidOnline =
          o.paymentMethod === "razorpay" &&
          (o.paymentStatus === "pending" || o.paymentStatus === "failed") &&
          o.status !== "cancelled";
        return {
          id: o.id,
          orderNumber: o.orderNumber,
          source: "marketplace" as const,
          status: o.status,
          paymentStatus: o.paymentStatus,
          paymentMethod: o.paymentMethod,
          razorpayOrderId: o.razorpayOrderId,
          razorpayPaymentId: o.razorpayPaymentId,
          subtotalAmount: o.subtotalAmount,
          taxAmount: o.taxAmount,
          shippingAmount: o.shippingAmount,
          totalAmount: o.totalAmount,
          createdAt: o.createdAt.toISOString(),
          updatedAt: o.updatedAt.toISOString(),
          itemCount: itemCount > 0 ? itemCount : 1,
          factoryCount: orgs ? Math.max(1, orgs.size) : 1,
          items,
          events,
          hasReturnRequest: ordersWithReturns.has(o.id),
          canCancel: CANCELLABLE_STATUSES.has(o.status),
          canRetryPayment: isUnpaidOnline,
          canReturn: o.status === "delivered" && !ordersWithReturns.has(o.id),
        };
      });
    }
  } catch {
    // Migration for marketplace_* tables may not be applied yet; fall back cleanly to legacy payment records below.
  }

  if (allOrders.length === 0) {
    const legacyRows = await db
      .select({
        id: paymentTransactions.id,
        paymentNumber: paymentTransactions.paymentNumber,
        gateway: paymentTransactions.gateway,
        gatewayOrderId: paymentTransactions.gatewayOrderId,
        gatewayPaymentId: paymentTransactions.gatewayPaymentId,
        amount: paymentTransactions.amount,
        status: paymentTransactions.status,
        createdAt: paymentTransactions.createdAt,
      })
      .from(paymentTransactions)
      .where(
        or(
          ilike(paymentTransactions.sourceOrderNumber, `%|${email}`),
          ilike(paymentTransactions.sourceOrderNumber, `%${userId}%`)
        )
      )
      .orderBy(desc(paymentTransactions.createdAt))
      .limit(limit);

    allOrders = legacyRows.map((p) => {
      const normalizedStatus =
        p.status === "captured"
          ? "confirmed"
          : p.status === "pending"
            ? "payment_pending"
            : p.status;
      return {
        id: p.id,
        orderNumber: p.paymentNumber,
        source: "payment_legacy" as const,
        status: normalizedStatus,
        paymentStatus: p.status,
        paymentMethod: p.gateway,
        razorpayOrderId: p.gatewayOrderId,
        razorpayPaymentId: p.gatewayPaymentId,
        subtotalAmount: p.amount,
        taxAmount: "0.00",
        shippingAmount: "0.00",
        totalAmount: p.amount,
        createdAt: p.createdAt.toISOString(),
        updatedAt: p.createdAt.toISOString(),
        itemCount: 1,
        factoryCount: 1,
        items: [],
        events: [
          {
            id: `ev-${p.id}`,
            status: normalizedStatus,
            title:
              p.status === "captured"
                ? "Payment Verified"
                : p.status === "failed"
                  ? "Payment Failed"
                  : "Payment Pending",
            description: p.gatewayPaymentId ? `Payment Ref: ${p.gatewayPaymentId}` : null,
            createdAt: p.createdAt.toISOString(),
          },
        ],
        hasReturnRequest: false,
        canCancel: false,
        canRetryPayment:
          p.gateway === "razorpay" && (p.status === "pending" || p.status === "failed"),
        canReturn: false,
      };
    });
  }

  // Filter by date range and search query before counting tabs
  const baseFiltered = allOrders.filter((ord) => {
    if (startDate && new Date(ord.createdAt) < startDate) return false;
    if (query) {
      const matchesOrderNum = ord.orderNumber.toLowerCase().includes(query);
      const matchesPayId = (ord.razorpayPaymentId ?? "").toLowerCase().includes(query);
      const matchesItem = ord.items.some(
        (i) =>
          i.productName.toLowerCase().includes(query) ||
          i.sellerName.toLowerCase().includes(query) ||
          i.variantLabel.toLowerCase().includes(query)
      );
      if (!matchesOrderNum && !matchesPayId && !matchesItem) return false;
    }
    return true;
  });

  const counts = emptyCounts();
  counts.all = baseFiltered.length;
  for (const ord of baseFiltered) {
    const bucket = getOrderTabForStatus(ord.status, ord.paymentStatus);
    counts[bucket] += 1;
  }

  const orders =
    tab === "all"
      ? baseFiltered
      : baseFiltered.filter((ord) => getOrderTabForStatus(ord.status, ord.paymentStatus) === tab);

  return {
    orders,
    counts,
    totalMatched: orders.length,
  };
}

export async function getCustomerOrderDetail(
  userId: string,
  email: string,
  orderIdOrNumber: string
): Promise<CustomerOrderDetail | null> {
  if (!isDbConfigured()) return null;
  const db = getDb();

  try {
    const whereClause = isUuid(orderIdOrNumber)
      ? and(eq(marketplaceOrders.userId, userId), eq(marketplaceOrders.id, orderIdOrNumber))
      : and(
          eq(marketplaceOrders.userId, userId),
          eq(marketplaceOrders.orderNumber, orderIdOrNumber)
        );

    const [order] = await db.select().from(marketplaceOrders).where(whereClause).limit(1);

    if (order) {
      const [itemRows, eventRows, returnRows] = await Promise.all([
        db
          .select({
            id: marketplaceOrderItems.id,
            organizationId: marketplaceOrderItems.organizationId,
            publicProductId: marketplaceOrderItems.publicProductId,
            productName: marketplaceOrderItems.productNameSnapshot,
            productSlug: marketplaceOrderItems.productSlugSnapshot,
            variantLabel: marketplaceOrderItems.variantLabel,
            unitPrice: marketplaceOrderItems.unitPriceSnapshot,
            quantity: marketplaceOrderItems.quantity,
            lineTotal: marketplaceOrderItems.lineTotal,
            fulfillmentStatus: marketplaceOrderItems.fulfillmentStatus,
            images: publicProducts.images,
            sellerName: organizations.name,
          })
          .from(marketplaceOrderItems)
          .leftJoin(publicProducts, eq(marketplaceOrderItems.publicProductId, publicProducts.id))
          .leftJoin(organizations, eq(marketplaceOrderItems.organizationId, organizations.id))
          .where(eq(marketplaceOrderItems.orderId, order.id)),
        db
          .select({
            id: marketplaceOrderEvents.id,
            status: marketplaceOrderEvents.status,
            title: marketplaceOrderEvents.title,
            description: marketplaceOrderEvents.description,
            createdAt: marketplaceOrderEvents.createdAt,
          })
          .from(marketplaceOrderEvents)
          .where(eq(marketplaceOrderEvents.orderId, order.id))
          .orderBy(marketplaceOrderEvents.createdAt),
        db
          .select({
            id: marketplaceReturnRequests.id,
            returnNumber: marketplaceReturnRequests.returnNumber,
            reason: marketplaceReturnRequests.reason,
            details: marketplaceReturnRequests.details,
            status: marketplaceReturnRequests.status,
            refundAmount: marketplaceReturnRequests.refundAmount,
            adminNotes: marketplaceReturnRequests.adminNotes,
            createdAt: marketplaceReturnRequests.createdAt,
          })
          .from(marketplaceReturnRequests)
          .where(
            and(
              eq(marketplaceReturnRequests.userId, userId),
              eq(marketplaceReturnRequests.orderId, order.id)
            )
          )
          .orderBy(desc(marketplaceReturnRequests.createdAt)),
      ]);

      const items: CustomerOrderItemView[] = itemRows.map((row) => ({
        id: row.id,
        productId: row.publicProductId,
        productName: row.productName,
        productSlug: row.productSlug,
        variantLabel: row.variantLabel,
        unitPrice: row.unitPrice,
        quantity: Number(row.quantity),
        lineTotal: row.lineTotal,
        fulfillmentStatus: row.fulfillmentStatus,
        imageUrl: row.images?.[0]?.url ?? null,
        organizationId: row.organizationId,
        sellerName: row.sellerName ?? "PacknTry Seller",
      }));

      const sellerGroupMap = new Map<
        string,
        { organizationId: string | null; sellerName: string; items: CustomerOrderItemView[] }
      >();
      for (const item of items) {
        const key = item.organizationId ?? "packntry";
        const group = sellerGroupMap.get(key) ?? {
          organizationId: item.organizationId,
          sellerName: item.sellerName,
          items: [],
        };
        group.items.push(item);
        sellerGroupMap.set(key, group);
      }

      const isUnpaidOnline =
        order.paymentMethod === "razorpay" &&
        (order.paymentStatus === "pending" || order.paymentStatus === "failed") &&
        order.status !== "cancelled";

      return {
        id: order.id,
        orderNumber: order.orderNumber,
        source: "marketplace",
        status: order.status,
        paymentStatus: order.paymentStatus,
        paymentMethod: order.paymentMethod,
        razorpayOrderId: order.razorpayOrderId,
        razorpayPaymentId: order.razorpayPaymentId,
        subtotalAmount: order.subtotalAmount,
        taxAmount: order.taxAmount,
        shippingAmount: order.shippingAmount,
        totalAmount: order.totalAmount,
        createdAt: order.createdAt.toISOString(),
        updatedAt: order.updatedAt.toISOString(),
        itemCount: items.reduce((sum, i) => sum + i.quantity, 0),
        factoryCount: Math.max(1, sellerGroupMap.size),
        items,
        events: eventRows.map((ev) => ({
          id: ev.id,
          status: ev.status,
          title: ev.title,
          description: ev.description,
          createdAt: ev.createdAt.toISOString(),
        })),
        returns: returnRows.map((r) => ({
          id: r.id,
          returnNumber: r.returnNumber,
          reason: r.reason,
          details: r.details,
          status: r.status,
          refundAmount: r.refundAmount,
          adminNotes: r.adminNotes,
          createdAt: r.createdAt.toISOString(),
        })),
        hasReturnRequest: returnRows.length > 0,
        canCancel: CANCELLABLE_STATUSES.has(order.status),
        canRetryPayment: isUnpaidOnline,
        canReturn: order.status === "delivered" && returnRows.length === 0,
        shippingAddress: order.shippingAddressSnapshot ?? null,
        notes: order.notes ?? null,
        sellerGroups: Array.from(sellerGroupMap.values()),
      };
    }
  } catch {
    // Continue to legacy payment check if marketplace tables are unavailable
  }

  const legacyWhere = isUuid(orderIdOrNumber)
    ? eq(paymentTransactions.id, orderIdOrNumber)
    : eq(paymentTransactions.paymentNumber, orderIdOrNumber);

  const [txn] = await db.select().from(paymentTransactions).where(legacyWhere).limit(1);

  if (!txn) return null;

  const ownerMarker = `|${email.toLowerCase()}`;
  const isOwner =
    txn.sourceOrderNumber.toLowerCase().endsWith(ownerMarker) ||
    txn.sourceOrderNumber.includes(userId);
  if (!isOwner) return null;

  const normalizedStatus =
    txn.status === "captured"
      ? "confirmed"
      : txn.status === "pending"
        ? "payment_pending"
        : txn.status;

  return {
    id: txn.id,
    orderNumber: txn.paymentNumber,
    source: "payment_legacy",
    status: normalizedStatus,
    paymentStatus: txn.status,
    paymentMethod: txn.gateway,
    razorpayOrderId: txn.gatewayOrderId,
    razorpayPaymentId: txn.gatewayPaymentId,
    subtotalAmount: txn.amount,
    taxAmount: "0.00",
    shippingAmount: "0.00",
    totalAmount: txn.amount,
    createdAt: txn.createdAt.toISOString(),
    updatedAt: txn.createdAt.toISOString(),
    itemCount: 1,
    factoryCount: 1,
    items: [],
    events: [
      {
        id: `ev-${txn.id}`,
        status: normalizedStatus,
        title:
          txn.status === "captured"
            ? "Payment Verified"
            : txn.status === "failed"
              ? "Payment Failed"
              : "Payment Pending",
        description: txn.gatewayPaymentId ? `Payment ID: ${txn.gatewayPaymentId}` : null,
        createdAt: txn.createdAt.toISOString(),
      },
    ],
    returns: [],
    hasReturnRequest: false,
    canCancel: false,
    canRetryPayment:
      txn.gateway === "razorpay" && (txn.status === "pending" || txn.status === "failed"),
    canReturn: false,
    shippingAddress: null,
    notes: null,
    sellerGroups: [],
  };
}

export async function cancelCustomerOrder(userId: string, orderId: string, reason: string) {
  const db = getDb();
  const [order] = await db
    .select({
      id: marketplaceOrders.id,
      userId: marketplaceOrders.userId,
      orderNumber: marketplaceOrders.orderNumber,
      status: marketplaceOrders.status,
      paymentStatus: marketplaceOrders.paymentStatus,
    })
    .from(marketplaceOrders)
    .where(eq(marketplaceOrders.id, orderId))
    .limit(1);

  if (!order || order.userId !== userId) {
    throw new NotFoundError("Order not found.");
  }

  if (!CANCELLABLE_STATUSES.has(order.status)) {
    throw new AuthorizationError(
      "This order can no longer be cancelled because it has already been packed, shipped, or delivered."
    );
  }

  return await db.transaction(async (tx) => {
    const [updated] = await tx
      .update(marketplaceOrders)
      .set({ status: "cancelled", updatedAt: new Date() })
      .where(and(eq(marketplaceOrders.id, order.id), eq(marketplaceOrders.userId, userId)))
      .returning();

    await tx
      .update(marketplaceOrderItems)
      .set({ fulfillmentStatus: "cancelled" })
      .where(eq(marketplaceOrderItems.orderId, order.id));

    await tx.insert(marketplaceOrderEvents).values({
      orderId: order.id,
      status: "cancelled",
      title: "Order Cancelled by Customer",
      description: reason,
      actorUserId: userId,
    });

    await tx.insert(marketplaceNotifications).values({
      userId,
      title: `Order ${order.orderNumber} Cancelled`,
      message:
        order.paymentStatus === "captured"
          ? "Your order has been cancelled. Any eligible refund will be processed by the PacknTry team."
          : "Your unpaid order has been cancelled.",
      type: "order",
      linkHref: `/customer/orders/${order.id}`,
    });

    return updated;
  });
}

export async function getCustomerInvoicesList(userId: string, email: string) {
  const result = await getCustomerOrdersEnriched(userId, email, { limit: 100 });
  return result.orders.filter(
    (ord) => ord.paymentStatus === "captured" || ord.paymentStatus === "paid"
  );
}
