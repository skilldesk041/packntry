import { Check } from "lucide-react";
import { formatCustomerDateTime } from "@/components/customer/order-status";
import { cn } from "@/lib/utils";
import { COMPACT_TRACKING_STEPS, getCompactTrackingStepIndex } from "@/validations/tracking";

export function TrackingStepper({
  status,
  placedAt,
  shippedAt,
  deliveredAt,
}: {
  status: string;
  placedAt: Date | string;
  shippedAt?: Date | string | null;
  deliveredAt?: Date | string | null;
}) {
  const currentIdx = getCompactTrackingStepIndex(status);
  const isCancelled = status.toLowerCase() === "cancelled";

  if (isCancelled) {
    return (
      <div className="rounded-lg bg-[var(--status-danger-bg)]/50 px-3 py-2 text-xs font-medium text-[var(--status-danger-fg)]">
        This order was cancelled. No further shipment updates will be posted.
      </div>
    );
  }

  return (
    <div className="py-2" aria-label="Order tracking progress">
      <div className="grid grid-cols-4 items-start">
        {COMPACT_TRACKING_STEPS.map((step, idx) => {
          const isCompleted = currentIdx > idx;
          const isCurrent = currentIdx === idx;
          const timestamp =
            idx === 0 ? placedAt : idx === 2 ? shippedAt : idx === 3 ? deliveredAt : null;

          return (
            <div key={step.key} className="relative flex flex-col items-center text-center">
              {/* Connector line to the right */}
              {idx < COMPACT_TRACKING_STEPS.length - 1 && (
                <span
                  aria-hidden="true"
                  className={cn(
                    "absolute left-1/2 top-[11px] h-[2px] w-full",
                    currentIdx > idx ? "bg-brand-primary" : "bg-border"
                  )}
                />
              )}

              {/* Step Node */}
              <span
                className={cn(
                  "relative z-10 inline-flex h-6 w-6 items-center justify-center rounded-full border-2 transition-colors",
                  isCompleted && "border-brand-primary bg-brand-primary text-white",
                  isCurrent &&
                    "border-brand-primary bg-white text-brand-primary ring-4 ring-brand-primary/15",
                  !isCompleted && !isCurrent && "border-border bg-white text-muted-foreground"
                )}
              >
                {isCompleted ? (
                  <Check className="h-3.5 w-3.5" aria-hidden="true" />
                ) : isCurrent ? (
                  <span className="h-2.5 w-2.5 rounded-full bg-brand-primary" />
                ) : (
                  <span className="h-2 w-2 rounded-full bg-border" />
                )}
              </span>

              {/* Label */}
              <span
                className={cn(
                  "mt-1.5 px-0.5 text-[11px] leading-tight sm:text-xs",
                  isCurrent
                    ? "font-bold text-brand-primary"
                    : isCompleted
                      ? "font-semibold text-foreground"
                      : "font-medium text-muted-foreground"
                )}
              >
                {step.label}
              </span>

              {/* Only show real verified timestamps — never fabricate */}
              {timestamp && (isCompleted || isCurrent) && (
                <span className="mt-0.5 hidden px-0.5 text-[10px] leading-tight text-muted-foreground sm:block">
                  {formatCustomerDateTime(timestamp)}
                </span>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
