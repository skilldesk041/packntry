import { StatusBadge, type StatusVariant } from "@/components/ui/StatusBadge";

const MAP: Record<string, StatusVariant> = {
  active: "active",
  approved: "approved",
  converted: "completed",
  completed: "completed",
  inactive: "inactive",
  archived: "inactive",
  draft: "pending",
  pending: "pending",
  pending_review: "pending",
  new: "pending",
  in_progress: "processing",
  in_review: "processing",
  contacted: "processing",
  qualified: "processing",
  requirement_confirmed: "processing",
  pricing_discussion: "processing",
  negotiation: "processing",
  rescheduled: "processing",
  under_review: "processing",
  on_hold: "overdue",
  overdue: "overdue",
  high: "overdue",
  urgent: "failed",
  blocked: "failed",
  rejected: "rejected",
  lost: "rejected",
  cancelled: "cancelled",
  low: "inactive",
  medium: "pending",
};

export function CrmStatusPill({ status }: { status: string }) {
  const variant = MAP[status] ?? "pending";
  return <StatusBadge status={variant} label={status.replaceAll("_", " ")} />;
}
