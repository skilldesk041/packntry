import "server-only";
import { and, count, desc, eq, gte, ilike, inArray, lte, or, sql } from "drizzle-orm";
import { isDbConfigured } from "@/modules/commerce/customer-portal-service";
import { getDb } from "@/server/db/client";
import {
  marketplaceOrderEvents,
  marketplaceOrderItems,
  marketplaceOrders,
  organizations,
  paymentTransactions,
  publicProducts,
  shipmentEvents,
  shipments,
  shippingProviders,
  type MarketplaceOrderStatus,
} from "@/server/db/schema";
import type { TrackingQueryInput, TrackingTab } from "@/validations/tracking";

export interface TrackingTimelineEvent {
  id: string;
  source: "order" | "shipment";
  status: string;
  title: string;
  description: string | null;
  timestamp: Date;
}

export interface TrackingShipmentSummary {
  id: string;
  shipmentNumber: string;
  trackingNumber: string;
  externalTrackingNumber: string | null;
  courierName: string | null;
  status: string;
  estimatedDeliveryDate: string | null;
  pickedUpAt: Date | null;
  deliveredAt: Date | null;
  packageCount: number;
}

export interface TrackedOrderRecord {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  totalAmount: string;
  createdAt: Date;
  updatedAt: Date;
  itemCount: number;
  factoryCount: number;
  primaryProduct: {
    productId: string | null;
    slug: string | null;
    name: string;
    variantLabel: string;
    unitPriceSnapshot: string;
    quantity: number;
    imageUrl: string | null;
    sellerName: string | null;
  } | null;
  shipments: TrackingShipmentSummary[];
  events: TrackingTimelineEvent[];
  source: "marketplace" | "payment_legacy";
}

export interface TrackingTabCounts {
  all: number;
  pending: number;
  processing: number;
  shipped: number;
  delivered: number;
  cancelled: number;
  returns: number;
}

export interface CustomerTrackingResult {
  configured: boolean;
  items: TrackedOrderRecord[];
  totalCount: number;
  page: number;
  pageSize: number;
  hasNextPage: boolean;
  counts: TrackingTabCounts;
  lastSyncedAt: Date;
}

const TAB_STATUS_MAP: Record<Exclude<TrackingTab, "all">, readonly MarketplaceOrderStatus[]> = {
  pending: ["payment_pending", "placed", "confirmed"],
  processing: ["processing", "packed"],
  shipped: ["dispatched", "out_for_delivery"],
  delivered: ["delivered"],
  cancelled: ["cancelled"],
  returns: ["return_requested", "returned", "refunded"],
};

