import { ChevronRight } from "lucide-react";
import Link from "next/link";
import {
  formatCustomerDateTime,
  getOrderStatusMeta,
  getPaymentStatusMeta,
} from "@/components/customer/order-status";
import { ProductImage } from "@/components/shared/ProductImage";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { formatINR } from "@/lib/utils";

export interface CustomerOrderCardItem {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  totalAmount: string;
  createdAt: Date | string;
  itemCount: number;
  primaryProductName: string | null;
  primaryProductImageUrl: string | null;
  factoryCount?: number;
}

export function CustomerOrderCard({
  order,
  href = "/customer/track",
  compact = false,
}: {
  order: CustomerOrderCardItem;
  href?: string;
  compact?: boolean;
}) {
  const statusMeta = getOrderStatusMeta(order.status);
  const paymentMeta = getPaymentStatusMeta(order.paymentStatus);
  const showSeparatePayment =
    order.paymentStatus !== "captured" &&
    order.paymentStatus !== "paid" &&
    order.status !== "payment_pending";
  const additionalItems = Math.max(0, order.itemCount - 1);

  return (
    <Link
      href={href}
      className="group flex items-center gap-3 rounded-[var(--radius-lg)] border border-border bg-surface p-3 transition-colors hover:border-brand-primary/40 hover:bg-brand-light-green/25 sm:gap-4 sm:p-3.5"
    >
      {/* Thumbnail */}
      <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-[var(--radius-md)] border border-border bg-muted-surface sm:h-16 sm:w-16">
        <ProductImage
          src={order.primaryProductImageUrl}
          alt={order.primaryProductName ?? `Order ${order.orderNumber}`}
          sizes="64px"
          iconClassName="h-6 w-6"
        />
      </div>

      {/* Main Details */}
      <div className="min-w-0 flex-1 space-y-0.5">
        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
          <p className="truncate font-mono text-xs font-bold text-foreground sm:text-sm">
            {order.orderNumber}
          </p>
          {order.factoryCount && order.factoryCount > 1 && (
            <span className="rounded bg-muted-surface px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
              {order.factoryCount} factories
            </span>
          )}
        </div>
        {!compact && order.primaryProductName && (
          <p className="truncate text-xs font-medium text-foreground/85">
            {order.primaryProductName}
            {additionalItems > 0 ? ` + ${additionalItems} more` : ""}
          </p>
        )}
        <p className="truncate text-[11px] text-muted-foreground sm:text-xs">
          {formatCustomerDateTime(order.createdAt)}
        </p>
        <p className="text-xs text-muted-foreground sm:text-[13px]">
          <span>
            {order.itemCount} {order.itemCount === 1 ? "Item" : "Items"}
          </span>
          <span className="mx-1.5 text-border">•</span>
          <span className="font-bold tabular-nums text-foreground">
            {formatINR(order.totalAmount)}
          </span>
        </p>
      </div>

      {/* Status + Chevron */}
      <div className="flex shrink-0 items-center gap-1.5 sm:gap-2.5">
        <div className="flex flex-col items-end gap-1">
          <StatusBadge
            status={statusMeta.variant}
            label={statusMeta.label}
            className="whitespace-nowrap px-2.5 py-0.5 text-[11px] sm:text-xs"
          />
          {showSeparatePayment && (
            <span className="text-[10px] font-medium text-muted-foreground whitespace-nowrap">
              {paymentMeta.label}
            </span>
          )}
        </div>
        <ChevronRight
          className="h-4 w-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-brand-primary"
          aria-hidden="true"
        />
      </div>
    </Link>
  );
}
