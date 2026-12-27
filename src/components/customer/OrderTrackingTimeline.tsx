import { Check, Circle, XCircle } from "lucide-react";
import type { CustomerOrderEventView } from "@/modules/commerce/customer-orders-service";
import { cn } from "@/lib/utils";

const COMPACT_STAGES = [
  { key: "placed", label: "Order Placed" },
  { key: "processing", label: "Processing" },
  { key: "shipped", label: "Shipped" },
  { key: "delivered", label: "Delivered" },
] as const;

function getCompactStageIndex(status: string): number {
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
    case "refund_processing":
    case "refunded":
      return 3;
    default:
      return -1;
  }
}

function formatShortDateTime(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  }).format(d);
}

function formatShortDate(iso: string | null | undefined): string {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return "";
  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
  }).format(d);
}

function findStageTimestamp(
  stageKey: (typeof COMPACT_STAGES)[number]["key"],
  events: CustomerOrderEventView[],
  createdAt: string
): string | null {
  if (stageKey === "placed") {
    const match = events.find((e) =>
      ["payment_pending", "placed", "confirmed"].includes(e.status.toLowerCase())
    );
    return match?.createdAt ?? createdAt;
  }
  if (stageKey === "processing") {
    const match = events.find((e) => ["processing", "packed"].includes(e.status.toLowerCase()));
    return match?.createdAt ?? null;
  }
  if (stageKey === "shipped") {
    const match = events.find((e) =>
      ["dispatched", "shipped", "out_for_delivery"].includes(e.status.toLowerCase())
    );
    return match?.createdAt ?? null;
  }
  const match = events.find((e) => e.status.toLowerCase() === "delivered");
  return match?.createdAt ?? null;
}

export function OrderTrackingTimeline({
  status,
  createdAt,
  events,
  variant = "compact",
}: {
  status: string;
  createdAt: string;
  events: CustomerOrderEventView[];
  variant?: "compact" | "detailed";
}) {
  const normalizedStatus = status.toLowerCase();
  const isCancelled = normalizedStatus === "cancelled" || normalizedStatus === "failed";
  const currentIndex = getCompactStageIndex(normalizedStatus);

  if (variant === "compact") {
    if (isCancelled) {
      const cancelEv = [...events]
        .reverse()
        .find((e) => e.status.toLowerCase() === normalizedStatus);
      return (
        <div className="flex items-center gap-2 rounded-lg border border-rose-200 bg-rose-50/70 px-3 py-2 text-xs text-rose-800">
          <XCircle className="h-4 w-4 shrink-0 text-rose-600" aria-hidden="true" />
          <span className="font-medium">
            {normalizedStatus === "failed" ? "Payment failed" : "Order cancelled"}
          </span>
          {cancelEv?.createdAt && (
            <span className="ml-auto text-[11px] text-rose-700/80">
              {formatShortDateTime(cancelEv.createdAt)}
            </span>
          )}
        </div>
      );
    }

    const fillPercent = currentIndex <= 0 ? 0 : Math.min(100, (currentIndex / 3) * 100);

    return (
      <div className="relative pt-1">
        {/* Track Line */}
        <div className="absolute left-[12.5%] right-[12.5%] top-[14px] h-[2px] bg-border">
          <div
            className="h-full bg-[#16a34a] transition-all duration-300"
            style={{ width: `${fillPercent}%` }}
          />
        </div>

        <ol className="relative grid grid-cols-4 gap-1">
          {COMPACT_STAGES.map((stage, idx) => {
            const isCompleted =
              idx < currentIndex || (idx === currentIndex && normalizedStatus === "delivered");
            const isCurrent = idx === currentIndex && normalizedStatus !== "delivered";
            const ts =
              isCompleted || isCurrent ? findStageTimestamp(stage.key, events, createdAt) : null;
            const formatted =
              stage.key === "delivered" && isCompleted
                ? formatShortDateTime(ts)
                : idx === 0 && isCurrent
                  ? formatShortDateTime(ts)
                  : formatShortDate(ts);

            return (
              <li key={stage.key} className="flex flex-col items-center text-center">
                <span
                  className={cn(
                    "relative z-10 inline-flex h-5 w-5 items-center justify-center rounded-full border-2 bg-surface",
                    isCompleted && "border-[#16a34a] bg-[#16a34a] text-white",
                    isCurrent && "border-[#16a34a] text-[#16a34a]",
                    !isCompleted && !isCurrent && "border-slate-300 text-slate-300"
                  )}
                >
                  {isCompleted ? (
                    <Check className="h-3 w-3 stroke-[3]" aria-hidden="true" />
                  ) : isCurrent ? (
                    <span className="h-2 w-2 rounded-full bg-[#16a34a]" />
                  ) : (
                    <Circle
                      className="h-2 w-2 fill-transparent text-transparent"
                      aria-hidden="true"
                    />
                  )}
                </span>
                <span
                  className={cn(
                    "mt-1.5 text-[10px] leading-tight sm:text-[11px]",
                    isCompleted || isCurrent
                      ? "font-semibold text-foreground"
                      : "font-medium text-muted-foreground"
                  )}
                >
                  {stage.label}
                </span>
                {formatted && (
                  <span className="mt-0.5 text-[10px] leading-tight text-muted-foreground">
                    {formatted}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>
    );
  }

  // Detailed vertical event timeline for /customer/orders/[orderId]
  if (events.length === 0) {
    return (
      <div className="rounded-xl border border-border bg-muted-surface/40 px-4 py-3 text-xs text-muted-foreground">
        Order placed on {formatShortDateTime(createdAt)}. Fulfillment updates will appear here as
        your order progresses.
      </div>
    );
  }

  const orderedEvents = [...events].reverse();
  return (
    <ol className="relative space-y-4 border-l-2 border-border pl-5">
      {orderedEvents.map((ev, idx) => {
        const isLatest = idx === 0;
        const evCancelled = ev.status === "cancelled" || ev.status === "failed";
        return (
          <li key={ev.id} className="relative">
            <span
              className={cn(
                "absolute -left-[27px] top-0.5 inline-flex h-4 w-4 items-center justify-center rounded-full border-2 bg-surface",
                evCancelled
                  ? "border-rose-500 bg-rose-500 text-white"
                  : isLatest
                    ? "border-[#16a34a] bg-[#16a34a] text-white"
                    : "border-emerald-400 text-emerald-500"
              )}
            >
              {evCancelled ? (
                <XCircle className="h-2.5 w-2.5" aria-hidden="true" />
              ) : (
                <Check className="h-2.5 w-2.5 stroke-[3]" aria-hidden="true" />
              )}
            </span>
            <div className="space-y-0.5">
              <p className="text-sm font-semibold text-foreground">{ev.title}</p>
              {ev.description && <p className="text-xs text-muted-foreground">{ev.description}</p>}
              <p className="text-[11px] text-muted-foreground">
                {formatShortDateTime(ev.createdAt)}
              </p>
            </div>
          </li>
        );
      })}
    </ol>
  );
}