export async function getCustomerTrackingData(
  userId: string,
  email: string,
  query: TrackingQueryInput
): Promise<CustomerTrackingResult> {
  const now = new Date();
  const emptyCounts: TrackingTabCounts = {
    all: 0,
    pending: 0,
    processing: 0,
    shipped: 0,
    delivered: 0,
    cancelled: 0,
    returns: 0,
  };

  if (!isDbConfigured()) {
    return {
      configured: false,
      items: [],
      totalCount: 0,
      page: query.page,
      pageSize: query.pageSize,
      hasNextPage: false,
      counts: emptyCounts,
      lastSyncedAt: now,
    };
  }

  const db = getDb();

  try {
    // 1. Single aggregated query for tab counts (zero duplicate queries per tab)
    const [countRow] = await db
      .select({
        all: count(),
        pending: sql<number>`COUNT(*) FILTER (WHERE ${inArray(marketplaceOrders.status, [...TAB_STATUS_MAP.pending])})::int`,
        processing: sql<number>`COUNT(*) FILTER (WHERE ${inArray(marketplaceOrders.status, [...TAB_STATUS_MAP.processing])})::int`,
        shipped: sql<number>`COUNT(*) FILTER (WHERE ${inArray(marketplaceOrders.status, [...TAB_STATUS_MAP.shipped])})::int`,
        delivered: sql<number>`COUNT(*) FILTER (WHERE ${marketplaceOrders.status} = 'delivered')::int`,
        cancelled: sql<number>`COUNT(*) FILTER (WHERE ${marketplaceOrders.status} = 'cancelled')::int`,
        returns: sql<number>`COUNT(*) FILTER (WHERE ${inArray(marketplaceOrders.status, [...TAB_STATUS_MAP.returns])})::int`,
      })
      .from(marketplaceOrders)
      .where(eq(marketplaceOrders.userId, userId));

    const counts: TrackingTabCounts = {
      all: Number(countRow?.all ?? 0),
      pending: Number(countRow?.pending ?? 0),
      processing: Number(countRow?.processing ?? 0),
      shipped: Number(countRow?.shipped ?? 0),
      delivered: Number(countRow?.delivered ?? 0),
      cancelled: Number(countRow?.cancelled ?? 0),
      returns: Number(countRow?.returns ?? 0),
    };

    // 2. Build dynamic server-side filters
    const conditions = [eq(marketplaceOrders.userId, userId)];

    if (query.tab !== "all") {
      conditions.push(inArray(marketplaceOrders.status, [...TAB_STATUS_MAP[query.tab]]));
    }

    if (query.paymentStatus !== "all") {
      conditions.push(eq(marketplaceOrders.paymentStatus, query.paymentStatus));
    }

    if (query.from) {
      const fromDate = new Date(`${query.from}T00:00:00.000Z`);
      if (!Number.isNaN(fromDate.getTime())) {
        conditions.push(gte(marketplaceOrders.createdAt, fromDate));
      }
    }

    if (query.to) {
      const toDate = new Date(`${query.to}T23:59:59.999Z`);
      if (!Number.isNaN(toDate.getTime())) {
        conditions.push(lte(marketplaceOrders.createdAt, toDate));
      }
    }

    const searchTerm = query.q?.trim();
    if (searchTerm) {
      const pattern = `%${searchTerm}%`;
      const [matchingItemOrders, matchingShipmentOrders] = await Promise.all([
        db
          .select({ orderId: marketplaceOrderItems.orderId })
          .from(marketplaceOrderItems)
          .innerJoin(marketplaceOrders, eq(marketplaceOrderItems.orderId, marketplaceOrders.id))
          .where(
            and(
              eq(marketplaceOrders.userId, userId),
              or(
                ilike(marketplaceOrderItems.productNameSnapshot, pattern),
                ilike(marketplaceOrderItems.variantLabel, pattern)
              )
            )
          )
          .limit(100),
        db
          .select({ sourceOrderNumber: shipments.sourceOrderNumber })
          .from(shipments)
          .where(
            or(
              ilike(shipments.trackingNumber, pattern),
              ilike(shipments.externalTrackingNumber, pattern),
              ilike(shipments.shipmentNumber, pattern)
            )
          )
          .limit(50),
      ]);

      const searchOrs = [ilike(marketplaceOrders.orderNumber, pattern)];
      const itemOrderIds = matchingItemOrders.map((r) => r.orderId);
      if (itemOrderIds.length > 0) {
        searchOrs.push(inArray(marketplaceOrders.id, itemOrderIds));
      }
      const shipmentOrderNums = matchingShipmentOrders.map((r) => r.sourceOrderNumber);
      if (shipmentOrderNums.length > 0) {
        searchOrs.push(inArray(marketplaceOrders.orderNumber, shipmentOrderNums));
      }
      conditions.push(or(...searchOrs)!);
    }

    const whereClause = and(...conditions);

    const [totalRows, orderRows] = await Promise.all([
      db.select({ total: count() }).from(marketplaceOrders).where(whereClause),
      db
        .select({
          id: marketplaceOrders.id,
          orderNumber: marketplaceOrders.orderNumber,
          status: marketplaceOrders.status,
          paymentStatus: marketplaceOrders.paymentStatus,
          paymentMethod: marketplaceOrders.paymentMethod,
          totalAmount: marketplaceOrders.totalAmount,
          createdAt: marketplaceOrders.createdAt,
          updatedAt: marketplaceOrders.updatedAt,
        })
        .from(marketplaceOrders)
        .where(whereClause)
        .orderBy(desc(marketplaceOrders.createdAt))
        .limit(query.pageSize)
        .offset((query.page - 1) * query.pageSize),
    ]);

    const totalCount = Number(totalRows[0]?.total ?? 0);

    if (orderRows.length === 0) {
      return {
        configured: true,
        items: [],
        totalCount,
        page: query.page,
        pageSize: query.pageSize,
        hasNextPage: false,
        counts,
        lastSyncedAt: now,
      };
    }

    const orderIds = orderRows.map((o) => o.id);
    const orderNumbers = orderRows.map((o) => o.orderNumber);

    // 3. Batch-load order items, order events, and shipments (zero N+1 queries)
    const [itemRows, orderEventRows, shipmentRows] = await Promise.all([
      db
        .select({
          orderId: marketplaceOrderItems.orderId,
          publicProductId: marketplaceOrderItems.publicProductId,
          productSlug: marketplaceOrderItems.productSlugSnapshot,
          productName: marketplaceOrderItems.productNameSnapshot,
          variantLabel: marketplaceOrderItems.variantLabel,
          unitPriceSnapshot: marketplaceOrderItems.unitPriceSnapshot,
          quantity: marketplaceOrderItems.quantity,
          organizationId: marketplaceOrderItems.organizationId,
          sellerName: organizations.name,
          images: publicProducts.images,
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
        .orderBy(desc(marketplaceOrderEvents.createdAt)),
      db
        .select({
          id: shipments.id,
          sourceOrderNumber: shipments.sourceOrderNumber,
          shipmentNumber: shipments.shipmentNumber,
          trackingNumber: shipments.trackingNumber,
          externalTrackingNumber: shipments.externalTrackingNumber,
          courierName: shippingProviders.name,
          status: shipments.status,
          estimatedDeliveryDate: shipments.estimatedDeliveryDate,
          pickedUpAt: shipments.pickedUpAt,
          deliveredAt: shipments.deliveredAt,
          packageCount: shipments.packageCount,
        })
        .from(shipments)
        .leftJoin(shippingProviders, eq(shipments.providerId, shippingProviders.id))
        .where(inArray(shipments.sourceOrderNumber, orderNumbers)),
    ]);

    // 4. Batch-load shipment events only if shipments exist
    const shipmentIds = shipmentRows.map((s) => s.id);
    const shipEventRows =
      shipmentIds.length > 0
        ? await db
            .select({
              id: shipmentEvents.id,
              shipmentId: shipmentEvents.shipmentId,
              newStatus: shipmentEvents.newStatus,
              reason: shipmentEvents.reason,
              eventTimestamp: shipmentEvents.eventTimestamp,
            })
            .from(shipmentEvents)
            .where(inArray(shipmentEvents.shipmentId, shipmentIds))
            .orderBy(desc(shipmentEvents.eventTimestamp))
        : [];

    // Index hydrated data
    const itemsByOrder = new Map<
      string,
      {
        itemCount: number;
        orgIds: Set<string>;
        primary: TrackedOrderRecord["primaryProduct"];
      }
    >();
    for (const row of itemRows) {
      const bucket = itemsByOrder.get(row.orderId) ?? {
        itemCount: 0,
        orgIds: new Set<string>(),
        primary: null,
      };
      bucket.itemCount += Number(row.quantity ?? 1);
      if (row.organizationId) bucket.orgIds.add(row.organizationId);
      if (!bucket.primary) {
        bucket.primary = {
          productId: row.publicProductId,
          slug: row.productSlug,
          name: row.productName,
          variantLabel: row.variantLabel,
          unitPriceSnapshot: row.unitPriceSnapshot,
          quantity: row.quantity,
          imageUrl: row.images?.[0]?.url ?? null,
          sellerName: row.sellerName ?? null,
        };
      }
      itemsByOrder.set(row.orderId, bucket);
    }

    const shipmentsByOrderNum = new Map<string, TrackingShipmentSummary[]>();
    const orderNumByShipmentId = new Map<string, string>();
    for (const s of shipmentRows) {
      const list = shipmentsByOrderNum.get(s.sourceOrderNumber) ?? [];
      list.push({
        id: s.id,
        shipmentNumber: s.shipmentNumber,
        trackingNumber: s.trackingNumber,
        externalTrackingNumber: s.externalTrackingNumber,
        courierName: s.courierName ?? null,
        status: s.status,
        estimatedDeliveryDate: s.estimatedDeliveryDate,
        pickedUpAt: s.pickedUpAt,
        deliveredAt: s.deliveredAt,
        packageCount: s.packageCount,
      });
      shipmentsByOrderNum.set(s.sourceOrderNumber, list);
      orderNumByShipmentId.set(s.id, s.sourceOrderNumber);
    }

    const eventsByOrder = new Map<string, TrackingTimelineEvent[]>();
    for (const ev of orderEventRows) {
      const list = eventsByOrder.get(ev.orderId) ?? [];
      list.push({
        id: `ord-${ev.id}`,
        source: "order",
        status: ev.status,
        title: ev.title,
        description: ev.description,
        timestamp: ev.createdAt,
      });
      eventsByOrder.set(ev.orderId, list);
    }

    const orderIdByNumber = new Map(orderRows.map((o) => [o.orderNumber, o.id]));
    for (const sev of shipEventRows) {
      const orderNum = orderNumByShipmentId.get(sev.shipmentId);
      const orderId = orderNum ? orderIdByNumber.get(orderNum) : undefined;
      if (!orderId) continue;
      const list = eventsByOrder.get(orderId) ?? [];
      list.push({
        id: `shp-${sev.id}`,
        source: "shipment",
        status: sev.newStatus,
        title: `Shipment ${sev.newStatus.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase())}`,
        description: sev.reason,
        timestamp: sev.eventTimestamp,
      });
      eventsByOrder.set(orderId, list);
    }

    const items: TrackedOrderRecord[] = orderRows.map((o) => {
      const itemMeta = itemsByOrder.get(o.id);
      const orderEvents = (eventsByOrder.get(o.id) ?? []).sort(
        (a, b) => b.timestamp.getTime() - a.timestamp.getTime()
      );
      return {
        ...o,
        itemCount: itemMeta?.itemCount ?? 1,
        factoryCount: itemMeta ? Math.max(1, itemMeta.orgIds.size) : 1,
        primaryProduct: itemMeta?.primary ?? null,
        shipments: shipmentsByOrderNum.get(o.orderNumber) ?? [],
        events: orderEvents.slice(0, 12),
        source: "marketplace" as const,
      };
    });

    return {
      configured: true,
      items,
      totalCount,
      page: query.page,
      pageSize: query.pageSize,
      hasNextPage: query.page * query.pageSize < totalCount,
      counts,
      lastSyncedAt: now,
    };
  } catch {
    // Graceful fallback to real legacy paymentTransactions if migration not yet applied
    const legacy = await db
      .select({
        id: paymentTransactions.id,
        paymentNumber: paymentTransactions.paymentNumber,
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
      .limit(20);

    const mapped: TrackedOrderRecord[] = legacy.map((p) => ({
      id: p.id,
      orderNumber: p.paymentNumber,
      status: p.status === "captured" ? "confirmed" : "payment_pending",
      paymentStatus: p.status,
      paymentMethod: "razorpay",
      totalAmount: p.amount,
      createdAt: p.createdAt,
      updatedAt: p.createdAt,
      itemCount: 1,
      factoryCount: 1,
      primaryProduct: null,
      shipments: [],
      events: [
        {
          id: `leg-${p.id}`,
          source: "order",
          status: p.status,
          title: p.status === "captured" ? "Payment Confirmed" : "Payment Pending",
          description: null,
          timestamp: p.createdAt,
        },
      ],
      source: "payment_legacy",
    }));

    return {
      configured: true,
      items: mapped,
      totalCount: mapped.length,
      page: 1,
      pageSize: query.pageSize,
      hasNextPage: false,
      counts: {
        all: mapped.length,
        pending: mapped.filter((m) => m.status === "payment_pending").length,
        processing: 0,
        shipped: 0,
        delivered: 0,
        cancelled: 0,
        returns: 0,
      },
      lastSyncedAt: now,
    };
  }
}
