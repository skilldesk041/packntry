/**
 * Pure server-enforced Order Fulfillment State Machine & KPI calculator.
 * Prevents arbitrary status jumps and excludes cancelled orders from net sales.
 */

export const ORDER_FULFILLMENT_STATUSES = [
  "pending",
  "confirmed",
  "processing",
  "packed",
  "dispatched",
  "out_for_delivery",
  "delivered",
  "cancelled",
] as const;

export type OrderFulfillmentStatus = (typeof ORDER_FULFILLMENT_STATUSES)[number];

export const ALLOWED_ORDER_TRANSITIONS: Record<
  OrderFulfillmentStatus,
  readonly OrderFulfillmentStatus[]
> = {
  pending: ["confirmed", "processing", "cancelled"],
  confirmed: ["processing", "packed", "cancelled"],
  processing: ["packed", "dispatched", "cancelled"],
  packed: ["dispatched", "cancelled"],
  dispatched: ["out_for_delivery", "delivered"],
  out_for_delivery: ["delivered"],
  delivered: [],
  cancelled: [],
};

export function canTransitionOrderStatus(
  fromStatus: string,
  toStatus: OrderFulfillmentStatus
): boolean {
  const from = fromStatus as OrderFulfillmentStatus;
  if (from === toStatus) return true;
  const allowed = ALLOWED_ORDER_TRANSITIONS[from];
  if (!allowed) return false;
  return allowed.includes(toStatus);
}

export function getNextAllowedStatuses(fromStatus: string): OrderFulfillmentStatus[] {
  const from = fromStatus as OrderFulfillmentStatus;
  return [...(ALLOWED_ORDER_TRANSITIONS[from] ?? [])];
}

export interface OrderSummaryForKpi {
  lineTotal: string | number;
  fulfillmentStatus: string;
  paymentStatus: string;
}

export function computeOrderKpis(orders: OrderSummaryForKpi[], returnsCount = 0) {
  const totalOrders = orders.length;
  let pending = 0;
  let processing = 0;
  let inDispatch = 0;
  let completed = 0;
  let cancelled = 0;
  let grossValue = 0;
  let netSales = 0;
  let outstanding = 0;

  for (const o of orders) {
    const amt = Number(o.lineTotal ?? 0);
    const safeAmt = Number.isFinite(amt) ? amt : 0;
    grossValue += safeAmt;

    const st = o.fulfillmentStatus;
    if (st === "pending" || st === "confirmed") pending += 1;
    else if (st === "processing" || st === "packed") processing += 1;
    else if (st === "dispatched" || st === "out_for_delivery") inDispatch += 1;
    else if (st === "delivered") completed += 1;
    else if (st === "cancelled") cancelled += 1;

    if (st !== "cancelled") {
      netSales += safeAmt;
      if (o.paymentStatus !== "paid" && o.paymentStatus !== "captured") {
        outstanding += safeAmt;
      }
    }
  }

  return {
    totalOrders,
    pending,
    processing,
    inDispatch,
    completed,
    cancelled,
    returns: returnsCount,
    grossValue: Math.round(grossValue * 100) / 100,
    netSales: Math.round(netSales * 100) / 100,
    outstanding: Math.round(outstanding * 100) / 100,
  };
}
