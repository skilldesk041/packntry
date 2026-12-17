import type { HTMLAttributes, ReactNode } from "react";
import { cn } from "@/lib/utils";

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "rounded-[var(--radius-lg)] border border-border bg-surface text-foreground shadow-sm",
        className
      )}
      {...props}
    />
  );
}

export function CardHeader({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn("flex flex-col gap-1 border-b border-border px-6 py-4", className)}
      {...props}
    />
  );
}

export function CardTitle({ className, ...props }: HTMLAttributes<HTMLHeadingElement>) {
  return <h3 className={cn("text-base font-semibold text-foreground", className)} {...props} />;
}

export function CardDescription({ className, ...props }: HTMLAttributes<HTMLParagraphElement>) {
  return <p className={cn("text-sm text-muted-foreground", className)} {...props} />;
}

export function CardContent({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn("px-6 py-4", className)} {...props} />;
}

export function CardFooter({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cn(
        "flex items-center justify-between border-t border-border px-6 py-3",
        className
      )}
      {...props}
    />
  );
}

export interface StatCardProps {
  label: string;
  value?: string | number | null;
  supportingText?: string;
  icon?: ReactNode;
  loading?: boolean;
  unavailable?: boolean;
  className?: string;
}

/**
 * Displays a real supplied metric. Never fabricates values or growth percentages.
 */
export function StatCard({
  label,
  value,
  supportingText,
  icon,
  loading = false,
  unavailable = false,
  className,
}: StatCardProps) {
  return (
    <Card className={cn("p-5", className)}>
      <div className="flex items-start justify-between gap-3">
        <span className="text-xs font-medium uppercase tracking-wide text-muted-foreground">
          {label}
        </span>
        {icon && <span className="text-muted-foreground">{icon}</span>}
      </div>
      <div className="mt-2">
        {loading ? (
          <div className="h-7 w-24 animate-pulse rounded bg-muted-surface" aria-label="Loading" />
        ) : unavailable ? (
          <span className="text-sm font-medium text-muted-foreground">Unavailable</span>
        ) : (
          <span className="tabular-nums text-2xl font-bold text-foreground">{value ?? "—"}</span>
        )}
      </div>
      {supportingText && <p className="mt-1 text-xs text-muted-foreground">{supportingText}</p>}
    </Card>
  );
}
