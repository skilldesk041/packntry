import "server-only";
import crypto from "node:crypto";
import { and, count, desc, eq, ilike, inArray, or, sql } from "drizzle-orm";
import { getServerEnv } from "@/config/env";
import { getDb } from "@/server/db/client";
import {
  marketplaceCustomerProfiles,
  marketplaceNotifications,
  marketplaceOrderEvents,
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

export interface CustomerDashboardSummary {
  configured: boolean;
  totalOrders: number;
  activeOrders: number;
  deliveredOrders: number;
  wishlistCount: number;
  unreadNotifications: number;
  completedSpendInr: number;
  activeOrderList: Array<{
    id: string;
    orderNumber: string;
    status: string;
    paymentStatus: string;
    totalAmount: string;
    createdAt: Date;
  }>;
  recentOrders: Array<{
    id: string;
    orderNumber: string;
    status: string;
    paymentStatus: string;
    totalAmount: string;
    createdAt: Date;
    source: "marketplace" | "payment_legacy";
  }>;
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

export async function getCustomerDashboardData(
  userId: string,
  email: string
): Promise<CustomerDashboardSummary> {
  if (!isDbConfigured()) {
    return {
      configured: false,
      totalOrders: 0,
      activeOrders: 0,
      deliveredOrders: 0,
      wishlistCount: 0,
      unreadNotifications: 0,
      completedSpendInr: 0,
      activeOrderList: [],
      recentOrders: [],
      recommendedProducts: [],
      recentEnquiries: [],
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
        amount: paymentTransactions.amount,
        status: paymentTransactions.status,
        createdAt: paymentTransactions.createdAt,
      })
      .from(paymentTransactions)
      .where(ilike(paymentTransactions.sourceOrderNumber, `%|${email}`))
      .orderBy(desc(paymentTransactions.createdAt))
      .limit(10),
  ]);

  let totalOrders = 0;
  let activeOrders = 0;
  let deliveredOrders = 0;
  let wishlistCount = 0;
  let unreadNotifications = 0;
  let completedSpendInr = 0;
  let activeOrderList: CustomerDashboardSummary["activeOrderList"] = [];
  let recentOrders: CustomerDashboardSummary["recentOrders"] = [];

  try {
    const [
      totalOrdRows,
      activeOrdRows,
      deliveredOrdRows,
      spendRows,
      wishRows,
      notifRows,
      mktRecent,
      mktActive,
    ] = await Promise.all([
      db
        .select({ total: count() })
        .from(marketplaceOrders)
        .where(eq(marketplaceOrders.userId, userId)),
      db
        .select({ total: count() })
        .from(marketplaceOrders)
        .where(
          and(
            eq(marketplaceOrders.userId, userId),
            inArray(marketplaceOrders.status, [...ACTIVE_ORDER_STATUSES])
          )
        ),
      db
        .select({ total: count() })
        .from(marketplaceOrders)
        .where(
          and(eq(marketplaceOrders.userId, userId), eq(marketplaceOrders.status, "delivered"))
        ),
      db
        .select({
          total: sql<string>`COALESCE(SUM(${marketplaceOrders.totalAmount}), 0)`,
        })
        .from(marketplaceOrders)
        .where(
          and(eq(marketplaceOrders.userId, userId), eq(marketplaceOrders.paymentStatus, "captured"))
        ),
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
            inArray(marketplaceOrders.status, [...ACTIVE_ORDER_STATUSES])
          )
        )
        .orderBy(desc(marketplaceOrders.createdAt))
        .limit(5),
    ]);

    totalOrders = Number(totalOrdRows[0]?.total ?? 0);
    activeOrders = Number(activeOrdRows[0]?.total ?? 0);
    deliveredOrders = Number(deliveredOrdRows[0]?.total ?? 0);
    completedSpendInr = Number(spendRows[0]?.total ?? 0);
    wishlistCount = Number(wishRows[0]?.total ?? 0);
    unreadNotifications = Number(notifRows[0]?.total ?? 0);
    activeOrderList = mktActive;
    recentOrders = mktRecent.map((o) => ({ ...o, source: "marketplace" as const }));
  } catch {
    // Migration for marketplace_* tables may not be applied yet; fall back cleanly to real legacy payment records.
    totalOrders = legacyPayments.length;
    activeOrders = legacyPayments.filter((p) => p.status === "pending").length;
    completedSpendInr = legacyPayments
      .filter((p) => p.status === "captured")
      .reduce((acc, p) => acc + Number(p.amount), 0);
    recentOrders = legacyPayments.slice(0, 5).map((p) => ({
      id: p.id,
      orderNumber: p.paymentNumber,
      status: p.status === "captured" ? "confirmed" : p.status,
      paymentStatus: p.status,
      totalAmount: p.amount,
      createdAt: p.createdAt,
      source: "payment_legacy" as const,
    }));
  }

  return {
    configured: true,
    totalOrders,
    activeOrders,
    deliveredOrders,
    wishlistCount,
    unreadNotifications,
    completedSpendInr,
    activeOrderList,
    recentOrders,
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

export async function toggleWishlistItem(userId: string, productId: string) {
  const db = getDb();
  const [prod] = await db
    .select({ id: publicProducts.id })
    .from(publicProducts)
    .where(and(eq(publicProducts.id, productId), eq(publicProducts.status, "published")))
    .limit(1);
  if (!prod) {
    throw new NotFoundError("Published product not found.");
  }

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

  if (existing) {
    await db.delete(marketplaceWishlistItems).where(eq(marketplaceWishlistItems.id, existing.id));
    return { saved: false, productId };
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

export async function getCustomerOrdersList(userId: string, email: string) {
  if (!isDbConfigured()) return [];
  const db = getDb();

  try {
    const rows = await db
      .select({
        id: marketplaceOrders.id,
        orderNumber: marketplaceOrders.orderNumber,
        status: marketplaceOrders.status,
        paymentStatus: marketplaceOrders.paymentStatus,
        paymentMethod: marketplaceOrders.paymentMethod,
        razorpayPaymentId: marketplaceOrders.razorpayPaymentId,
        subtotalAmount: marketplaceOrders.subtotalAmount,
        taxAmount: marketplaceOrders.taxAmount,
        shippingAmount: marketplaceOrders.shippingAmount,
        totalAmount: marketplaceOrders.totalAmount,
        createdAt: marketplaceOrders.createdAt,
      })
      .from(marketplaceOrders)
      .where(eq(marketplaceOrders.userId, userId))
      .orderBy(desc(marketplaceOrders.createdAt))
      .limit(50);

    if (rows.length > 0) {
      return rows.map((r) => ({ ...r, source: "marketplace" as const }));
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
    .where(ilike(paymentTransactions.sourceOrderNumber, `%|${email}`))
    .orderBy(desc(paymentTransactions.createdAt))
    .limit(50);

  return legacyRows.map((p) => ({
    id: p.id,
    orderNumber: p.paymentNumber,
    status: p.status === "captured" ? "confirmed" : p.status,
    paymentStatus: p.status,
    paymentMethod: "razorpay",
    razorpayPaymentId: p.gatewayPaymentId,
    subtotalAmount: p.amount,
    taxAmount: "0.00",
    shippingAmount: "0.00",
    totalAmount: p.amount,
    createdAt: p.createdAt,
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
