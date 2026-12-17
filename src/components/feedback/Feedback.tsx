import { AlertCircle, CheckCircle2, Info, Loader2, ShieldAlert, TriangleAlert } from "lucide-react";
import type { ReactNode } from "react";
import { cn } from "@/lib/utils";

export type AlertVariant = "info" | "success" | "warning" | "error";

const ALERT_STYLES: Record<AlertVariant, { container: string; icon: ReactNode }> = {
  info: {
    container: "border-info/30 bg-[var(--status-info-bg)] text-[var(--status-info-fg)]",
    icon: <Info className="h-4 w-4 shrink-0" aria-hidden="true" />,
  },
  success: {
    container: "border-success/30 bg-[var(--status-success-bg)] text-[var(--status-success-fg)]",
    icon: <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />,
  },
  warning: {
    container: "border-warning/30 bg-[var(--status-warning-bg)] text-[var(--status-warning-fg)]",
    icon: <TriangleAlert className="h-4 w-4 shrink-0" aria-hidden="true" />,
  },
  error: {
    container: "border-danger/30 bg-[var(--status-danger-bg)] text-[var(--status-danger-fg)]",
    icon: <AlertCircle className="h-4 w-4 shrink-0" aria-hidden="true" />,
  },
};

export function InlineAlert({
  variant = "info",
  title,
  children,
  className,
}: {
  variant?: AlertVariant;
  title?: string;
  children: ReactNode;
  className?: string;
}) {
  const style = ALERT_STYLES[variant];
  return (
    <div
      role={variant === "error" ? "alert" : "status"}
      className={cn(
        "flex items-start gap-3 rounded-[var(--radius-md)] border px-4 py-3 text-sm",
        style.container,
        className
      )}
    >
      <span className="mt-0.5">{style.icon}</span>
      <div>
        {title && <p className="font-semibold">{title}</p>}
        <div>{children}</div>
      </div>
    </div>
  );
}

export function Spinner({ label = "Loading", className }: { label?: string; className?: string }) {
  return (
    <span
      role="status"
      aria-label={label}
      className="inline-flex items-center gap-2 text-sm text-muted-foreground"
    >
      <Loader2 className={cn("h-4 w-4 animate-spin", className)} aria-hidden="true" />
      <span className="sr-only">{label}</span>
    </span>
  );
}

export function Skeleton({ className }: { className?: string }) {
  return (
    <div className={cn("animate-pulse rounded-[var(--radius-md)] bg-muted-surface", className)} />
  );
}

export function EmptyState({
  title,
  description,
  action,
  icon,
}: {
  title: string;
  description: string;
  action?: ReactNode;
  icon?: ReactNode;
}) {
  return (
    <div className="flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-dashed border-border bg-surface px-6 py-12 text-center">
      {icon && <div className="mb-3 text-muted-foreground">{icon}</div>}
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function ErrorState({
  title = "Unable to load data",
  description = "An unexpected error occurred. Please try again.",
  action,
}: {
  title?: string;
  description?: string;
  action?: ReactNode;
}) {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-[var(--radius-lg)] border border-danger/30 bg-surface px-6 py-12 text-center"
    >
      <ShieldAlert className="mb-3 h-6 w-6 text-danger" aria-hidden="true" />
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}
