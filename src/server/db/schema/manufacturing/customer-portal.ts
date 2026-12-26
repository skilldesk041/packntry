import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  numeric,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { manufacturingSchema } from "@/server/db/schema/namespaces";
import { publicProducts } from "@/server/db/schema/manufacturing/public-catalogue";
import { organizations } from "@/server/db/schema/platform/organizations";
import { users } from "@/server/db/schema/platform/users";

export const MARKETPLACE_ORDER_STATUSES = [
  "payment_pending",
  "placed",
  "confirmed",
  "processing",
  "packed",
  "dispatched",
  "out_for_delivery",
  "delivered",
  "cancelled",
  "return_requested",
  "returned",
  "refunded",
] as const;
export type MarketplaceOrderStatus = (typeof MARKETPLACE_ORDER_STATUSES)[number];

export const MARKETPLACE_PAYMENT_STATUSES = [
  "pending",
  "captured",
  "failed",
  "refunded",
  "cod_pending",
] as const;
export type MarketplacePaymentStatus = (typeof MARKETPLACE_PAYMENT_STATUSES)[number];

export const SUPPORT_TICKET_STATUSES = ["open", "in_progress", "resolved", "closed"] as const;
export type SupportTicketStatus = (typeof SUPPORT_TICKET_STATUSES)[number];

export const RETURN_REQUEST_STATUSES = [
  "requested",
  "under_review",
  "approved",
  "rejected",
  "refunded",
] as const;
export type ReturnRequestStatus = (typeof RETURN_REQUEST_STATUSES)[number];

export interface OrderAddressSnapshot {
  recipientName: string;
  phone: string;
  addressLine1: string;
  addressLine2?: string | null;
  landmark?: string | null;
  city: string;
  district?: string | null;
  state: string;
  pincode: string;
}

export const marketplaceCustomerProfiles = manufacturingSchema.table(
  "marketplace_customer_profiles",
  {
    userId: uuid("user_id")
      .primaryKey()
      .references(() => users.id, { onDelete: "cascade", onUpdate: "cascade" }),
    fullName: text("full_name"),
    phone: text("phone"),
    businessName: text("business_name"),
    gstin: text("gstin"),
    customerType: text("customer_type").notNull().default("retail"),
    emailNotifications: boolean("email_notifications").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    check(
      "chk_mkt_customer_profile_type",
      sql`${table.customerType} IN ('retail', 'business', 'distributor')`
    ),
  ]
);

export const marketplaceSavedAddresses = manufacturingSchema.table(
  "marketplace_saved_addresses",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade", onUpdate: "cascade" }),
    label: text("label").notNull().default("Home"),
    recipientName: text("recipient_name").notNull(),
    phone: text("phone").notNull(),
    addressLine1: text("address_line_1").notNull(),
    addressLine2: text("address_line_2"),
    landmark: text("landmark"),
    city: text("city").notNull(),
    district: text("district"),
    state: text("state").notNull(),
    pincode: text("pincode").notNull(),
    isDefault: boolean("is_default").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [index("idx_mkt_saved_addresses_user").on(table.userId)]
);

export const marketplaceWishlistItems = manufacturingSchema.table(
  "marketplace_wishlist_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade", onUpdate: "cascade" }),
    publicProductId: uuid("public_product_id")
      .notNull()
      .references(() => publicProducts.id, { onDelete: "cascade", onUpdate: "cascade" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_mkt_wishlist_user_product").on(table.userId, table.publicProductId),
    index("idx_mkt_wishlist_user").on(table.userId),
  ]
);

export const marketplaceCartItems = manufacturingSchema.table(
  "marketplace_cart_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade", onUpdate: "cascade" }),
    publicProductId: uuid("public_product_id")
      .notNull()
      .references(() => publicProducts.id, { onDelete: "cascade", onUpdate: "cascade" }),
    variantLabel: text("variant_label").notNull().default(""),
    quantity: integer("quantity").notNull().default(1),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_mkt_cart_user_product_variant").on(
      table.userId,
      table.publicProductId,
      table.variantLabel
    ),
    index("idx_mkt_cart_user").on(table.userId),
    check("chk_mkt_cart_qty_positive", sql`${table.quantity} > 0 AND ${table.quantity} <= 10000`),
  ]
);

