import "server-only";
import crypto from "node:crypto";
import { and, count, desc, eq, gte, ilike, inArray, lte, or, sql } from "drizzle-orm";
import { getServerEnv } from "@/config/env";
import { resolveDashboardDateRange } from "@/modules/commerce/customer-dashboard-dates";
import { getDb } from "@/server/db/client";
import {
  marketplaceCustomerProfiles,
  marketplaceNotifications,
  marketplaceOrderEvents,
  marketplaceOrderItems,
  marketplaceOrders,
  marketplaceReturnRequests,
  marketplaceSavedAddresses,
  marketplaceSupportMessages,
  marketplaceSupportTickets,
  marketplaceWishlistItems,
  paymentTransactions,
  publicCategories,
  publicEnquiries,
  publicProducts,
  users,
} from "@/server/db/schema";
import { AuthorizationError, NotFoundError } from "@/server/errors";
import type {
  CreateReturnRequestInput,
  CreateSupportTicketInput,
  DashboardPeriod,
  SavedAddressInput,
  UpdateProfileInput,
} from "@/validations/customer";

export function isDbConfigured(): boolean {
  try {
    return Boolean(getServerEnv().DATABASE_URL);
  } catch {
    return false;
  }
}

function makeRef(prefix: string): string {
  const stamp = Date.now().toString(36).toUpperCase();
  const rand = crypto.randomBytes(2).toString("hex").toUpperCase();
  return `${prefix}-${stamp}-${rand}`;
}

export interface CustomerOrderCardData {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  razorpayPaymentId?: string | null;
  totalAmount: string;
  createdAt: Date;
  itemCount: number;
  primaryProductName: string | null;
  primaryProductImageUrl: string | null;
  factoryCount: number;
  source: "marketplace" | "payment_legacy";
}

export interface CustomerActiveDelivery {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  totalAmount: string;
  createdAt: Date;
  itemCount: number;
  primaryProductName: string | null;
  primaryProductImageUrl: string | null;
  factoryCount: number;
  latestEventTitle: string | null;
  latestEventAt: Date | null;
  events: Array<{
    status: string;
    title: string;
    description: string | null;
    createdAt: Date;
  }>;
}

export interface CustomerAttentionItem {
  id: string;
  type: "payment_pending" | "payment_failed" | "return_review";
  referenceNumber: string;
  title: string;
  description: string;
  amount: string | null;
  imageUrl: string | null;
  actionLabel: string;
  actionHref: string;
  createdAt: Date;
}

export interface CustomerBuyAgainProduct {
  id: string;
  slug: string;
  name: string;
  categoryName: string;
  imageUrl: string | null;
  currentPriceInr: string | null;
  lastOrderPriceInr: string;
  priceChanged: boolean;
  lastOrderedAt: Date;
}

export interface CustomerWishlistPreviewItem {
  wishlistId: string;
  id: string;
  slug: string;
  name: string;
  categoryName: string;
  publicPriceInr: string | null;
  imageUrl: string | null;
}

export interface CustomerDashboardSummary {
  configured: boolean;
  period: DashboardPeriod;
  periodLabel: string;
  totalOrders: number;
  activeOrders: number;
  unpaidOrders: number;
  confirmedAwaitingDelivery: number;
  deliveredOrders: number;
  wishlistCount: number;
  unreadNotifications: number;
  pendingPaymentsCount: number;
  pendingPaymentsAmountInr: number;
  completedSpendInr: number;
  activeReturnsCount: number;
  refundsProcessingCount: number;
  refundsReceivedInr: number;
  pendingQuotationsCount: number;
  ordersRequiringAttention: CustomerAttentionItem[];
  activeOrderList: CustomerActiveDelivery[];
  recentOrders: CustomerOrderCardData[];
  buyAgainProducts: CustomerBuyAgainProduct[];
  wishlistPreview: CustomerWishlistPreviewItem[];
  recommendedProducts: Array<{
    id: string;
    slug: string;
    name: string;
    shortDescription: string;
    publicPriceInr: string | null;
    categoryName: string;
    imageUrl: string | null;
  }>;
  recentEnquiries: Array<{
    id: string;
    referenceNumber: string;
    subject: string | null;
    status: string;
    createdAt: Date;
  }>;
  recentNotifications: Array<{
    id: string;
    title: string;
    message: string;
    type: string;
    linkHref: string | null;
    isRead: boolean;
    createdAt: Date;
  }>;
  recentPayments: Array<{
    id: string;
    paymentNumber: string;
    gateway: string;
    amount: string;
    status: string;
    createdAt: Date;
  }>;
  defaultAddress: {
    id: string;
    label: string;
    recipientName: string;
    phone: string;
    city: string;
    state: string;
    pincode: string;
    isDefault: boolean;
  } | null;
  publishedProductsCount: number;
}

const ACTIVE_ORDER_STATUSES = [
  "payment_pending",
  "placed",
  "confirmed",
  "processing",
  "packed",
  "dispatched",
  "out_for_delivery",
] as const;

const ACTIVE_DELIVERY_STATUSES = [
  "placed",
  "confirmed",
  "processing",
  "packed",
  "dispatched",
  "out_for_delivery",
] as const;

async function hydrateOrderSummaries(
  db: ReturnType<typeof getDb>,
  orders: Array<{
    id: string;
    orderNumber: string;
    status: string;
    paymentStatus: string;
    razorpayPaymentId?: string | null;
    totalAmount: string;
    createdAt: Date;
  }>
): Promise<CustomerOrderCardData[]> {
  if (orders.length === 0) return [];
  const orderIds = orders.map((o) => o.id);
  const itemRows = await db
    .select({
      orderId: marketplaceOrderItems.orderId,
      organizationId: marketplaceOrderItems.organizationId,
      productName: marketplaceOrderItems.productNameSnapshot,
      quantity: marketplaceOrderItems.quantity,
      images: publicProducts.images,
    })
    .from(marketplaceOrderItems)
    .leftJoin(publicProducts, eq(marketplaceOrderItems.publicProductId, publicProducts.id))
    .where(inArray(marketplaceOrderItems.orderId, orderIds));

  const byOrder = new Map<
    string,
    {
      itemCount: number;
      primaryName: string | null;
      primaryImage: string | null;
      orgIds: Set<string>;
    }
  >();

  for (const row of itemRows) {
    const existing = byOrder.get(row.orderId) ?? {
      itemCount: 0,
      primaryName: null,
      primaryImage: null,
      orgIds: new Set<string>(),
    };
    existing.itemCount += Number(row.quantity ?? 1);
    if (!existing.primaryName) {
      existing.primaryName = row.productName;
      existing.primaryImage = row.images?.[0]?.url ?? null;
    }
    if (row.organizationId) existing.orgIds.add(row.organizationId);
    byOrder.set(row.orderId, existing);
  }

  return orders.map((o) => {
    const meta = byOrder.get(o.id);
    return {
      ...o,
      itemCount: meta?.itemCount ?? 1,
      primaryProductName: meta?.primaryName ?? null,
      primaryProductImageUrl: meta?.primaryImage ?? null,
      factoryCount: meta ? Math.max(1, meta.orgIds.size) : 1,
      source: "marketplace" as const,
    };
  });
}

