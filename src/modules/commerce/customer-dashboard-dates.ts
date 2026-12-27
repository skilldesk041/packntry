import type { DashboardPeriod } from "@/validations/customer";

export interface ResolvedDateRange {
  period: DashboardPeriod;
  startDate: Date | null;
  endDate: Date | null;
  label: string;
}

export const PERIOD_OPTIONS: Array<{ value: DashboardPeriod; label: string }> = [
  { value: "7d", label: "Last 7 Days" },
  { value: "30d", label: "Last 30 Days" },
  { value: "90d", label: "Last 90 Days" },
  { value: "year", label: "This Year" },
  { value: "all", label: "All Time" },
  { value: "custom", label: "Custom Range" },
];

export function resolveDashboardDateRange(
  period: DashboardPeriod,
  fromStr?: string,
  toStr?: string,
  now: Date = new Date()
): ResolvedDateRange {
  if (period === "all") {
    return { period, startDate: null, endDate: null, label: "All Time" };
  }

  if (period === "custom") {
    const start = fromStr ? new Date(`${fromStr}T00:00:00.000Z`) : null;
    const end = toStr ? new Date(`${toStr}T23:59:59.999Z`) : null;
    const validStart = start && !Number.isNaN(start.getTime()) ? start : null;
    const validEnd = end && !Number.isNaN(end.getTime()) ? end : null;
    if (validStart && validEnd && validStart > validEnd) {
      return {
        period,
        startDate: validEnd,
        endDate: validStart,
        label: "Custom Range",
      };
    }
    return {
      period,
      startDate: validStart,
      endDate: validEnd,
      label: "Custom Range",
    };
  }

  if (period === "year") {
    const start = new Date(Date.UTC(now.getUTCFullYear(), 0, 1, 0, 0, 0, 0));
    return { period, startDate: start, endDate: null, label: "This Year" };
  }

  const days = period === "7d" ? 7 : period === "90d" ? 90 : 30;
  const start = new Date(now.getTime() - days * 24 * 60 * 60 * 1000);
  const label =
    period === "7d" ? "Last 7 Days" : period === "90d" ? "Last 90 Days" : "Last 30 Days";

  return { period, startDate: start, endDate: null, label };
}
