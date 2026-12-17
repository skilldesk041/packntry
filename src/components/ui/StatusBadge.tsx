import { cn } from "@/lib/utils";

export type StatusVariant =
  | "active"
  | "inactive"
  | "pending"
  | "approved"
  | "rejected"
  | "completed"
  | "cancelled"
  | "processing"
  | "failed"
  | "paid"
  | "unpaid"
  | "overdue";

const STATUS_STYLES: Record<StatusVariant, { bg: string; fg: string; dot: string; label: string }> =
  {
    active: {
      bg: "bg-[var(--status-success-bg)]",
      fg: "text-[var(--status-success-fg)]",
      dot: "bg-[var(--status-success-fg)]",
      label: "Active",
    },
    approved: {
      bg: "bg-[var(--status-success-bg)]",
      fg: "text-[var(--status-success-fg)]",
      dot: "bg-[var(--status-success-fg)]",
      label: "Approved",
    },
    completed: {
      bg: "bg-[var(--status-success-bg)]",
      fg: "text-[var(--status-success-fg)]",
      dot: "bg-[var(--status-success-fg)]",
      label: "Completed",
    },
    paid: {
      bg: "bg-[var(--status-success-bg)]",
      fg: "text-[var(--status-success-fg)]",
      dot: "bg-[var(--status-success-fg)]",
      label: "Paid",
    },
    pending: {
      bg: "bg-[var(--status-warning-bg)]",
      fg: "text-[var(--status-warning-fg)]",
      dot: "bg-[var(--status-warning-fg)]",
      label: "Pending",
    },
    unpaid: {
      bg: "bg-[var(--status-warning-bg)]",
      fg: "text-[var(--status-warning-fg)]",
      dot: "bg-[var(--status-warning-fg)]",
      label: "Unpaid",
    },
    processing: {
      bg: "bg-[var(--status-info-bg)]",
      fg: "text-[var(--status-info-fg)]",
      dot: "bg-[var(--status-info-fg)]",
      label: "Processing",
    },
    rejected: {
      bg: "bg-[var(--status-danger-bg)]",
      fg: "text-[var(--status-danger-fg)]",
      dot: "bg-[var(--status-danger-fg)]",
      label: "Rejected",
    },
    failed: {
      bg: "bg-[var(--status-danger-bg)]",
      fg: "text-[var(--status-danger-fg)]",
      dot: "bg-[var(--status-danger-fg)]",
      label: "Failed",
    },
    overdue: {
      bg: "bg-[var(--status-danger-bg)]",
      fg: "text-[var(--status-danger-fg)]",
      dot: "bg-[var(--status-danger-fg)]",
      label: "Overdue",
    },
    inactive: {
      bg: "bg-[var(--status-neutral-bg)]",
      fg: "text-[var(--status-neutral-fg)]",
      dot: "bg-[var(--status-neutral-fg)]",
      label: "Inactive",
    },
    cancelled: {
      bg: "bg-[var(--status-neutral-bg)]",
      fg: "text-[var(--status-neutral-fg)]",
      dot: "bg-[var(--status-neutral-fg)]",
      label: "Cancelled",
    },
  };

export interface StatusBadgeProps {
  status: StatusVariant;
  label?: string;
  className?: string;
}

export function StatusBadge({ status, label, className }: StatusBadgeProps) {
  const style = STATUS_STYLES[status];
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium",
        style.bg,
        style.fg,
        className
      )}
    >
      <span className={cn("h-1.5 w-1.5 rounded-full", style.dot)} aria-hidden="true" />
      <span>{label ?? style.label}</span>
    </span>
  );
}