export async function getCustomerShellCounts(userId: string): Promise<{
  wishlistCount: number;
  unreadNotifications: number;
}> {
  if (!isDbConfigured()) return { wishlistCount: 0, unreadNotifications: 0 };
  const db = getDb();
  try {
    const [wishRows, notifRows] = await Promise.all([
      db
        .select({ total: count() })
        .from(marketplaceWishlistItems)
        .where(eq(marketplaceWishlistItems.userId, userId)),
      db
        .select({ total: count() })
        .from(marketplaceNotifications)
        .where(
          and(
            eq(marketplaceNotifications.userId, userId),
            eq(marketplaceNotifications.isRead, false)
          )
        ),
    ]);
    return {
      wishlistCount: Number(wishRows[0]?.total ?? 0),
      unreadNotifications: Number(notifRows[0]?.total ?? 0),
    };
  } catch {
    return { wishlistCount: 0, unreadNotifications: 0 };
  }
}

export async function verifyReorderProduct(
  productId: string,
  historicalUnitPriceInr?: number
): Promise<{
  available: boolean;
  reason?: string;
  product?: {
    id: string;
    slug: string;
    name: string;
    currentPriceInr: number;
    imageUrl: string | null;
    priceChanged: boolean;
    historicalUnitPriceInr: number | null;
  };
}> {
  if (!isDbConfigured()) {
    return { available: false, reason: "Service temporarily unavailable." };
  }
  const db = getDb();
  const [prod] = await db
    .select({
      id: publicProducts.id,
      slug: publicProducts.slug,
      name: publicProducts.name,
      publicPriceInr: publicProducts.publicPriceInr,
      status: publicProducts.status,
      images: publicProducts.images,
    })
    .from(publicProducts)
    .where(eq(publicProducts.id, productId))
    .limit(1);

  if (!prod || prod.status !== "published") {
    return { available: false, reason: "This product is no longer available for online ordering." };
  }
  const currentPrice = Number(prod.publicPriceInr ?? 0);
  if (!Number.isFinite(currentPrice) || currentPrice <= 0) {
    return {
      available: false,
      reason: "Price requires a custom quote. Please request a bulk quote.",
    };
  }
  const priceChanged =
    typeof historicalUnitPriceInr === "number" &&
    Number.isFinite(historicalUnitPriceInr) &&
    Math.abs(currentPrice - historicalUnitPriceInr) > 0.01;

  return {
    available: true,
    product: {
      id: prod.id,
      slug: prod.slug,
      name: prod.name,
      currentPriceInr: currentPrice,
      imageUrl: prod.images?.[0]?.url ?? null,
      priceChanged,
      historicalUnitPriceInr:
        typeof historicalUnitPriceInr === "number" ? historicalUnitPriceInr : null,
    },
  };
}

