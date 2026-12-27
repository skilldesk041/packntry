"use client";

import {
  ChevronDown,
  ChevronRight,
  ChevronUp,
  Copy,
  Check,
  CreditCard,
  Eye,
  RotateCcw,
  Trash2,
  Truck,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import {
  formatCustomerDateTime,
  getOrderStatusMeta,
  getPaymentStatusMeta,
} from "@/components/customer/order-status";
import { TrackingStepper } from "@/components/customer/TrackingStepper";
import { ProductImage } from "@/components/shared/ProductImage";
import { Button } from "@/components/ui/Button";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { cn, formatINR } from "@/lib/utils";
import {
  canCustomerCancelOrder,
  canCustomerPayOrder,
  canCustomerReturnOrder,
} from "@/validations/tracking";

export interface SerializedTrackedOrder {
  id: string;
  orderNumber: string;
  status: string;
  paymentStatus: string;
  paymentMethod: string;
  totalAmount: string;
  createdAt: string;
  updatedAt: string;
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
  shipments: Array<{
    id: string;
    shipmentNumber: string;
    trackingNumber: string;
    externalTrackingNumber: string | null;
    courierName: string | null;
    status: string;
    estimatedDeliveryDate: string | null;
    pickedUpAt: string | null;
    deliveredAt: string | null;
    packageCount: number;
  }>;
  events: Array<{
    id: string;
    source: "order" | "shipment";
    status: string;
    title: string;
    description: string | null;
    timestamp: string;
  }>;
  source: "marketplace" | "payment_legacy";
}

export function OrderTrackingCard({
  order,
  onPayClick,
  onCancelClick,
  payingOrderId,
}: {
  order: SerializedTrackedOrder;
  onPayClick: (order: SerializedTrackedOrder) => void;
  onCancelClick: (order: SerializedTrackedOrder) => void;
  payingOrderId: string | null;
}) {
  const [expanded, setExpanded] = useState(false);
  const [copiedAwb, setCopiedAwb] = useState<string | null>(null);

  const statusMeta = getOrderStatusMeta(order.status);
  const paymentMeta = getPaymentStatusMeta(order.paymentStatus);
  const showPayAction = canCustomerPayOrder(order.status, order.paymentStatus);
  const showCancelAction = order.source === "marketplace" && canCustomerCancelOrder(order.status);
  const showReturnAction = order.source === "marketplace" && canCustomerReturnOrder(order.status);

  const primaryShipment = order.shipments[0] ?? null;
  const shippedAt = primaryShipment?.pickedUpAt ?? null;
  const deliveredAt = primaryShipment?.deliveredAt ?? null;
  const additionalItems = Math.max(0, order.itemCount - (order.primaryProduct?.quantity ?? 1));
  const detailHref =
    order.source === "marketplace" ? `/customer/orders/${order.id}` : "/customer/orders";

  async function handleCopyTracking(trackingNo: string) {
    try {
      await navigator.clipboard.writeText(trackingNo);
      setCopiedAwb(trackingNo);
      setTimeout(() => setCopiedAwb(null), 1800);
    } catch {
      // Clipboard API may be unavailable on non-HTTPS contexts
    }
  }

  return (
    <article className="rounded-2xl border border-border bg-surface p-4 shadow-sm transition-colors hover:border-brand-primary/30 sm:p-5">
      {/* Header Row: Order # + Date + Status Badge */}
      <div className="flex flex-wrap items-start justify-between gap-2 pb-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
            <h3 className="font-heading text-sm font-bold text-foreground sm:text-base">
              Order # <span className="font-mono">{order.orderNumber}</span>
            </h3>
            {order.factoryCount > 1 && (
              <span className="rounded-full bg-muted-surface px-2 py-0.5 text-[10px] font-semibold text-muted-foreground">
                {order.factoryCount} factories
              </span>
            )}
          </div>
          <p className="mt-0.5 text-xs text-muted-foreground">
            Placed on {formatCustomerDateTime(order.createdAt)}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          {showPayAction ? (
            <StatusBadge
              status={order.paymentStatus === "failed" ? "failed" : "pending"}
              label={order.paymentStatus === "failed" ? "Payment Failed" : "Pending Payment"}
              className="whitespace-nowrap px-2.5 py-1 text-[11px] font-semibold sm:text-xs"
            />
          ) : (
            <StatusBadge
              status={statusMeta.variant}
              label={statusMeta.label}
              className="whitespace-nowrap px-2.5 py-1 text-[11px] font-semibold sm:text-xs"
            />
          )}
          {!showPayAction && order.paymentStatus !== "captured" && (
            <StatusBadge
              status={paymentMeta.variant}
              label={paymentMeta.label}
              className="whitespace-nowrap text-[10px]"
            />
          )}
        </div>
      </div>

      {/* Product Preview Row */}
      <Link
        href={detailHref}
        className="group flex items-center gap-3 rounded-xl border border-border/70 bg-background/50 p-2.5 transition-colors hover:border-brand-primary/30 sm:gap-4 sm:p-3"
      >
        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg border border-border bg-surface sm:h-20 sm:w-20">
          <ProductImage
            src={order.primaryProduct?.imageUrl ?? null}
            alt={order.primaryProduct?.name ?? `Order ${order.orderNumber}`}
            sizes="80px"
            iconClassName="h-7 w-7"
          />
        </div>
        <div className="min-w-0 flex-1 space-y-0.5">
          <p className="line-clamp-2 text-sm font-semibold text-foreground group-hover:text-brand-primary sm:text-[15px]">
            {order.primaryProduct?.name ?? `Order ${order.orderNumber}`}
            {additionalItems > 0 && (
              <span className="ml-1.5 text-xs font-normal text-muted-foreground">
                +{additionalItems} more
              </span>
            )}
          </p>
          <p className="truncate text-xs text-muted-foreground">
            Qty: {order.itemCount} {order.itemCount === 1 ? "Item" : "Items"}
            {order.primaryProduct?.variantLabel ? ` · ${order.primaryProduct.variantLabel}` : ""}
            {order.primaryProduct?.sellerName ? ` · ${order.primaryProduct.sellerName}` : ""}
          </p>
          <p className="font-heading text-base font-extrabold tabular-nums text-foreground sm:text-lg">
            {formatINR(order.totalAmount)}
          </p>
        </div>
        <ChevronRight
          className="h-5 w-5 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-brand-primary"
          aria-hidden="true"
        />
      </Link>

      {/* Compact Horizontal Tracking Stepper */}
      <div className="mt-3.5 border-t border-border/70 pt-3">
        <TrackingStepper
          status={order.status}
          placedAt={order.createdAt}
          shippedAt={shippedAt}
          deliveredAt={deliveredAt}
        />
      </div>

      {/* Real Shipment & AWB Info (only when a shipment record actually exists) */}
      {order.shipments.length > 0 && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl bg-brand-light-green/50 px-3 py-2 text-xs">
          <Truck className="h-4 w-4 shrink-0 text-brand-primary" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <span className="font-semibold text-foreground">
              {primaryShipment?.courierName || "PacknTry Dispatch"}
            </span>
            <span className="mx-1.5 text-muted-foreground">·</span>
            <span className="font-mono font-medium text-foreground">
              {primaryShipment?.externalTrackingNumber || primaryShipment?.trackingNumber}
            </span>
            {primaryShipment?.estimatedDeliveryDate && (
              <span className="ml-2 text-muted-foreground">
                Est. Delivery: {primaryShipment.estimatedDeliveryDate}
              </span>
            )}
          </div>
          <button
            type="button"
            onClick={() =>
              void handleCopyTracking(
                primaryShipment?.externalTrackingNumber || primaryShipment?.trackingNumber || ""
              )
            }
            className="inline-flex items-center gap-1 rounded-md border border-border bg-white px-2 py-1 text-[11px] font-medium text-foreground hover:bg-muted-surface"
          >
            {copiedAwb ? (
              <>
                <Check className="h-3 w-3 text-success" aria-hidden="true" />
                Copied
              </>
            ) : (
              <>
                <Copy className="h-3 w-3" aria-hidden="true" />
                Copy
              </>
            )}
          </button>
        </div>
      )}

      {/* Action Buttons Row */}
      <div className="mt-3.5 grid grid-cols-1 gap-2 sm:flex sm:flex-wrap sm:items-center">
        {showPayAction && (
          <Button
            size="sm"
            disabled={payingOrderId === order.id}
            onClick={() => onPayClick(order)}
            className="flex-1 bg-brand-primary text-white hover:bg-brand-primary-hover sm:flex-initial sm:px-5"
            leftIcon={<CreditCard className="h-4 w-4" aria-hidden="true" />}
          >
            {payingOrderId === order.id ? "Opening Payment..." : "Complete Payment"}
          </Button>
        )}

        <Link href={detailHref} className="flex-1 sm:flex-initial">
          <Button
            size="sm"
            variant="outline"
            fullWidth
            leftIcon={<Eye className="h-4 w-4" aria-hidden="true" />}
          >
            View Details
          </Button>
        </Link>

        {showCancelAction && (
          <Button
            size="sm"
            variant="outline"
            onClick={() => onCancelClick(order)}
            className="flex-1 border-[var(--status-danger-bg)] text-danger hover:bg-[var(--status-danger-bg)]/60 sm:flex-initial"
            leftIcon={<Trash2 className="h-4 w-4" aria-hidden="true" />}
          >
            Cancel Order
          </Button>
        )}

        {showReturnAction && (
          <Link href="/customer/returns" className="flex-1 sm:flex-initial">
            <Button
              size="sm"
              variant="outline"
              fullWidth
              leftIcon={<RotateCcw className="h-4 w-4" aria-hidden="true" />}
            >
              Request Return
            </Button>
          </Link>
        )}

        {order.events.length > 0 && (
          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            className="inline-flex items-center justify-center gap-1 rounded-lg px-2 py-1.5 text-xs font-semibold text-brand-primary hover:bg-brand-light-green/50 sm:ml-auto"
          >
            <span>{expanded ? "Hide Timeline" : "Tracking Timeline"}</span>
            {expanded ? (
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            ) : (
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            )}
          </button>
        )}
      </div>

      {/* Expandable Detailed Tracking Timeline */}
      {expanded && order.events.length > 0 && (
        <div className="mt-3.5 border-t border-border pt-3.5">
          <h4 className="mb-2.5 text-xs font-bold uppercase tracking-wide text-muted-foreground">
            Verified Tracking Events
          </h4>
          <ol className="relative ml-2.5 space-y-3 border-l-2 border-brand-light-green pl-4">
            {order.events.map((ev, i) => (
              <li key={ev.id} className="relative">
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute -left-[21px] top-1 h-2.5 w-2.5 rounded-full ring-2 ring-surface",
                    i === 0 ? "bg-brand-primary" : "bg-brand-primary/50"
                  )}
                />
                <div className="flex flex-wrap items-baseline justify-between gap-x-2">
                  <p className="text-xs font-semibold text-foreground">{ev.title}</p>
                  <time className="text-[11px] text-muted-foreground">
                    {formatCustomerDateTime(ev.timestamp)}
                  </time>
                </div>
                {ev.description && (
                  <p className="mt-0.5 text-xs text-muted-foreground">{ev.description}</p>
                )}
              </li>
            ))}
          </ol>
        </div>
      )}
    </article>
  );
}
