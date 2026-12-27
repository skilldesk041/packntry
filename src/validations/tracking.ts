import { z } from "zod";

export const TRACKING_TABS = [
  "all",
  "pending",
  "processing",
  "shipped",
  "delivered",
  "cancelled",
  "returns",
] as const;
export type TrackingTab = (typeof TRACKING_TABS)[number];

export const trackingQuerySchema = z.object({
  q: z.string().trim().max(120).optional(),
  tab: z.enum(TRACKING_TABS).default("all"),
  paymentStatus: z
    .enum(["all", "pending", "captured", "failed", "refunded", "cod_pending"])
    .default("all"),
  from: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format.")
    .optional(),
  to: z
    .string()
    .trim()
    .regex(/^\d{4}-\d{2}-\d{2}$/, "Use YYYY-MM-DD date format.")
    .optional(),
  page: z.coerce.number().int().min(1).max(200).default(1),
  pageSize: z.coerce.number().int().min(1).max(50).default(10),
});

export type TrackingQueryInput = z.infer<typeof trackingQuerySchema>;

const CANCELLABLE_ORDER_STATUSES = new Set([
  "payment_pending",
  "placed",
  "confirmed",
  "processing",
  "packed",
]);

export function canCustomerCancelOrder(status: string): boolean {
  return CANCELLABLE_ORDER_STATUSES.has(status.toLowerCase());
}

export function canCustomerPayOrder(status: string, paymentStatus: string): boolean {
  const st = status.toLowerCase();
  const pst = paymentStatus.toLowerCase();
  if (st === "cancelled" || st === "refunded") return false;
  return pst === "pending" || pst === "failed" || st === "payment_pending";
}

export function canCustomerReturnOrder(status: string): boolean {
  return status.toLowerCase() === "delivered";
}

/**
 * Maps an order status to the 4-step compact customer tracking stepper
 * shown on the PacknTry Tracking Center:
 * 0 = Order Placed, 1 = Processing, 2 = Shipped, 3 = Delivered
 * Returns -1 for cancelled/failed terminal states.
 */
export function getCompactTrackingStepIndex(status: string): number {
  switch (status.toLowerCase()) {
    case "payment_pending":
    case "placed":
    case "confirmed":
      return 0;
    case "processing":
    case "packed":
      return 1;
    case "dispatched":
    case "shipped":
    case "out_for_delivery":
      return 2;
    case "delivered":
    case "return_requested":
    case "returned":
    case "refunded":
      return 3;
    default:
      return -1;
  }
}

export const COMPACT_TRACKING_STEPS = [
  { key: "placed", label: "Order Placed" },
  { key: "processing", label: "Processing" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
] as const;

export const CANCELLATION_REASONS = [
  "Ordered by mistake",
  "Need to change delivery address",
  "Found a better price or alternative",
  "Delivery time is too long",
  "Payment issue / switching payment method",
  "Other",
] as const;