export const marketplaceOrders = manufacturingSchema.table(
  "marketplace_orders",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderNumber: text("order_number").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "restrict", onUpdate: "cascade" }),
    status: text("status").$type<MarketplaceOrderStatus>().notNull().default("payment_pending"),
    paymentStatus: text("payment_status")
      .$type<MarketplacePaymentStatus>()
      .notNull()
      .default("pending"),
    paymentMethod: text("payment_method").notNull().default("razorpay"),
    razorpayOrderId: text("razorpay_order_id"),
    razorpayPaymentId: text("razorpay_payment_id"),
    subtotalAmount: numeric("subtotal_amount", { precision: 14, scale: 2 }).notNull(),
    taxAmount: numeric("tax_amount", { precision: 14, scale: 2 }).notNull().default("0.00"),
    shippingAmount: numeric("shipping_amount", { precision: 14, scale: 2 })
      .notNull()
      .default("0.00"),
    totalAmount: numeric("total_amount", { precision: 14, scale: 2 }).notNull(),
    shippingAddressSnapshot: jsonb("shipping_address_snapshot")
      .$type<OrderAddressSnapshot>()
      .notNull(),
    notes: text("notes"),
    idempotencyKey: text("idempotency_key").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_mkt_orders_number").on(table.orderNumber),
    uniqueIndex("uq_mkt_orders_idempotency").on(table.idempotencyKey),
    index("idx_mkt_orders_user_created").on(table.userId, table.createdAt),
    index("idx_mkt_orders_status_created").on(table.status, table.createdAt),
    check(
      "chk_mkt_orders_status",
      sql`${table.status} IN ('payment_pending', 'placed', 'confirmed', 'processing', 'packed', 'dispatched', 'out_for_delivery', 'delivered', 'cancelled', 'return_requested', 'returned', 'refunded')`
    ),
    check(
      "chk_mkt_orders_payment_status",
      sql`${table.paymentStatus} IN ('pending', 'captured', 'failed', 'refunded', 'cod_pending')`
    ),
  ]
);

export const marketplaceOrderItems = manufacturingSchema.table(
  "marketplace_order_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => marketplaceOrders.id, { onDelete: "cascade", onUpdate: "cascade" }),
    organizationId: uuid("organization_id").references(() => organizations.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    publicProductId: uuid("public_product_id").references(() => publicProducts.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    productNameSnapshot: text("product_name_snapshot").notNull(),
    productSlugSnapshot: text("product_slug_snapshot").notNull(),
    variantLabel: text("variant_label").notNull().default(""),
    unitPriceSnapshot: numeric("unit_price_snapshot", { precision: 14, scale: 2 }).notNull(),
    quantity: integer("quantity").notNull(),
    lineTotal: numeric("line_total", { precision: 14, scale: 2 }).notNull(),
    fulfillmentStatus: text("fulfillment_status").notNull().default("pending"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_mkt_order_items_order").on(table.orderId),
    index("idx_mkt_order_items_org_status").on(table.organizationId, table.fulfillmentStatus),
  ]
);

export const marketplaceOrderEvents = manufacturingSchema.table(
  "marketplace_order_events",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    orderId: uuid("order_id")
      .notNull()
      .references(() => marketplaceOrders.id, { onDelete: "cascade", onUpdate: "cascade" }),
    status: text("status").notNull(),
    title: text("title").notNull(),
    description: text("description"),
    actorUserId: uuid("actor_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [index("idx_mkt_order_events_order_created").on(table.orderId, table.createdAt)]
);

export const marketplaceNotifications = manufacturingSchema.table(
  "marketplace_notifications",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade", onUpdate: "cascade" }),
    title: text("title").notNull(),
    message: text("message").notNull(),
    type: text("type").notNull().default("order"),
    linkHref: text("link_href"),
    isRead: boolean("is_read").notNull().default(false),
    readAt: timestamp("read_at", { withTimezone: true, mode: "date" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_mkt_notifications_user_read").on(table.userId, table.isRead, table.createdAt),
  ]
);

export const marketplaceSupportTickets = manufacturingSchema.table(
  "marketplace_support_tickets",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ticketNumber: text("ticket_number").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade", onUpdate: "cascade" }),
    orderId: uuid("order_id").references(() => marketplaceOrders.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    subject: text("subject").notNull(),
    description: text("description").notNull(),
    category: text("category").notNull().default("order"),
    priority: text("priority").notNull().default("normal"),
    status: text("status").$type<SupportTicketStatus>().notNull().default("open"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_mkt_support_tickets_number").on(table.ticketNumber),
    index("idx_mkt_support_tickets_user").on(table.userId, table.createdAt),
    check(
      "chk_mkt_support_ticket_status",
      sql`${table.status} IN ('open', 'in_progress', 'resolved', 'closed')`
    ),
  ]
);

export const marketplaceSupportMessages = manufacturingSchema.table(
  "marketplace_support_messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    ticketId: uuid("ticket_id")
      .notNull()
      .references(() => marketplaceSupportTickets.id, { onDelete: "cascade", onUpdate: "cascade" }),
    senderUserId: uuid("sender_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    senderRole: text("sender_role").notNull().default("customer"),
    body: text("body").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [index("idx_mkt_support_messages_ticket").on(table.ticketId, table.createdAt)]
);

export const marketplaceReturnRequests = manufacturingSchema.table(
  "marketplace_return_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    returnNumber: text("return_number").notNull(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade", onUpdate: "cascade" }),
    orderId: uuid("order_id")
      .notNull()
      .references(() => marketplaceOrders.id, { onDelete: "restrict", onUpdate: "cascade" }),
    reason: text("reason").notNull(),
    details: text("details"),
    status: text("status").$type<ReturnRequestStatus>().notNull().default("requested"),
    refundAmount: numeric("refund_amount", { precision: 14, scale: 2 }),
    adminNotes: text("admin_notes"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_mkt_return_requests_number").on(table.returnNumber),
    index("idx_mkt_return_requests_user").on(table.userId, table.createdAt),
    check(
      "chk_mkt_return_request_status",
      sql`${table.status} IN ('requested', 'under_review', 'approved', 'rejected', 'refunded')`
    ),
  ]
);