export async function getCustomerDashboardData(
  userId: string,
  email: string,
  options?: { period?: DashboardPeriod; from?: string; to?: string }
): Promise<CustomerDashboardSummary> {
  const dateRange = resolveDashboardDateRange(options?.period ?? "30d", options?.from, options?.to);

  if (!isDbConfigured()) {
    return {
      configured: false,
      period: dateRange.period,
      periodLabel: dateRange.label,
      totalOrders: 0,
      activeOrders: 0,
      unpaidOrders: 0,
      confirmedAwaitingDelivery: 0,
      deliveredOrders: 0,
      wishlistCount: 0,
      unreadNotifications: 0,
      pendingPaymentsCount: 0,
      pendingPaymentsAmountInr: 0,
      completedSpendInr: 0,
      activeReturnsCount: 0,
      refundsProcessingCount: 0,
      refundsReceivedInr: 0,
      pendingQuotationsCount: 0,
      ordersRequiringAttention: [],
      activeOrderList: [],
      recentOrders: [],
      buyAgainProducts: [],
      wishlistPreview: [],
      recommendedProducts: [],
      recentEnquiries: [],
      recentNotifications: [],
      recentPayments: [],
      defaultAddress: null,
      publishedProductsCount: 0,
    };
  }

  const db = getDb();

  const [publishedCountRows, recommendedRows, enquiryRows, legacyPayments] = await Promise.all([
    db
      .select({ total: count() })
      .from(publicProducts)
      .where(eq(publicProducts.status, "published")),
    db
      .select({
        id: publicProducts.id,
        slug: publicProducts.slug,
        name: publicProducts.name,
        shortDescription: publicProducts.shortDescription,
        publicPriceInr: publicProducts.publicPriceInr,
        images: publicProducts.images,
        categoryName: publicCategories.name,
      })
      .from(publicProducts)
      .innerJoin(publicCategories, eq(publicProducts.categoryId, publicCategories.id))
      .where(eq(publicProducts.status, "published"))
      .orderBy(desc(publicProducts.publishedAt), desc(publicProducts.createdAt))
      .limit(6),
    db
      .select({
        id: publicEnquiries.id,
        referenceNumber: publicEnquiries.referenceNumber,
        subject: publicEnquiries.subject,
        status: publicEnquiries.status,
        createdAt: publicEnquiries.createdAt,
      })
      .from(publicEnquiries)
      .where(ilike(publicEnquiries.email, email))
      .orderBy(desc(publicEnquiries.createdAt))
      .limit(5),
    db
      .select({
        id: paymentTransactions.id,
        paymentNumber: paymentTransactions.paymentNumber,
        gateway: paymentTransactions.gateway,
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
      .limit(10),
  ]);

  const orderConditions = [eq(marketplaceOrders.userId, userId)];
  if (dateRange.startDate) {
    orderConditions.push(gte(marketplaceOrders.createdAt, dateRange.startDate));
  }
  if (dateRange.endDate) {
    orderConditions.push(lte(marketplaceOrders.createdAt, dateRange.endDate));
  }
  const orderDateWhere = and(...orderConditions);

  let totalOrders = 0;
  let activeOrders = 0;
  let unpaidOrders = 0;
  let confirmedAwaitingDelivery = 0;
  let deliveredOrders = 0;
  let wishlistCount = 0;
  let unreadNotifications = 0;
  let pendingPaymentsCount = 0;
  let pendingPaymentsAmountInr = 0;
  let completedSpendInr = 0;
  let activeReturnsCount = 0;
  let refundsProcessingCount = 0;
  let refundsReceivedInr = 0;
  let activeOrderList: CustomerActiveDelivery[] = [];
  let recentOrders: CustomerOrderCardData[] = [];
  let ordersRequiringAttention: CustomerAttentionItem[] = [];
  const buyAgainProducts: CustomerBuyAgainProduct[] = [];
  let wishlistPreview: CustomerWishlistPreviewItem[] = [];
  let recentNotifications: CustomerDashboardSummary["recentNotifications"] = [];
  let defaultAddress: CustomerDashboardSummary["defaultAddress"] = null;

  try {
    const [
      aggRows,
      wishRows,
      notifCountRows,
      returnRows,
      mktRecent,
      mktActive,
      wishPreviewRows,
      notifPreviewRows,
      addressRows,
      buyAgainRows,
    ] = await Promise.all([
      db
        .select({
          totalOrders: count(),
          activeOrders: sql<number>`COUNT(*) FILTER (WHERE ${inArray(marketplaceOrders.status, [...ACTIVE_ORDER_STATUSES])})::int`,
          unpaidOrders: sql<number>`COUNT(*) FILTER (WHERE ${marketplaceOrders.status} = 'payment_pending' OR ${marketplaceOrders.paymentStatus} IN ('pending', 'failed'))::int`,
          confirmedAwaiting: sql<number>`COUNT(*) FILTER (WHERE ${inArray(marketplaceOrders.status, [...ACTIVE_DELIVERY_STATUSES])})::int`,
          deliveredOrders: sql<number>`COUNT(*) FILTER (WHERE ${marketplaceOrders.status} = 'delivered')::int`,
          pendingPaymentsCount: sql<number>`COUNT(*) FILTER (WHERE ${marketplaceOrders.paymentStatus} IN ('pending', 'failed'))::int`,
          pendingPaymentsAmount: sql<string>`COALESCE(SUM(${marketplaceOrders.totalAmount}) FILTER (WHERE ${marketplaceOrders.paymentStatus} IN ('pending', 'failed')), 0)`,
          completedSpend: sql<string>`COALESCE(SUM(${marketplaceOrders.totalAmount}) FILTER (WHERE ${marketplaceOrders.paymentStatus} = 'captured'), 0)`,
        })
        .from(marketplaceOrders)
        .where(orderDateWhere),
      db
        .select({ total: count() })
        .from(marketplaceWishlistItems)
        .where(eq(marketplaceWishlistItems.userId, userId)),
      db
        .select({ total: count() })
        .from(marketplaceNotifications)
        .where(
          and(
            eq(marketplaceNotifications.userId, userId),
            eq(marketplaceNotifications.isRead, false)
          )
        ),
      db
        .select({
          id: marketplaceReturnRequests.id,
          returnNumber: marketplaceReturnRequests.returnNumber,
          reason: marketplaceReturnRequests.reason,
          status: marketplaceReturnRequests.status,
          refundAmount: marketplaceReturnRequests.refundAmount,
          createdAt: marketplaceReturnRequests.createdAt,
        })
        .from(marketplaceReturnRequests)
        .where(eq(marketplaceReturnRequests.userId, userId))
        .orderBy(desc(marketplaceReturnRequests.createdAt))
        .limit(20),
      db
        .select({
          id: marketplaceOrders.id,
          orderNumber: marketplaceOrders.orderNumber,
          status: marketplaceOrders.status,
          paymentStatus: marketplaceOrders.paymentStatus,
          totalAmount: marketplaceOrders.totalAmount,
          createdAt: marketplaceOrders.createdAt,
        })
        .from(marketplaceOrders)
        .where(eq(marketplaceOrders.userId, userId))
        .orderBy(desc(marketplaceOrders.createdAt))
        .limit(5),
      db
        .select({
          id: marketplaceOrders.id,
          orderNumber: marketplaceOrders.orderNumber,
          status: marketplaceOrders.status,
          paymentStatus: marketplaceOrders.paymentStatus,
          totalAmount: marketplaceOrders.totalAmount,
          createdAt: marketplaceOrders.createdAt,
        })
        .from(marketplaceOrders)
        .where(
          and(
            eq(marketplaceOrders.userId, userId),
            inArray(marketplaceOrders.status, [...ACTIVE_DELIVERY_STATUSES])
          )
        )
        .orderBy(desc(marketplaceOrders.createdAt))
        .limit(4),
      db
        .select({
          wishlistId: marketplaceWishlistItems.id,
          productId: publicProducts.id,
          slug: publicProducts.slug,
          name: publicProducts.name,
          publicPriceInr: publicProducts.publicPriceInr,
          images: publicProducts.images,
          categoryName: publicCategories.name,
        })
        .from(marketplaceWishlistItems)
        .innerJoin(publicProducts, eq(marketplaceWishlistItems.publicProductId, publicProducts.id))
        .innerJoin(publicCategories, eq(publicProducts.categoryId, publicCategories.id))
        .where(eq(marketplaceWishlistItems.userId, userId))
        .orderBy(desc(marketplaceWishlistItems.createdAt))
        .limit(4),
      db
        .select({
          id: marketplaceNotifications.id,
          title: marketplaceNotifications.title,
          message: marketplaceNotifications.message,
          type: marketplaceNotifications.type,
          linkHref: marketplaceNotifications.linkHref,
          isRead: marketplaceNotifications.isRead,
          createdAt: marketplaceNotifications.createdAt,
        })
        .from(marketplaceNotifications)
        .where(eq(marketplaceNotifications.userId, userId))
        .orderBy(desc(marketplaceNotifications.createdAt))
        .limit(5),
      db
        .select({
          id: marketplaceSavedAddresses.id,
          label: marketplaceSavedAddresses.label,
          recipientName: marketplaceSavedAddresses.recipientName,
          phone: marketplaceSavedAddresses.phone,
          city: marketplaceSavedAddresses.city,
          state: marketplaceSavedAddresses.state,
          pincode: marketplaceSavedAddresses.pincode,
          isDefault: marketplaceSavedAddresses.isDefault,
        })
        .from(marketplaceSavedAddresses)
        .where(eq(marketplaceSavedAddresses.userId, userId))
        .orderBy(
          desc(marketplaceSavedAddresses.isDefault),
          desc(marketplaceSavedAddresses.updatedAt)
        )
        .limit(1),
      db
        .select({
          productId: publicProducts.id,
          slug: publicProducts.slug,
          name: publicProducts.name,
          currentPriceInr: publicProducts.publicPriceInr,
          images: publicProducts.images,
          categoryName: publicCategories.name,
          unitPriceSnapshot: marketplaceOrderItems.unitPriceSnapshot,
          orderedAt: marketplaceOrders.createdAt,
        })
        .from(marketplaceOrderItems)
        .innerJoin(marketplaceOrders, eq(marketplaceOrderItems.orderId, marketplaceOrders.id))
        .innerJoin(publicProducts, eq(marketplaceOrderItems.publicProductId, publicProducts.id))
        .innerJoin(publicCategories, eq(publicProducts.categoryId, publicCategories.id))
        .where(
          and(
            eq(marketplaceOrders.userId, userId),
            eq(publicProducts.status, "published"),
            sql`${marketplaceOrders.status} != 'cancelled'`
          )
        )
        .orderBy(desc(marketplaceOrders.createdAt))
        .limit(16),
    ]);

    const agg = aggRows[0];
    totalOrders = Number(agg?.totalOrders ?? 0);
    activeOrders = Number(agg?.activeOrders ?? 0);
    unpaidOrders = Number(agg?.unpaidOrders ?? 0);
    confirmedAwaitingDelivery = Number(agg?.confirmedAwaiting ?? 0);
    deliveredOrders = Number(agg?.deliveredOrders ?? 0);
    pendingPaymentsCount = Number(agg?.pendingPaymentsCount ?? 0);
    pendingPaymentsAmountInr = Number(agg?.pendingPaymentsAmount ?? 0);
    completedSpendInr = Number(agg?.completedSpend ?? 0);
    wishlistCount = Number(wishRows[0]?.total ?? 0);
    unreadNotifications = Number(notifCountRows[0]?.total ?? 0);

    activeReturnsCount = returnRows.filter(
      (r) => r.status === "requested" || r.status === "under_review" || r.status === "approved"
    ).length;
    refundsProcessingCount = returnRows.filter((r) => r.status === "approved").length;
    refundsReceivedInr = returnRows
      .filter((r) => r.status === "refunded")
      .reduce((acc, r) => acc + Number(r.refundAmount ?? 0), 0);

    const [hydratedRecent, hydratedActive, activeEvents] = await Promise.all([
      hydrateOrderSummaries(db, mktRecent),
      hydrateOrderSummaries(db, mktActive),
      mktActive.length > 0
        ? db
            .select({
              orderId: marketplaceOrderEvents.orderId,
              status: marketplaceOrderEvents.status,
              title: marketplaceOrderEvents.title,
              description: marketplaceOrderEvents.description,
              createdAt: marketplaceOrderEvents.createdAt,
            })
            .from(marketplaceOrderEvents)
            .where(
              inArray(
                marketplaceOrderEvents.orderId,
                mktActive.map((o) => o.id)
              )
            )
            .orderBy(desc(marketplaceOrderEvents.createdAt))
        : Promise.resolve([]),
    ]);

    recentOrders = hydratedRecent;

    const eventsByOrder = new Map<string, typeof activeEvents>();
    for (const ev of activeEvents) {
      const list = eventsByOrder.get(ev.orderId) ?? [];
      list.push(ev);
      eventsByOrder.set(ev.orderId, list);
    }

    activeOrderList = hydratedActive.map((o) => {
      const evs = eventsByOrder.get(o.id) ?? [];
      return {
        id: o.id,
        orderNumber: o.orderNumber,
        status: o.status,
        paymentStatus: o.paymentStatus,
        totalAmount: o.totalAmount,
        createdAt: o.createdAt,
        itemCount: o.itemCount,
        primaryProductName: o.primaryProductName,
        primaryProductImageUrl: o.primaryProductImageUrl,
        factoryCount: o.factoryCount,
        latestEventTitle: evs[0]?.title ?? null,
        latestEventAt: evs[0]?.createdAt ?? null,
        events: evs.slice(0, 6).map((e) => ({
          status: e.status,
          title: e.title,
          description: e.description,
          createdAt: e.createdAt,
        })),
      };
    });

    // Build attention items strictly from real actionable records
    for (const o of hydratedRecent) {
      if (o.paymentStatus === "failed") {
        ordersRequiringAttention.push({
          id: `pay-fail-${o.id}`,
          type: "payment_failed",
          referenceNumber: o.orderNumber,
          title: "Payment Failed",
          description: o.primaryProductName
            ? `Payment did not complete for ${o.primaryProductName}.`
            : "Payment did not complete for this order.",
          amount: o.totalAmount,
          imageUrl: o.primaryProductImageUrl,
          actionLabel: "Review Order",
          actionHref: `/customer/orders`,
          createdAt: o.createdAt,
        });
      } else if (o.status === "payment_pending" || o.paymentStatus === "pending") {
        ordersRequiringAttention.push({
          id: `pay-pend-${o.id}`,
          type: "payment_pending",
          referenceNumber: o.orderNumber,
          title: "Payment Pending",
          description: o.primaryProductName
            ? `Awaiting payment confirmation for ${o.primaryProductName}.`
            : "Awaiting payment confirmation.",
          amount: o.totalAmount,
          imageUrl: o.primaryProductImageUrl,
          actionLabel: "Complete Payment",
          actionHref: `/customer/orders`,
          createdAt: o.createdAt,
        });
      }
    }
    for (const r of returnRows) {
      if (r.status === "requested" || r.status === "under_review") {
        ordersRequiringAttention.push({
          id: `ret-${r.id}`,
          type: "return_review",
          referenceNumber: r.returnNumber,
          title: r.status === "under_review" ? "Return Under Review" : "Return Requested",
          description: `Reason: ${r.reason.replaceAll("_", " ")}`,
          amount: r.refundAmount,
          imageUrl: null,
          actionLabel: "View Return",
          actionHref: "/customer/returns",
          createdAt: r.createdAt,
        });
      }
    }

    wishlistPreview = wishPreviewRows.map((r) => ({
      wishlistId: r.wishlistId,
      id: r.productId,
      slug: r.slug,
      name: r.name,
      categoryName: r.categoryName,
      publicPriceInr: r.publicPriceInr,
      imageUrl: r.images?.[0]?.url ?? null,
    }));

    recentNotifications = notifPreviewRows;
    defaultAddress = addressRows[0] ?? null;

    // Deduplicate Buy Again products keeping most recent order price
    const seenProducts = new Set<string>();
    for (const row of buyAgainRows) {
      if (seenProducts.has(row.productId)) continue;
      seenProducts.add(row.productId);
      const currentNum = Number(row.currentPriceInr ?? 0);
      const oldNum = Number(row.unitPriceSnapshot ?? 0);
      const priceChanged =
        Number.isFinite(currentNum) &&
        currentNum > 0 &&
        Number.isFinite(oldNum) &&
        Math.abs(currentNum - oldNum) > 0.01;
      buyAgainProducts.push({
        id: row.productId,
        slug: row.slug,
        name: row.name,
        categoryName: row.categoryName,
        imageUrl: row.images?.[0]?.url ?? null,
        currentPriceInr: row.currentPriceInr,
        lastOrderPriceInr: row.unitPriceSnapshot,
        priceChanged,
        lastOrderedAt: row.orderedAt,
      });
      if (buyAgainProducts.length >= 4) break;
    }
  } catch {
    // Migration for marketplace_* tables may not be applied yet; fall back cleanly to real legacy payment records.
    const filteredLegacy = legacyPayments.filter((p) => {
      if (dateRange.startDate && p.createdAt < dateRange.startDate) return false;
      if (dateRange.endDate && p.createdAt > dateRange.endDate) return false;
      return true;
    });
    totalOrders = filteredLegacy.length;
    activeOrders = filteredLegacy.filter((p) => p.status === "pending").length;
    unpaidOrders = activeOrders;
    pendingPaymentsCount = activeOrders;
    pendingPaymentsAmountInr = filteredLegacy
      .filter((p) => p.status === "pending")
      .reduce((acc, p) => acc + Number(p.amount), 0);
    completedSpendInr = filteredLegacy
      .filter((p) => p.status === "captured")
      .reduce((acc, p) => acc + Number(p.amount), 0);
    recentOrders = filteredLegacy.slice(0, 5).map((p) => ({
      id: p.id,
      orderNumber: p.paymentNumber,
      status: p.status === "captured" ? "confirmed" : p.status,
      paymentStatus: p.status,
      totalAmount: p.amount,
      createdAt: p.createdAt,
      itemCount: 1,
      primaryProductName: null,
      primaryProductImageUrl: null,
      factoryCount: 1,
      source: "payment_legacy" as const,
    }));
    ordersRequiringAttention = filteredLegacy
      .filter((p) => p.status === "pending" || p.status === "failed")
      .slice(0, 3)
      .map((p) => ({
        id: `leg-${p.id}`,
        type: p.status === "failed" ? ("payment_failed" as const) : ("payment_pending" as const),
        referenceNumber: p.paymentNumber,
        title: p.status === "failed" ? "Payment Failed" : "Payment Pending",
        description: "Payment transaction requires attention.",
        amount: p.amount,
        imageUrl: null,
        actionLabel: "View Payment",
        actionHref: "/customer/payments",
        createdAt: p.createdAt,
      }));
  }

  const pendingQuotationsCount = enquiryRows.filter(
    (e) => e.status === "new" || e.status === "in_review"
  ).length;

  return {
    configured: true,
    period: dateRange.period,
    periodLabel: dateRange.label,
    totalOrders,
    activeOrders,
    unpaidOrders,
    confirmedAwaitingDelivery,
    deliveredOrders,
    wishlistCount,
    unreadNotifications,
    pendingPaymentsCount,
    pendingPaymentsAmountInr,
    completedSpendInr,
    activeReturnsCount,
    refundsProcessingCount,
    refundsReceivedInr,
    pendingQuotationsCount,
    ordersRequiringAttention: ordersRequiringAttention.slice(0, 5),
    activeOrderList,
    recentOrders,
    buyAgainProducts,
    wishlistPreview,
    recommendedProducts: recommendedRows.map((r) => ({
      id: r.id,
      slug: r.slug,
      name: r.name,
      shortDescription: r.shortDescription,
      publicPriceInr: r.publicPriceInr,
      categoryName: r.categoryName,
      imageUrl: r.images?.[0]?.url ?? null,
    })),
    recentEnquiries: enquiryRows,
    recentNotifications,
    recentPayments: legacyPayments.slice(0, 4).map((p) => ({
      id: p.id,
      paymentNumber: p.paymentNumber,
      gateway: p.gateway,
      amount: p.amount,
      status: p.status,
      createdAt: p.createdAt,
    })),
    defaultAddress,
    publishedProductsCount: Number(publishedCountRows[0]?.total ?? 0),
  };
}

export async function getPublishedCategories() {
  if (!isDbConfigured()) return [];
  const db = getDb();
  const rows = await db
    .select({
      id: publicCategories.id,
      slug: publicCategories.slug,
      name: publicCategories.name,
      description: publicCategories.description,
      displayOrder: publicCategories.displayOrder,
      createdAt: publicCategories.createdAt,
      productCount: sql<number>`count(${publicProducts.id})::int`,
    })
    .from(publicCategories)
    .leftJoin(
      publicProducts,
      and(
        eq(publicProducts.categoryId, publicCategories.id),
        eq(publicProducts.status, "published")
      )
    )
    .where(eq(publicCategories.status, "published"))
    .groupBy(publicCategories.id)
    .orderBy(publicCategories.displayOrder, publicCategories.name);
  return rows;
}

export async function getCustomerProfile(userId: string) {
  if (!isDbConfigured()) return null;
  const db = getDb();
  const [userRow] = await db
    .select({
      id: users.id,
      email: users.email,
      displayName: users.displayName,
      emailVerified: users.emailVerified,
      twoFactorEnabled: users.twoFactorEnabled,
      status: users.status,
      createdAt: users.createdAt,
    })
    .from(users)
    .where(eq(users.id, userId))
    .limit(1);

  if (!userRow) return null;

  let profile: {
    fullName: string | null;
    phone: string | null;
    businessName: string | null;
    gstin: string | null;
    customerType: string;
    emailNotifications: boolean;
  } | null = null;

  try {
    const [p] = await db
      .select({
        fullName: marketplaceCustomerProfiles.fullName,
        phone: marketplaceCustomerProfiles.phone,
        businessName: marketplaceCustomerProfiles.businessName,
        gstin: marketplaceCustomerProfiles.gstin,
        customerType: marketplaceCustomerProfiles.customerType,
        emailNotifications: marketplaceCustomerProfiles.emailNotifications,
      })
      .from(marketplaceCustomerProfiles)
      .where(eq(marketplaceCustomerProfiles.userId, userId))
      .limit(1);
    profile = p ?? null;
  } catch {
    profile = null;
  }

  return {
    ...userRow,
    profile,
  };
}

export async function upsertCustomerProfile(userId: string, input: UpdateProfileInput) {
  const db = getDb();
  await db
    .update(users)
    .set({
      displayName: input.fullName,
      updatedAt: new Date(),
    })
    .where(eq(users.id, userId));

  const [saved] = await db
    .insert(marketplaceCustomerProfiles)
    .values({
      userId,
      fullName: input.fullName,
      phone: input.phone || null,
      businessName: input.businessName || null,
      gstin: input.gstin || null,
      emailNotifications: input.emailNotifications ?? true,
      updatedAt: new Date(),
    })
    .onConflictDoUpdate({
      target: marketplaceCustomerProfiles.userId,
      set: {
        fullName: input.fullName,
        phone: input.phone || null,
        businessName: input.businessName || null,
        gstin: input.gstin || null,
        emailNotifications: input.emailNotifications ?? true,
        updatedAt: new Date(),
      },
    })
    .returning();

  return saved;
}

export async function getCustomerSavedAddresses(userId: string) {
  if (!isDbConfigured()) return [];
  const db = getDb();
  try {
    return await db
      .select()
      .from(marketplaceSavedAddresses)
      .where(eq(marketplaceSavedAddresses.userId, userId))
      .orderBy(
        desc(marketplaceSavedAddresses.isDefault),
        desc(marketplaceSavedAddresses.updatedAt)
      );
  } catch {
    return [];
  }
}

export async function createSavedAddress(userId: string, input: SavedAddressInput) {
  const db = getDb();
  return await db.transaction(async (tx) => {
    if (input.isDefault) {
      await tx
        .update(marketplaceSavedAddresses)
        .set({ isDefault: false, updatedAt: new Date() })
        .where(eq(marketplaceSavedAddresses.userId, userId));
    }

    const [created] = await tx
      .insert(marketplaceSavedAddresses)
      .values({
        userId,
        label: input.label,
        recipientName: input.recipientName,
        phone: input.phone,
        addressLine1: input.addressLine1,
        addressLine2: input.addressLine2 ?? null,
        landmark: input.landmark ?? null,
        city: input.city,
        district: input.district ?? null,
        state: input.state,
        pincode: input.pincode,
        isDefault: Boolean(input.isDefault),
      })
      .returning();
    return created;
  });
}

export async function deleteSavedAddress(userId: string, addressId: string) {
  const db = getDb();
  const [deleted] = await db
    .delete(marketplaceSavedAddresses)
    .where(
      and(eq(marketplaceSavedAddresses.id, addressId), eq(marketplaceSavedAddresses.userId, userId))
    )
    .returning({ id: marketplaceSavedAddresses.id });
  if (!deleted) {
    throw new NotFoundError("Saved address not found.");
  }
  return deleted;
}

export async function setDefaultAddress(userId: string, addressId: string) {
  const db = getDb();
  return await db.transaction(async (tx) => {
    const [target] = await tx
      .select({ id: marketplaceSavedAddresses.id })
      .from(marketplaceSavedAddresses)
      .where(
        and(
          eq(marketplaceSavedAddresses.id, addressId),
          eq(marketplaceSavedAddresses.userId, userId)
        )
      )
      .limit(1);
    if (!target) {
      throw new NotFoundError("Saved address not found.");
    }
    await tx
      .update(marketplaceSavedAddresses)
      .set({ isDefault: false, updatedAt: new Date() })
      .where(eq(marketplaceSavedAddresses.userId, userId));
    const [updated] = await tx
      .update(marketplaceSavedAddresses)
      .set({ isDefault: true, updatedAt: new Date() })
      .where(eq(marketplaceSavedAddresses.id, addressId))
      .returning();
    return updated;
  });
}

export async function getCustomerWishlist(userId: string) {
  if (!isDbConfigured()) return [];
  const db = getDb();
  try {
    const rows = await db
      .select({
        wishlistId: marketplaceWishlistItems.id,
        productId: publicProducts.id,
        slug: publicProducts.slug,
        name: publicProducts.name,
        shortDescription: publicProducts.shortDescription,
        publicPriceInr: publicProducts.publicPriceInr,
        images: publicProducts.images,
        status: publicProducts.status,
        categoryName: publicCategories.name,
        addedAt: marketplaceWishlistItems.createdAt,
      })
      .from(marketplaceWishlistItems)
      .innerJoin(publicProducts, eq(marketplaceWishlistItems.publicProductId, publicProducts.id))
      .innerJoin(publicCategories, eq(publicProducts.categoryId, publicCategories.id))
      .where(eq(marketplaceWishlistItems.userId, userId))
      .orderBy(desc(marketplaceWishlistItems.createdAt));

    return rows.map((r) => ({
      wishlistId: r.wishlistId,
      id: r.productId,
      slug: r.slug,
      name: r.name,
      shortDescription: r.shortDescription,
      publicPriceInr: r.publicPriceInr,
      status: r.status,
      categoryName: r.categoryName,
      imageUrl: r.images?.[0]?.url ?? null,
      addedAt: r.addedAt,
    }));
  } catch {
    return [];
  }
}

export async function toggleWishlistItem(
  userId: string,
  productId: string,
  action: "toggle" | "add" | "remove" = "toggle"
) {
  const db = getDb();

  const [existing] = await db
    .select({ id: marketplaceWishlistItems.id })
    .from(marketplaceWishlistItems)
    .where(
      and(
        eq(marketplaceWishlistItems.userId, userId),
        eq(marketplaceWishlistItems.publicProductId, productId)
      )
    )
    .limit(1);

  if (action === "remove") {
    if (existing) {
      await db.delete(marketplaceWishlistItems).where(eq(marketplaceWishlistItems.id, existing.id));
    }
    return { saved: false, productId };
  }

  if (action === "toggle" && existing) {
    await db.delete(marketplaceWishlistItems).where(eq(marketplaceWishlistItems.id, existing.id));
    return { saved: false, productId };
  }

  if (action === "add" && existing) {
    return { saved: true, productId };
  }

  const [prod] = await db
    .select({ id: publicProducts.id })
    .from(publicProducts)
    .where(and(eq(publicProducts.id, productId), eq(publicProducts.status, "published")))
    .limit(1);
  if (!prod) {
    throw new NotFoundError("Published product not found.");
  }

  await db
    .insert(marketplaceWishlistItems)
    .values({ userId, publicProductId: productId })
    .onConflictDoNothing();
  return { saved: true, productId };
}

export async function getCustomerNotifications(userId: string) {
  if (!isDbConfigured()) return [];
  const db = getDb();
  try {
    return await db
      .select()
      .from(marketplaceNotifications)
      .where(eq(marketplaceNotifications.userId, userId))
      .orderBy(desc(marketplaceNotifications.createdAt))
      .limit(50);
  } catch {
    return [];
  }
}

export async function markNotificationsRead(
  userId: string,
  options: { notificationId?: string; markAll?: boolean }
) {
  const db = getDb();
  const now = new Date();
  if (options.markAll) {
    await db
      .update(marketplaceNotifications)
      .set({ isRead: true, readAt: now })
      .where(
        and(eq(marketplaceNotifications.userId, userId), eq(marketplaceNotifications.isRead, false))
      );
    return { ok: true };
  }
  if (options.notificationId) {
    await db
      .update(marketplaceNotifications)
      .set({ isRead: true, readAt: now })
      .where(
        and(
          eq(marketplaceNotifications.id, options.notificationId),
          eq(marketplaceNotifications.userId, userId)
        )
      );
  }
  return { ok: true };
}

export async function getCustomerSupportTickets(userId: string) {
  if (!isDbConfigured()) return [];
  const db = getDb();
  try {
    const tickets = await db
      .select()
      .from(marketplaceSupportTickets)
      .where(eq(marketplaceSupportTickets.userId, userId))
      .orderBy(desc(marketplaceSupportTickets.createdAt))
      .limit(50);

    if (tickets.length === 0) return [];

    const ticketIds = tickets.map((t) => t.id);
    const msgs = await db
      .select()
      .from(marketplaceSupportMessages)
      .where(inArray(marketplaceSupportMessages.ticketId, ticketIds))
      .orderBy(marketplaceSupportMessages.createdAt);

    const msgMap = new Map<string, typeof msgs>();
    for (const m of msgs) {
      const list = msgMap.get(m.ticketId) ?? [];
      list.push(m);
      msgMap.set(m.ticketId, list);
    }

    return tickets.map((t) => ({
      ...t,
      messages: msgMap.get(t.id) ?? [],
    }));
  } catch {
    return [];
  }
}

export async function createSupportTicket(userId: string, input: CreateSupportTicketInput) {
  const db = getDb();
  if (input.orderId) {
    const [order] = await db
      .select({ id: marketplaceOrders.id, userId: marketplaceOrders.userId })
      .from(marketplaceOrders)
      .where(eq(marketplaceOrders.id, input.orderId))
      .limit(1);
    if (!order || order.userId !== userId) {
      throw new AuthorizationError("Selected order does not belong to your account.");
    }
  }

  return await db.transaction(async (tx) => {
    const ticketNumber = makeRef("TKT");
    const [ticket] = await tx
      .insert(marketplaceSupportTickets)
      .values({
        ticketNumber,
        userId,
        orderId: input.orderId ?? null,
        category: input.category,
        priority: input.priority,
        subject: input.subject,
        description: input.description,
        status: "open",
      })
      .returning();

    await tx.insert(marketplaceSupportMessages).values({
      ticketId: ticket.id,
      senderUserId: userId,
      senderRole: "customer",
      body: input.description,
    });

    await tx.insert(marketplaceNotifications).values({
      userId,
      title: `Support Ticket ${ticketNumber} Created`,
      message: `We received your request: "${input.subject}".`,
      type: "support",
      linkHref: "/customer/support",
    });

    return ticket;
  });
}

export async function addSupportTicketReply(userId: string, ticketId: string, body: string) {
  const db = getDb();
  const [ticket] = await db
    .select({ id: marketplaceSupportTickets.id, userId: marketplaceSupportTickets.userId })
    .from(marketplaceSupportTickets)
    .where(eq(marketplaceSupportTickets.id, ticketId))
    .limit(1);

  if (!ticket || ticket.userId !== userId) {
    throw new NotFoundError("Support ticket not found.");
  }

  const [msg] = await db
    .insert(marketplaceSupportMessages)
    .values({
      ticketId: ticket.id,
      senderUserId: userId,
      senderRole: "customer",
      body,
    })
    .returning();

  await db
    .update(marketplaceSupportTickets)
    .set({ updatedAt: new Date() })
    .where(eq(marketplaceSupportTickets.id, ticket.id));

  return msg;
}

export async function getCustomerReturns(userId: string) {
  if (!isDbConfigured()) return [];
  const db = getDb();
  try {
    return await db
      .select({
        id: marketplaceReturnRequests.id,
        returnNumber: marketplaceReturnRequests.returnNumber,
        orderId: marketplaceReturnRequests.orderId,
        orderNumber: marketplaceOrders.orderNumber,
        reason: marketplaceReturnRequests.reason,
        details: marketplaceReturnRequests.details,
        status: marketplaceReturnRequests.status,
        refundAmount: marketplaceReturnRequests.refundAmount,
        adminNotes: marketplaceReturnRequests.adminNotes,
        createdAt: marketplaceReturnRequests.createdAt,
      })
      .from(marketplaceReturnRequests)
      .innerJoin(marketplaceOrders, eq(marketplaceReturnRequests.orderId, marketplaceOrders.id))
      .where(eq(marketplaceReturnRequests.userId, userId))
      .orderBy(desc(marketplaceReturnRequests.createdAt))
      .limit(50);
  } catch {
    return [];
  }
}

export async function createReturnRequest(userId: string, input: CreateReturnRequestInput) {
  const db = getDb();
  const [order] = await db
    .select({
      id: marketplaceOrders.id,
      userId: marketplaceOrders.userId,
      orderNumber: marketplaceOrders.orderNumber,
      status: marketplaceOrders.status,
      totalAmount: marketplaceOrders.totalAmount,
    })
    .from(marketplaceOrders)
    .where(eq(marketplaceOrders.id, input.orderId))
    .limit(1);

  if (!order || order.userId !== userId) {
    throw new NotFoundError("Order not found.");
  }

  if (order.status !== "delivered") {
    throw new AuthorizationError("Returns can only be requested for delivered orders.");
  }

  return await db.transaction(async (tx) => {
    const returnNumber = makeRef("RET");
    const [created] = await tx
      .insert(marketplaceReturnRequests)
      .values({
        returnNumber,
        userId,
        orderId: order.id,
        reason: input.reason,
        details: input.details ?? null,
        status: "requested",
        refundAmount: order.totalAmount,
      })
      .returning();

    await tx
      .update(marketplaceOrders)
      .set({ status: "return_requested", updatedAt: new Date() })
      .where(eq(marketplaceOrders.id, order.id));

    await tx.insert(marketplaceOrderEvents).values({
      orderId: order.id,
      status: "return_requested",
      title: `Return Requested (${returnNumber})`,
      description: `Reason: ${input.reason.replaceAll("_", " ")}`,
      actorUserId: userId,
    });

    await tx.insert(marketplaceNotifications).values({
      userId,
      title: `Return Request ${returnNumber} Submitted`,
      message: `Your return request for order ${order.orderNumber} is pending review.`,
      type: "return",
      linkHref: "/customer/returns",
    });

    return created;
  });
}

export async function getCustomerOrdersList(
  userId: string,
  email: string
): Promise<CustomerOrderCardData[]> {
  if (!isDbConfigured()) return [];
  const db = getDb();

  try {
    const rows = await db
      .select({
        id: marketplaceOrders.id,
        orderNumber: marketplaceOrders.orderNumber,
        status: marketplaceOrders.status,
        paymentStatus: marketplaceOrders.paymentStatus,
        razorpayPaymentId: marketplaceOrders.razorpayPaymentId,
        totalAmount: marketplaceOrders.totalAmount,
        createdAt: marketplaceOrders.createdAt,
      })
      .from(marketplaceOrders)
      .where(eq(marketplaceOrders.userId, userId))
      .orderBy(desc(marketplaceOrders.createdAt))
      .limit(50);

    if (rows.length > 0) {
      return await hydrateOrderSummaries(db, rows);
    }
  } catch {
    // Fallback to legacy payment transactions below if migration not yet applied
  }

  const legacyRows = await db
    .select({
      id: paymentTransactions.id,
      paymentNumber: paymentTransactions.paymentNumber,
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
    .limit(50);

  return legacyRows.map((p) => ({
    id: p.id,
    orderNumber: p.paymentNumber,
    status: p.status === "captured" ? "confirmed" : p.status,
    paymentStatus: p.status,
    razorpayPaymentId: p.gatewayPaymentId,
    totalAmount: p.amount,
    createdAt: p.createdAt,
    itemCount: 1,
    primaryProductName: null,
    primaryProductImageUrl: null,
    factoryCount: 1,
    source: "payment_legacy" as const,
  }));
}

export async function getCustomerOrderEvents(userId: string, orderId?: string) {
  if (!isDbConfigured()) return [];
  const db = getDb();
  try {
    const orders = await db
      .select({
        id: marketplaceOrders.id,
        orderNumber: marketplaceOrders.orderNumber,
        status: marketplaceOrders.status,
        paymentStatus: marketplaceOrders.paymentStatus,
        totalAmount: marketplaceOrders.totalAmount,
        createdAt: marketplaceOrders.createdAt,
      })
      .from(marketplaceOrders)
      .where(
        orderId
          ? and(eq(marketplaceOrders.userId, userId), eq(marketplaceOrders.id, orderId))
          : eq(marketplaceOrders.userId, userId)
      )
      .orderBy(desc(marketplaceOrders.createdAt))
      .limit(20);

    if (orders.length === 0) return [];
    const ids = orders.map((o) => o.id);
    const events = await db
      .select()
      .from(marketplaceOrderEvents)
      .where(inArray(marketplaceOrderEvents.orderId, ids))
      .orderBy(desc(marketplaceOrderEvents.createdAt));

    const map = new Map<string, typeof events>();
    for (const ev of events) {
      const list = map.get(ev.orderId) ?? [];
      list.push(ev);
      map.set(ev.orderId, list);
    }

    return orders.map((o) => ({
      ...o,
      events: map.get(o.id) ?? [],
    }));
  } catch {
    return [];
  }
}

export async function getCustomerPaymentHistory(userId: string, email: string) {
  if (!isDbConfigured()) return [];
  const db = getDb();
  const rows = await db
    .select({
      id: paymentTransactions.id,
      paymentNumber: paymentTransactions.paymentNumber,
      gateway: paymentTransactions.gateway,
      gatewayOrderId: paymentTransactions.gatewayOrderId,
      gatewayPaymentId: paymentTransactions.gatewayPaymentId,
      amount: paymentTransactions.amount,
      status: paymentTransactions.status,
      settlementStatus: paymentTransactions.settlementStatus,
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
    .limit(50);
  return rows;
}
