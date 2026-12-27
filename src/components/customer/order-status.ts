import type { StatusVariant } from "@/components/ui/StatusBadge";

export interface StatusDisplayMeta {
  variant: StatusVariant;
  label: string;
  description?: string;
}

const ORDER_STATUS_META: Record<string, StatusDisplayMeta> = {
  payment_pending: {
    variant: "pending",
    label: "Payment Pending",
    description: "Complete payment to confirm your order.",
  },
  placed: {
    variant: "processing",
    label: "Order Placed",
    description: "Your order has been received.",
  },
  confirmed: {
    variant: "processing",
    label: "Confirmed",
    description: "Order confirmed and queued for fulfillment.",
  },
  processing: {
    variant: "processing",
    label: "Processing",
    description: "Factory is preparing your packaging items.",
  },
  packed: {
    variant: "processing",
    label: "Packed",
    description: "Packed and awaiting courier pickup.",
  },
  dispatched: {
    variant: "processing",
    label: "Shipped",
    description: "Handed over to delivery partner.",
  },
  shipped: {
    variant: "processing",
    label: "Shipped",
    description: "In transit to your delivery address.",
  },
  out_for_delivery: {
    variant: "processing",
    label: "Out for Delivery",
    description: "Arriving soon at your address.",
  },
  delivered: {
    variant: "active",
    label: "Delivered",
    description: "Delivery confirmed.",
  },
  cancelled: {
    variant: "cancelled",
    label: "Cancelled",
  },
  return_requested: {
    variant: "pending",
    label: "Return Requested",
  },
  returned: {
    variant: "inactive",
    label: "Returned",
  },
  refund_processing: {
    variant: "pending",
    label: "Refund Processing",
  },
  refunded: {
    variant: "active",
    label: "Refunded",
  },
  failed: {
    variant: "failed",
    label: "Failed",
  },
  pending: {
    variant: "pending",
    label: "Pending",
  },
  captured: {
    variant: "active",
    label: "Paid",
  },
};

const PAYMENT_STATUS_META: Record<string, StatusDisplayMeta> = {
  captured: { variant: "paid", label: "Paid" },
  paid: { variant: "paid", label: "Paid" },
  pending: { variant: "unpaid", label: "Payment Pending" },
  cod_pending: { variant: "pending", label: "Pay on Delivery" },
  failed: { variant: "failed", label: "Payment Failed" },
  refunded: { variant: "active", label: "Refunded" },
};

export function getOrderStatusMeta(status: string): StatusDisplayMeta {
  const key = status.toLowerCase();
  return (
    ORDER_STATUS_META[key] ?? {
      variant: "pending",
      label: status.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    }
  );
}

export function getPaymentStatusMeta(paymentStatus: string): StatusDisplayMeta {
  const key = paymentStatus.toLowerCase();
  return (
    PAYMENT_STATUS_META[key] ?? {
      variant: "pending",
      label: paymentStatus.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase()),
    }
  );
}

export const FULFILLMENT_STAGES = [
  { key: "confirmed", label: "Confirmed" },
  { key: "processing", label: "Processing" },
  { key: "packed", label: "Packed" },
  { key: "dispatched", label: "Shipped" },
  { key: "out_for_delivery", label: "Out for Delivery" },
  { key: "delivered", label: "Delivered" },
] as const;

export function getFulfillmentStageIndex(status: string): number {
  switch (status.toLowerCase()) {
    case "placed":
    case "confirmed":
      return 0;
    case "processing":
      return 1;
    case "packed":
      return 2;
    case "dispatched":
    case "shipped":
      return 3;
    case "out_for_delivery":
      return 4;
    case "delivered":
      return 5;
    default:
      return -1;
  }
}

export function maskPhoneNumber(phone: string | null | undefined): string {
  if (!phone) return "";
  const digits = phone.replace(/\D/g, "");
  if (digits.length < 4) return "••••";
  return `••••••${digits.slice(-4)}`;
}

export function formatCustomerDateTime(dateInput: Date | string): string {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(d);
}

export function formatCustomerDate(dateInput: Date | string): string {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return "—";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export function formatRelativeTime(dateInput: Date | string): string {
  const d = typeof dateInput === "string" ? new Date(dateInput) : dateInput;
  if (Number.isNaN(d.getTime())) return "";
  const diffMs = Date.now() - d.getTime();
  const diffMin = Math.floor(diffMs / 60_000);
  if (diffMin < 1) return "Just now";
  if (diffMin < 60) return `${diffMin}m ago`;
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) return `${diffHr}h ago`;
  const diffDay = Math.floor(diffHr / 24);
  if (diffDay < 7) return `${diffDay}d ago`;
  return formatCustomerDate(d);
}

export function getInitials(name: string | null | undefined, email?: string): string {
  const source = (name?.trim() || email?.split("@")[0] || "C").trim();
  const parts = source.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
  }
  return source.slice(0, 2).toUpperCase();
}

export function formatCustomerTier(tier: string | null | undefined): string {
  switch (tier) {
    case "customer_business":
    case "business":
      return "Business Account";
    case "customer_distributor":
    case "distributor":
      return "Distributor Account";
    default:
      return "Retail Customer";
  }
}

export function getQuotationStatusMeta(status: string): StatusDisplayMeta {
  switch (status.toLowerCase()) {
    case "accepted":
    case "converted":
    case "responded":
      return { variant: "active", label: status.replaceAll("_", " ") };
    case "rejected":
    case "expired":
    case "closed":
      return { variant: "cancelled", label: status.replaceAll("_", " ") };
    case "in_review":
    case "under_review":
      return { variant: "processing", label: "Under Review" };
    default:
      return {
        variant: "pending",
        label: status.replaceAll("_", " ").replace(/\b\w/g, (c) => c.toUpperCase()),
      };
  }
}
