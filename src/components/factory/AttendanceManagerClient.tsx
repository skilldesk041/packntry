"use client";

import {
  Activity,
  CalendarDays,
  CheckCircle2,
  Clock,
  CloudUpload,
  Cpu,
  Download,
  FileBarChart2,
  Fingerprint,
  History,
  Play,
  RefreshCw,
  Search,
  Settings2,
  ShieldAlert,
  SlidersHorizontal,
  UserCheck,
  UserMinus,
  Users,
  X,
  XCircle,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useMemo, useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/ui/Button";
import { Dialog } from "@/components/ui/Dialog";
import { cn } from "@/lib/utils";
import {
  BIOMETRIC_COMPATIBILITY_MATRIX,
  simulateAttendanceRule,
  type RuleSimulationOutput,
} from "@/modules/manufacturing/attendance-device-adapters";
import type {
  AttendanceDashboardData,
  AttendanceRegisterRow,
} from "@/modules/manufacturing/attendance-manager-service";

type TabId = "attendance" | "live" | "devices" | "rules" | "shifts" | "import" | "reports" | "logs";

const TABS: Array<{ id: TabId; label: string; icon: typeof CalendarDays }> = [
  { id: "attendance", label: "Attendance", icon: CalendarDays },
  { id: "live", label: "Live Monitor", icon: Activity },
  { id: "devices", label: "Device Manager", icon: Cpu },
  { id: "rules", label: "Attendance Rules", icon: SlidersHorizontal },
  { id: "shifts", label: "Shifts & Timing", icon: Clock },
  { id: "import", label: "Import / Sync", icon: CloudUpload },
  { id: "reports", label: "Reports", icon: FileBarChart2 },
  { id: "logs", label: "Logs & History", icon: History },
];

const STATUS_BADGES: Record<string, { label: string; dot: string; className: string }> = {
  present: {
    label: "Present",
    dot: "bg-emerald-600",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  absent: {
    label: "Absent",
    dot: "bg-rose-600",
    className: "bg-rose-50 text-rose-700 border-rose-200",
  },
  half_day: {
    label: "Half Day",
    dot: "bg-purple-600",
    className: "bg-purple-50 text-purple-700 border-purple-200",
  },
  paid_leave: {
    label: "Paid Leave",
    dot: "bg-sky-600",
    className: "bg-sky-50 text-sky-700 border-sky-200",
  },
  unpaid_leave: {
    label: "Unpaid Leave",
    dot: "bg-sky-600",
    className: "bg-sky-50 text-sky-700 border-sky-200",
  },
  weekly_off: {
    label: "Weekly Off",
    dot: "bg-slate-500",
    className: "bg-slate-100 text-slate-700 border-slate-200",
  },
  holiday: {
    label: "Holiday",
    dot: "bg-amber-600",
    className: "bg-amber-50 text-amber-700 border-amber-200",
  },
  not_marked: {
    label: "Not Marked",
    dot: "bg-slate-400",
    className: "bg-slate-50 text-slate-600 border-slate-200",
  },
};

function formatTime(iso: string | null): string {
  if (!iso) return "--";
  try {
    return new Date(iso).toLocaleTimeString("en-IN", {
      hour: "2-digit",
      minute: "2-digit",
      hour12: true,
    });
  } catch {
    return "--";
  }
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0]![0] ?? ""}${parts[1]![0] ?? ""}`.toUpperCase();
  return name.slice(0, 2).toUpperCase();
}

export function AttendanceManagerClient({ data }: { data: AttendanceDashboardData }) {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<TabId>("attendance");
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [shiftFilter, setShiftFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  // Manual attendance dialog state
  const [markModalOpen, setMarkModalOpen] = useState(false);
  const [markEmpId, setMarkEmpId] = useState(data.register[0]?.employeeId ?? "");
  const [markStatus, setMarkStatus] = useState("present");
  const [markHours, setMarkHours] = useState("8");
  const [markOt, setMarkOt] = useState("0");
  const [markLate, setMarkLate] = useState("0");
  const [markRemarks, setMarkRemarks] = useState("");

  // Rule simulator state (pure preview, zero DB writes)
  const [simShiftStart, setSimShiftStart] = useState("09:00");
  const [simShiftEnd, setSimShiftEnd] = useState("18:00");
  const [simBreak, setSimBreak] = useState("30");
  const [simGrace, setSimGrace] = useState(String(data.rules.gracePeriodMinutes));
  const [simCheckIn, setSimCheckIn] = useState("09:12");
  const [simCheckOut, setSimCheckOut] = useState("18:20");
  const [simResult, setSimResult] = useState<RuleSimulationOutput | null>(null);

  // CSV Import state
  const [csvRows, setCsvRows] = useState<
    Array<{
      employeeCode: string;
      workDate: string;
      status?: string;
      workingHours?: number;
      overtimeHours?: number;
      lateMinutes?: number;
      remarks?: string;
    }>
  >([]);
  const [csvFileName, setCsvFileName] = useState<string>("");
  const [importSummary, setImportSummary] = useState<{
    totalRows: number;
    imported: number;
    duplicates: number;
    unmapped: string[];
  } | null>(null);

  const filteredRegister = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.register.filter((row) => {
      if (
        q &&
        !row.fullName.toLowerCase().includes(q) &&
        !row.employeeCode.toLowerCase().includes(q)
      ) {
        return false;
      }
      if (deptFilter && row.departmentId !== deptFilter) return false;
      if (shiftFilter && row.shiftId !== shiftFilter) return false;
      if (statusFilter === "late") return row.lateMinutes > 0;
      if (statusFilter === "leave") {
        return row.status === "paid_leave" || row.status === "unpaid_leave";
      }
      if (statusFilter && row.status !== statusFilter) return false;
      return true;
    });
  }, [data.register, deptFilter, search, shiftFilter, statusFilter]);

  function openMarkForEmployee(row?: AttendanceRegisterRow) {
    setMarkEmpId(row?.employeeId ?? data.register[0]?.employeeId ?? "");
    setMarkStatus(row?.status && row.status !== "not_marked" ? row.status : "present");
    setMarkHours(row?.workingHours && Number(row.workingHours) > 0 ? row.workingHours : "8");
    setMarkOt(row?.overtimeHours ?? "0");
    setMarkLate(String(row?.lateMinutes ?? 0));
    setMarkRemarks(row?.remarks ?? "");
    setMarkModalOpen(true);
  }

  async function handleSaveManualAttendance(e: FormEvent) {
    e.preventDefault();
    if (!markEmpId) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/factory/hr/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workDate: data.selectedDate,
          entries: [
            {
              employeeId: markEmpId,
              status: markStatus,
              workingHours: Number(markHours) || 0,
              overtimeHours: Number(markOt) || 0,
              lateMinutes: Number(markLate) || 0,
              remarks: markRemarks.trim() || undefined,
            },
          ],
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      if (!res.ok) throw new Error(json.error?.message || `Failed (${res.status})`);
      setMessage("Attendance saved to database.");
      setMarkModalOpen(false);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save attendance.");
    } finally {
      setBusy(false);
    }
  }

  async function handleBulkMarkAllPresent() {
    if (data.register.length === 0) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/factory/hr/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          workDate: data.selectedDate,
          entries: data.register.map((emp) => ({
            employeeId: emp.employeeId,
            status: "present",
            workingHours: 8,
            overtimeHours: 0,
            lateMinutes: 0,
          })),
        }),
      });
      const json = (await res.json().catch(() => ({}))) as { error?: { message?: string } };
      if (!res.ok) throw new Error(json.error?.message || `Failed (${res.status})`);
      setMessage(`Marked ${data.register.length} employee(s) present for ${data.selectedDate}.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Bulk update failed.");
    } finally {
      setBusy(false);
    }
  }

  function handleCsvFileSelected(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setCsvFileName(file.name);
    setImportSummary(null);
    setError(null);
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? "");
      const lines = text
        .replace(/\r\n/g, "\n")
        .split("\n")
        .map((l) => l.trim())
        .filter(Boolean);
      if (lines.length < 2) {
        setError("CSV file must include a header row and at least one attendance row.");
        setCsvRows([]);
        return;
      }
      const headers = lines[0]!.split(",").map((h) => h.trim().toLowerCase());
      const codeIdx = headers.indexOf("employeecode");
      const dateIdx = headers.indexOf("workdate");
      const statusIdx = headers.indexOf("status");
      const hrsIdx = headers.indexOf("workinghours");
      const otIdx = headers.indexOf("overtimehours");
      const lateIdx = headers.indexOf("lateminutes");
      const remIdx = headers.indexOf("remarks");

      if (codeIdx === -1 || dateIdx === -1) {
        setError("CSV must contain 'employeeCode' and 'workDate' columns.");
        setCsvRows([]);
        return;
      }

      const parsed = lines.slice(1).map((line) => {
        const cols = line.split(",").map((c) => c.trim().replace(/^"|"$/g, ""));
        return {
          employeeCode: cols[codeIdx] ?? "",
          workDate: cols[dateIdx] ?? "",
          status: statusIdx >= 0 && cols[statusIdx] ? cols[statusIdx] : "present",
          workingHours: hrsIdx >= 0 && cols[hrsIdx] ? Number(cols[hrsIdx]) : 8,
          overtimeHours: otIdx >= 0 && cols[otIdx] ? Number(cols[otIdx]) : 0,
          lateMinutes: lateIdx >= 0 && cols[lateIdx] ? Number(cols[lateIdx]) : 0,
          remarks: remIdx >= 0 ? cols[remIdx] : undefined,
        };
      });

      setCsvRows(parsed.filter((r) => r.employeeCode && r.workDate));
    };
    reader.readAsText(file);
  }

  async function handleConfirmImport() {
    if (csvRows.length === 0) return;
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/factory/attendance/import", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ source: "csv_import", rows: csvRows }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        data?: { totalRows: number; imported: number; duplicates: number; unmapped: string[] };
        error?: { message?: string };
      };
      if (!res.ok) throw new Error(json.error?.message || `Import failed (${res.status})`);
      if (json.data) {
        setImportSummary(json.data);
        setMessage(`Imported ${json.data.imported} record(s) into PostgreSQL.`);
      }
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "CSV import failed.");
    } finally {
      setBusy(false);
    }
  }

  function handleExportCsv() {
    const link = document.createElement("a");
    link.href = `/api/factory/attendance/export?date=${encodeURIComponent(data.selectedDate)}&month=${encodeURIComponent(data.selectedMonth)}`;
    link.setAttribute("download", "");
    document.body.appendChild(link);
    link.click();
    link.remove();
  }

  function handleRunSimulator(e: FormEvent) {
    e.preventDefault();
    setSimResult(
      simulateAttendanceRule({
        shiftStart: simShiftStart,
        shiftEnd: simShiftEnd,
        breakMinutes: Number(simBreak) || 0,
        graceMinutes: Number(simGrace) || 0,
        halfDayThresholdHours: 4,
        fullDayHours: 8,
        checkIn: simCheckIn,
        checkOut: simCheckOut,
      })
    );
  }

  const maxDayTotal = Math.max(
    1,
    ...data.monthlySeries.map((d) => d.present + d.absent + d.halfDay + d.leave)
  );

  const s = data.summary;

  return (
    <div className="space-y-4">
      {/* Header Row */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#075532]">
            <CalendarDays className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-xl font-bold tracking-tight text-foreground sm:text-2xl">
              Attendance Manager
            </h1>
            <p className="text-xs text-muted-foreground">
              Real-time database records · Device import · Rules · Reports
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            aria-label="Select attendance date"
            value={data.selectedDate}
            onChange={(e) =>
              router.push(
                `/factory/attendance?date=${encodeURIComponent(e.target.value)}&month=${encodeURIComponent(e.target.value.slice(0, 7))}`
              )
            }
            className="h-9 rounded-lg border border-border bg-white px-2.5 text-xs font-medium text-foreground focus:border-[#075532] focus:outline-none"
          />
          <Button
            type="button"
            size="sm"
            onClick={() => openMarkForEmployee()}
            className="bg-[#075532] hover:bg-[#043B25]"
          >
            + Mark Attendance
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => setActiveTab("import")}
            className="gap-1.5"
          >
            <CloudUpload className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Import CSV</span>
          </Button>
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={handleExportCsv}
            className="gap-1.5"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export</span>
          </Button>
        </div>
      </div>

      {/* Internal Navigation Tabs */}
      <div className="flex items-center gap-1.5 overflow-x-auto pb-1 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg border px-3 text-xs font-semibold whitespace-nowrap transition-colors",
                active
                  ? "border-[#075532] bg-[#075532] text-white"
                  : "border-border bg-white text-muted-foreground hover:border-[#075532]/50 hover:text-foreground"
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Feedback Alerts */}
      {message && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-sm text-emerald-800">
          <span>{message}</span>
          <button type="button" onClick={() => setMessage(null)} aria-label="Dismiss">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}
      {error && (
        <div className="flex items-center justify-between rounded-lg border border-rose-200 bg-rose-50 px-4 py-2.5 text-sm text-rose-700">
          <span>{error}</span>
          <button type="button" onClick={() => setError(null)} aria-label="Dismiss">
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {/* Main Content Split Grid */}
      {activeTab === "attendance" && (
        <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
          {/* Left 9 Columns */}
          <div className="space-y-4 xl:col-span-9">
            {/* Summary KPI Cards (Clickable to filter register) */}
            <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
              {[
                {
                  label: "Total Employees",
                  val: s.totalScheduled,
                  filter: "",
                  icon: Users,
                  bg: "bg-emerald-50 text-emerald-700",
                },
                {
                  label: "Present",
                  val: s.present,
                  filter: "present",
                  icon: CheckCircle2,
                  bg: "bg-emerald-50 text-emerald-700",
                },
                {
                  label: "Absent",
                  val: s.absent,
                  filter: "absent",
                  icon: XCircle,
                  bg: "bg-rose-50 text-rose-600",
                },
                {
                  label: "Late",
                  val: s.late,
                  filter: "late",
                  icon: Clock,
                  bg: "bg-amber-50 text-amber-600",
                },
                {
                  label: "Half Day",
                  val: s.halfDay,
                  filter: "half_day",
                  icon: UserMinus,
                  bg: "bg-purple-50 text-purple-600",
                },
                {
                  label: "On Leave",
                  val: s.onLeave,
                  filter: "leave",
                  icon: UserCheck,
                  bg: "bg-sky-50 text-sky-600",
                },
                {
                  label: "Holiday",
                  val: s.holiday,
                  filter: "holiday",
                  icon: CalendarDays,
                  bg: "bg-amber-50 text-amber-600",
                },
              ].map((card) => {
                const Icon = card.icon;
                return (
                  <button
                    key={card.label}
                    type="button"
                    onClick={() => setStatusFilter(card.filter)}
                    className={cn(
                      "flex flex-col items-start rounded-xl border bg-white p-3 text-left shadow-xs transition-colors hover:border-[#075532]",
                      statusFilter === card.filter && card.filter !== ""
                        ? "border-[#075532] ring-1 ring-[#075532]/20"
                        : "border-border"
                    )}
                  >
                    <span
                      className={cn(
                        "inline-flex h-8 w-8 items-center justify-center rounded-lg",
                        card.bg
                      )}
                    >
                      <Icon className="h-4 w-4" aria-hidden="true" />
                    </span>
                    <span className="mt-2 text-[11px] font-medium text-muted-foreground">
                      {card.label}
                    </span>
                    <span className="text-xl font-extrabold tabular-nums text-foreground">
                      {card.val}
                    </span>
                  </button>
                );
              })}
            </div>

            {/* Monthly Overview Chart + Today's Shift Quick View */}
            <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
              <section className="rounded-xl border border-border bg-white p-4 shadow-xs lg:col-span-7">
                <div className="flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-foreground">
                      Attendance Overview ({data.selectedMonth})
                    </h2>
                    <p className="text-[11px] text-muted-foreground">
                      Calculated strictly from PostgreSQL attendance records
                    </p>
                  </div>
                  <span className="rounded-full bg-[#E8F5EC] px-2.5 py-0.5 text-xs font-bold text-[#075532]">
                    {s.attendancePct}% today
                  </span>
                </div>

                {data.monthlySeries.every(
                  (d) => d.present + d.absent + d.halfDay + d.leave === 0
                ) ? (
                  <div className="mt-4 flex h-36 items-center justify-center rounded-lg border border-dashed border-border bg-[#F8FAF8] px-4 text-center text-xs text-muted-foreground">
                    No attendance records marked yet for {data.selectedMonth}. Mark or import
                    attendance to populate this chart.
                  </div>
                ) : (
                  <div className="mt-4 flex h-36 items-end gap-1 overflow-x-auto pb-1">
                    {data.monthlySeries.map((pt) => {
                      const pH = Math.round((pt.present / maxDayTotal) * 100);
                      const aH = Math.round((pt.absent / maxDayTotal) * 100);
                      const lH = Math.round(((pt.leave + pt.halfDay) / maxDayTotal) * 100);
                      return (
                        <div
                          key={pt.date}
                          title={`${pt.date}: P ${pt.present}, A ${pt.absent}, L/HD ${pt.leave + pt.halfDay}`}
                          className="flex h-full min-w-[10px] flex-1 flex-col items-center justify-end gap-1"
                        >
                          <div className="flex w-full flex-col-reverse overflow-hidden rounded-t-xs bg-[#F1F5F9]">
                            {pH > 0 && (
                              <div
                                className="w-full bg-emerald-600"
                                style={{ height: `${pH}px` }}
                              />
                            )}
                            {lH > 0 && (
                              <div className="w-full bg-amber-500" style={{ height: `${lH}px` }} />
                            )}
                            {aH > 0 && (
                              <div className="w-full bg-rose-500" style={{ height: `${aH}px` }} />
                            )}
                          </div>
                          <span className="text-[9px] tabular-nums text-muted-foreground">
                            {pt.day}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <section className="rounded-xl border border-border bg-white p-4 shadow-xs lg:col-span-5">
                <div className="flex items-center justify-between">
                  <h2 className="text-sm font-bold text-foreground">
                    Today&apos;s Shift Quick View
                  </h2>
                  <button
                    type="button"
                    onClick={() => setActiveTab("shifts")}
                    className="text-xs font-semibold text-[#075532] hover:underline"
                  >
                    Manage Shifts →
                  </button>
                </div>

                {data.shifts.length === 0 ? (
                  <p className="mt-4 text-xs text-muted-foreground">
                    No active shifts configured yet. Add shifts inside{" "}
                    <Link
                      href="/factory/manufacturing/shifts"
                      className="font-semibold text-[#075532] underline"
                    >
                      Shifts
                    </Link>
                    .
                  </p>
                ) : (
                  <ul className="mt-3 space-y-2.5">
                    {data.shifts.slice(0, 4).map((sh) => (
                      <li
                        key={sh.id}
                        className="flex items-center justify-between rounded-lg border border-border bg-[#F8FAF8] px-3 py-2 text-xs"
                      >
                        <div>
                          <p className="font-semibold text-foreground">{sh.name}</p>
                          <p className="text-[11px] text-muted-foreground">
                            {sh.startTime} – {sh.endTime}
                            {sh.isOvernight ? " (Overnight)" : ""}
                          </p>
                        </div>
                        <span className="rounded-md bg-white px-2 py-1 font-bold tabular-nums text-[#075532] shadow-xs">
                          {sh.presentCount}/{sh.assignedCount}
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            {/* Daily Attendance Register */}
            <section className="overflow-hidden rounded-xl border border-border bg-white shadow-xs">
              <div className="flex flex-col gap-2.5 border-b border-border p-4 sm:flex-row sm:items-center sm:justify-between">
                <h2 className="text-sm font-bold text-foreground">
                  Daily Attendance — {data.selectedDate}
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
                    <input
                      type="search"
                      placeholder="Search name or ID..."
                      value={search}
                      onChange={(e) => setSearch(e.target.value)}
                      className="h-8 w-44 rounded-md border border-border bg-background pl-8 pr-2 text-xs focus:border-[#075532] focus:outline-none"
                    />
                  </div>
                  <select
                    aria-label="Filter by department"
                    value={deptFilter}
                    onChange={(e) => setDeptFilter(e.target.value)}
                    className="h-8 rounded-md border border-border bg-white px-2 text-xs"
                  >
                    <option value="">All Departments</option>
                    {data.departments.map((d) => (
                      <option key={d.id} value={d.id}>
                        {d.name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter by shift"
                    value={shiftFilter}
                    onChange={(e) => setShiftFilter(e.target.value)}
                    className="h-8 rounded-md border border-border bg-white px-2 text-xs"
                  >
                    <option value="">All Shifts</option>
                    {data.shifts.map((sh) => (
                      <option key={sh.id} value={sh.id}>
                        {sh.name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Filter by status"
                    value={statusFilter}
                    onChange={(e) => setStatusFilter(e.target.value)}
                    className="h-8 rounded-md border border-border bg-white px-2 text-xs"
                  >
                    <option value="">All Status</option>
                    <option value="present">Present</option>
                    <option value="absent">Absent</option>
                    <option value="late">Late</option>
                    <option value="half_day">Half Day</option>
                    <option value="leave">On Leave</option>
                    <option value="not_marked">Not Marked</option>
                  </select>
                </div>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full min-w-[780px] border-collapse text-left text-xs">
                  <thead className="border-b border-border bg-[#F8FAF8] font-semibold uppercase tracking-wide text-muted-foreground">
                    <tr>
                      <th className="px-4 py-2.5">EMP ID</th>
                      <th className="px-3 py-2.5">Employee</th>
                      <th className="px-3 py-2.5">Department</th>
                      <th className="px-3 py-2.5">Shift</th>
                      <th className="px-3 py-2.5">Check In</th>
                      <th className="px-3 py-2.5">Check Out</th>
                      <th className="px-3 py-2.5">Work Hrs</th>
                      <th className="px-3 py-2.5">Status</th>
                      <th className="px-3 py-2.5 text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-border">
                    {filteredRegister.length === 0 ? (
                      <tr>
                        <td colSpan={9} className="px-4 py-10 text-center text-muted-foreground">
                          {data.register.length === 0
                            ? "No active factory employees found yet. Add employees in Team & Access → Employees."
                            : "No employees match your active filters."}
                        </td>
                      </tr>
                    ) : (
                      filteredRegister.map((row) => {
                        const badge = STATUS_BADGES[row.status] ?? STATUS_BADGES.not_marked!;
                        return (
                          <tr key={row.employeeId} className="hover:bg-[#F8FAF8]">
                            <td className="px-4 py-2.5 font-mono font-medium text-muted-foreground">
                              {row.employeeCode}
                            </td>
                            <td className="px-3 py-2.5">
                              <div className="flex items-center gap-2">
                                <span className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-[#E8F5EC] text-[10px] font-bold text-[#075532]">
                                  {getInitials(row.fullName)}
                                </span>
                                <span className="font-semibold text-foreground">
                                  {row.fullName}
                                </span>
                              </div>
                            </td>
                            <td className="px-3 py-2.5 text-muted-foreground">
                              {row.departmentName}
                            </td>
                            <td className="px-3 py-2.5 text-muted-foreground">{row.shiftName}</td>
                            <td className="px-3 py-2.5 tabular-nums">
                              {formatTime(row.checkInAt)}
                            </td>
                            <td className="px-3 py-2.5 tabular-nums">
                              {formatTime(row.checkOutAt)}
                            </td>
                            <td className="px-3 py-2.5 tabular-nums font-medium">
                              {Number(row.workingHours) > 0 ? `${row.workingHours}h` : "--"}
                            </td>
                            <td className="px-3 py-2.5">
                              <span
                                className={cn(
                                  "inline-flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-semibold",
                                  badge.className
                                )}
                              >
                                <span className={cn("h-1.5 w-1.5 rounded-full", badge.dot)} />
                                {badge.label}
                                {row.lateMinutes > 0 && ` (+${row.lateMinutes}m)`}
                              </span>
                            </td>
                            <td className="px-3 py-2.5 text-right">
                              <button
                                type="button"
                                onClick={() => openMarkForEmployee(row)}
                                className="rounded-md border border-border px-2.5 py-1 text-[11px] font-semibold text-[#075532] hover:border-[#075532] hover:bg-[#E8F5EC]"
                              >
                                Mark / Edit
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </div>

          {/* Right 3 Columns: Device Status, Rules Summary, Quick Actions */}
          <div className="space-y-4 xl:col-span-3">
            {/* Honest Biometric Device Card */}
            <section className="rounded-xl border border-border bg-white p-4 shadow-xs">
              <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                <Fingerprint className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                <span>Attendance Device</span>
              </div>
              <div className="mt-3 rounded-lg border border-dashed border-amber-300 bg-amber-50/60 p-3 text-xs">
                <p className="font-bold text-amber-900">No Biometric Machine Connected</p>
                <p className="mt-1 text-[11px] leading-relaxed text-amber-800">
                  Private LAN devices (ZKTeco, eSSL, Hikvision) require a local Packntry Windows
                  Connector. Use CSV File Import or Manual Attendance now.
                </p>
              </div>
              <div className="mt-3 grid grid-cols-2 gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => setActiveTab("import")}
                  className="bg-[#075532] text-xs hover:bg-[#043B25]"
                >
                  Import CSV
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="outline"
                  onClick={() => setActiveTab("devices")}
                  className="text-xs"
                >
                  Device Matrix
                </Button>
              </div>
            </section>

            {/* Attendance Rules Summary */}
            <section className="rounded-xl border border-border bg-white p-4 shadow-xs">
              <div className="flex items-center gap-2 text-sm font-bold text-foreground">
                <Settings2 className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                <span>Active Attendance Rules</span>
              </div>
              <ul className="mt-3 space-y-2 text-xs text-muted-foreground">
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#075532]" />
                  <span>Grace Period: {data.rules.gracePeriodMinutes} min</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#075532]" />
                  <span>Overtime Multiplier: {data.rules.overtimeMultiplier}×</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#075532]" />
                  <span className="capitalize">Weekly Off: {data.rules.weeklyOffDay}</span>
                </li>
                <li className="flex items-center gap-2">
                  <CheckCircle2 className="h-3.5 w-3.5 text-[#075532]" />
                  <span>Proration Days: {data.rules.prorationDivisorDays}</span>
                </li>
              </ul>
              <button
                type="button"
                onClick={() => setActiveTab("rules")}
                className="mt-3 text-xs font-semibold text-[#075532] hover:underline"
              >
                Test &amp; View Rules →
              </button>
            </section>

            {/* Quick Actions */}
            <section className="rounded-xl border border-border bg-white p-4 shadow-xs">
              <h2 className="text-sm font-bold text-foreground">Quick Actions</h2>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <button
                  type="button"
                  disabled={busy || data.register.length === 0}
                  onClick={handleBulkMarkAllPresent}
                  className="flex flex-col items-center gap-1 rounded-lg border border-border bg-[#F8FAF8] p-2.5 font-semibold text-foreground hover:border-[#075532] disabled:opacity-50"
                >
                  <CheckCircle2 className="h-4 w-4 text-[#075532]" />
                  <span>Mark All Present</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveTab("import")}
                  className="flex flex-col items-center gap-1 rounded-lg border border-border bg-[#F8FAF8] p-2.5 font-semibold text-foreground hover:border-[#075532]"
                >
                  <CloudUpload className="h-4 w-4 text-[#075532]" />
                  <span>Import Logs</span>
                </button>
                <button
                  type="button"
                  onClick={() => openMarkForEmployee()}
                  className="flex flex-col items-center gap-1 rounded-lg border border-border bg-[#F8FAF8] p-2.5 font-semibold text-foreground hover:border-[#075532]"
                >
                  <CalendarDays className="h-4 w-4 text-[#075532]" />
                  <span>Manual Entry</span>
                </button>
                <button
                  type="button"
                  onClick={handleExportCsv}
                  className="flex flex-col items-center gap-1 rounded-lg border border-border bg-[#F8FAF8] p-2.5 font-semibold text-foreground hover:border-[#075532]"
                >
                  <FileBarChart2 className="h-4 w-4 text-[#075532]" />
                  <span>Export CSV</span>
                </button>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* Live Monitor Tab (Honest Empty State) */}
      {activeTab === "live" && (
        <section className="rounded-xl border border-border bg-white p-8 text-center shadow-xs">
          <Activity className="mx-auto h-10 w-10 text-muted-foreground/60" aria-hidden="true" />
          <h2 className="mt-3 text-base font-bold text-foreground">
            No Active Biometric Stream Connected
          </h2>
          <p className="mx-auto mt-1 max-w-md text-xs text-muted-foreground">
            Packntry never displays simulated fingerprint punches. Once a compatible local Windows
            Connector or cloud-push ADMS device is paired and authenticated, real-time punches will
            stream here.
          </p>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => router.refresh()}
            className="mt-4 gap-1.5"
          >
            <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Check Status</span>
          </Button>
        </section>
      )}

      {/* Device Manager & Verified Compatibility Matrix */}
      {activeTab === "devices" && (
        <section className="space-y-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
            <div className="flex items-start gap-2.5">
              <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
              <div>
                <p className="font-bold">Biometric Hardware Privacy &amp; Connectivity Notice</p>
                <p className="mt-1 leading-relaxed">
                  Cloud servers cannot directly open TCP sockets to private factory LAN devices
                  (e.g. 192.168.x.x). Fingerprint templates stay on the physical device; Packntry
                  imports employee codes, timestamps, and verification metadata via CSV or a future
                  outbound Windows Connector.
                </p>
              </div>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-border bg-white shadow-xs">
            <div className="border-b border-border px-4 py-3">
              <h2 className="text-sm font-bold text-foreground">
                Verified Hardware Compatibility Matrix
              </h2>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full min-w-[720px] border-collapse text-left text-xs">
                <thead className="border-b border-border bg-[#F8FAF8] uppercase text-muted-foreground">
                  <tr>
                    <th className="px-4 py-2.5">Manufacturer</th>
                    <th className="px-3 py-2.5">Model Series</th>
                    <th className="px-3 py-2.5">Connection</th>
                    <th className="px-3 py-2.5">Status</th>
                    <th className="px-3 py-2.5">Notes / Limitations</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-border">
                  {BIOMETRIC_COMPATIBILITY_MATRIX.map((entry) => (
                    <tr key={entry.id}>
                      <td className="px-4 py-3 font-semibold text-foreground">
                        {entry.manufacturer}
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">{entry.modelSeries}</td>
                      <td className="px-3 py-3 text-muted-foreground">{entry.connectionLabel}</td>
                      <td className="px-3 py-3">
                        <span
                          className={cn(
                            "inline-flex rounded-full px-2.5 py-0.5 text-[11px] font-semibold",
                            entry.integrationStatus === "supported"
                              ? "bg-emerald-50 text-emerald-700"
                              : entry.integrationStatus === "connector_required"
                                ? "bg-amber-50 text-amber-800"
                                : "bg-slate-100 text-slate-600"
                          )}
                        >
                          {entry.statusLabel}
                        </span>
                      </td>
                      <td className="px-3 py-3 text-muted-foreground">{entry.knownLimitations}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      )}

      {/* Attendance Rules & Live Rule Simulator */}
      {activeTab === "rules" && (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          <section className="rounded-xl border border-border bg-white p-5 shadow-xs">
            <h2 className="text-sm font-bold text-foreground">
              Current Factory Policy (PostgreSQL)
            </h2>
            <dl className="mt-4 grid grid-cols-2 gap-4 text-xs">
              <div>
                <dt className="text-muted-foreground">Grace Period</dt>
                <dd className="mt-0.5 text-base font-bold text-foreground">
                  {data.rules.gracePeriodMinutes} min
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Overtime Multiplier</dt>
                <dd className="mt-0.5 text-base font-bold text-foreground">
                  {data.rules.overtimeMultiplier}×
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Weekly Off Day</dt>
                <dd className="mt-0.5 text-base font-bold capitalize text-foreground">
                  {data.rules.weeklyOffDay}
                </dd>
              </div>
              <div>
                <dt className="text-muted-foreground">Proration Divisor</dt>
                <dd className="mt-0.5 text-base font-bold text-foreground">
                  {data.rules.prorationDivisorDays} days
                </dd>
              </div>
            </dl>
            <p className="mt-4 text-xs text-muted-foreground">
              Update official HR &amp; payroll rules inside{" "}
              <Link href="/factory/settings" className="font-semibold text-[#075532] underline">
                Factory Settings
              </Link>
              .
            </p>
          </section>

          <section className="rounded-xl border border-border bg-white p-5 shadow-xs">
            <h2 className="text-sm font-bold text-foreground">
              Rule Simulator (Preview Only — No DB Writes)
            </h2>
            <form onSubmit={handleRunSimulator} className="mt-3 grid grid-cols-2 gap-3 text-xs">
              <label>
                <span className="text-muted-foreground">Shift Start</span>
                <input
                  type="time"
                  value={simShiftStart}
                  onChange={(e) => setSimShiftStart(e.target.value)}
                  className="mt-1 h-8 w-full rounded-md border border-border px-2"
                />
              </label>
              <label>
                <span className="text-muted-foreground">Shift End</span>
                <input
                  type="time"
                  value={simShiftEnd}
                  onChange={(e) => setSimShiftEnd(e.target.value)}
                  className="mt-1 h-8 w-full rounded-md border border-border px-2"
                />
              </label>
              <label>
                <span className="text-muted-foreground">Break (min)</span>
                <input
                  type="number"
                  min={0}
                  value={simBreak}
                  onChange={(e) => setSimBreak(e.target.value)}
                  className="mt-1 h-8 w-full rounded-md border border-border px-2"
                />
              </label>
              <label>
                <span className="text-muted-foreground">Grace (min)</span>
                <input
                  type="number"
                  min={0}
                  value={simGrace}
                  onChange={(e) => setSimGrace(e.target.value)}
                  className="mt-1 h-8 w-full rounded-md border border-border px-2"
                />
              </label>
              <label>
                <span className="text-muted-foreground">Sample Check-In</span>
                <input
                  type="time"
                  value={simCheckIn}
                  onChange={(e) => setSimCheckIn(e.target.value)}
                  className="mt-1 h-8 w-full rounded-md border border-border px-2"
                />
              </label>
              <label>
                <span className="text-muted-foreground">Sample Check-Out</span>
                <input
                  type="time"
                  value={simCheckOut}
                  onChange={(e) => setSimCheckOut(e.target.value)}
                  className="mt-1 h-8 w-full rounded-md border border-border px-2"
                />
              </label>
              <div className="col-span-2">
                <Button type="submit" size="sm" className="gap-1.5 bg-[#075532] hover:bg-[#043B25]">
                  <Play className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>Test Rules</span>
                </Button>
              </div>
            </form>

            {simResult && (
              <div className="mt-4 rounded-lg border border-emerald-200 bg-[#F2FBF5] p-3 text-xs">
                <p className="font-bold text-[#075532]">
                  Result: {simResult.status.toUpperCase()} ({simResult.payableUnits} payable unit)
                </p>
                <p className="mt-1 text-foreground">{simResult.explanation}</p>
              </div>
            )}
          </section>
        </div>
      )}

      {/* Shifts & Timing Tab */}
      {activeTab === "shifts" && (
        <section className="rounded-xl border border-border bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold text-foreground">Configured Shifts</h2>
            <Link
              href="/factory/manufacturing/shifts"
              className="text-xs font-semibold text-[#075532] hover:underline"
            >
              Open Full Shift Manager →
            </Link>
          </div>
          {data.shifts.length === 0 ? (
            <p className="mt-4 text-xs text-muted-foreground">No shifts configured yet.</p>
          ) : (
            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {data.shifts.map((sh) => (
                <div
                  key={sh.id}
                  className="rounded-lg border border-border bg-[#F8FAF8] p-3.5 text-xs"
                >
                  <p className="text-sm font-bold text-foreground">{sh.name}</p>
                  <p className="mt-1 text-muted-foreground">
                    {sh.startTime} – {sh.endTime} · Break {sh.breakMinutes}m · Grace{" "}
                    {sh.graceMinutes}m
                  </p>
                  <p className="mt-2 font-semibold text-[#075532]">
                    Present today: {sh.presentCount} / {sh.assignedCount} assigned
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* CSV Import / Sync Center */}
      {activeTab === "import" && (
        <section className="space-y-4 rounded-xl border border-border bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-sm font-bold text-foreground">
                Attendance CSV / Biometric Export Import
              </h2>
              <p className="text-xs text-muted-foreground">
                Upload UTF-8 CSV exported from ZKTeco, eSSL, Realtime, or Excel.
              </p>
            </div>
            <a
              href="/api/factory/attendance/import?template=1"
              download
              className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-semibold text-[#075532] hover:bg-[#E8F5EC]"
            >
              <Download className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Download CSV Template</span>
            </a>
          </div>

          <input
            type="file"
            accept=".csv,text/csv"
            onChange={handleCsvFileSelected}
            className="block w-full text-xs text-muted-foreground file:mr-3 file:rounded-md file:border-0 file:bg-[#075532] file:px-3 file:py-2 file:text-xs file:font-semibold file:text-white hover:file:bg-[#043B25]"
          />

          {csvRows.length > 0 && (
            <div className="space-y-3">
              <p className="text-xs font-semibold text-foreground">
                Previewing {csvRows.length} row(s) from {csvFileName}
              </p>
              <Button
                type="button"
                loading={busy}
                onClick={handleConfirmImport}
                className="bg-[#075532] hover:bg-[#043B25]"
              >
                Confirm &amp; Import to Database
              </Button>
            </div>
          )}

          {importSummary && (
            <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-900">
              Imported: <strong>{importSummary.imported}</strong> · Duplicates skipped:{" "}
              <strong>{importSummary.duplicates}</strong> · Unmapped employee codes:{" "}
              <strong>{importSummary.unmapped.length}</strong>
              {importSummary.unmapped.length > 0 && (
                <p className="mt-1 font-mono text-[11px]">
                  Unmapped: {importSummary.unmapped.join(", ")}
                </p>
              )}
            </div>
          )}
        </section>
      )}

      {/* Reports Tab */}
      {activeTab === "reports" && (
        <section className="rounded-xl border border-border bg-white p-5 shadow-xs">
          <h2 className="text-sm font-bold text-foreground">Attendance Reports &amp; Export</h2>
          <p className="mt-1 text-xs text-muted-foreground">
            Export real tenant-scoped attendance data with formula-injection protection.
          </p>
          <div className="mt-4 flex flex-wrap gap-3">
            <Button
              type="button"
              onClick={handleExportCsv}
              className="gap-1.5 bg-[#075532] hover:bg-[#043B25]"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              <span>Export Daily CSV ({data.selectedDate})</span>
            </Button>
            <a
              href="/api/factory/hr/reports/export"
              className="inline-flex h-10 items-center gap-1.5 rounded-lg border border-border px-4 text-xs font-semibold text-foreground hover:bg-muted-surface"
            >
              <span>Export HR Summary Report</span>
            </a>
          </div>
        </section>
      )}

      {/* Audit Logs Tab */}
      {activeTab === "logs" && (
        <section className="overflow-hidden rounded-xl border border-border bg-white shadow-xs">
          <div className="border-b border-border px-4 py-3">
            <h2 className="text-sm font-bold text-foreground">
              Attendance &amp; HR Security Audit History
            </h2>
          </div>
          {data.auditLogs.length === 0 ? (
            <p className="p-6 text-center text-xs text-muted-foreground">
              No attendance audit events recorded yet.
            </p>
          ) : (
            <ul className="divide-y divide-border text-xs">
              {data.auditLogs.map((log) => (
                <li
                  key={log.id}
                  className="flex flex-wrap items-center justify-between gap-2 px-4 py-3"
                >
                  <div>
                    <p className="font-mono font-semibold text-foreground">{log.eventType}</p>
                    <p className="text-[11px] text-muted-foreground">
                      {new Date(log.createdAt).toLocaleString("en-IN")}
                    </p>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold capitalize text-emerald-700">
                    {log.outcome}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}

      {/* Manual Attendance Modal */}
      <Dialog
        open={markModalOpen}
        onClose={() => setMarkModalOpen(false)}
        title={`Mark Attendance — ${data.selectedDate}`}
        size="sm"
      >
        <form onSubmit={handleSaveManualAttendance} className="space-y-3 text-xs">
          <label className="block">
            <span className="font-semibold text-foreground">Employee</span>
            <select
              required
              value={markEmpId}
              onChange={(e) => setMarkEmpId(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-border bg-white px-2.5 text-sm"
            >
              {data.register.map((emp) => (
                <option key={emp.employeeId} value={emp.employeeId}>
                  {emp.employeeCode} — {emp.fullName}
                </option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="font-semibold text-foreground">Status</span>
            <select
              value={markStatus}
              onChange={(e) => setMarkStatus(e.target.value)}
              className="mt-1 h-9 w-full rounded-lg border border-border bg-white px-2.5 text-sm"
            >
              <option value="present">Present</option>
              <option value="absent">Absent</option>
              <option value="half_day">Half Day</option>
              <option value="paid_leave">Paid Leave</option>
              <option value="unpaid_leave">Unpaid Leave</option>
              <option value="weekly_off">Weekly Off</option>
              <option value="holiday">Holiday</option>
            </select>
          </label>
          <div className="grid grid-cols-3 gap-2">
            <label>
              <span className="font-semibold text-foreground">Work Hrs</span>
              <input
                type="number"
                step="0.5"
                min={0}
                max={24}
                value={markHours}
                onChange={(e) => setMarkHours(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-border px-2 text-sm"
              />
            </label>
            <label>
              <span className="font-semibold text-foreground">OT Hrs</span>
              <input
                type="number"
                step="0.5"
                min={0}
                max={16}
                value={markOt}
                onChange={(e) => setMarkOt(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-border px-2 text-sm"
              />
            </label>
            <label>
              <span className="font-semibold text-foreground">Late (min)</span>
              <input
                type="number"
                min={0}
                max={720}
                value={markLate}
                onChange={(e) => setMarkLate(e.target.value)}
                className="mt-1 h-9 w-full rounded-lg border border-border px-2 text-sm"
              />
            </label>
          </div>
          <label className="block">
            <span className="font-semibold text-foreground">Remarks</span>
            <input
              type="text"
              maxLength={240}
              value={markRemarks}
              onChange={(e) => setMarkRemarks(e.target.value)}
              placeholder="Optional note or correction reason"
              className="mt-1 h-9 w-full rounded-lg border border-border px-2.5 text-sm"
            />
          </label>
          <div className="flex justify-end gap-2 border-t border-border pt-3">
            <Button type="button" variant="outline" onClick={() => setMarkModalOpen(false)}>
              Cancel
            </Button>
            <Button type="submit" loading={busy} className="bg-[#075532] hover:bg-[#043B25]">
              Save Attendance
            </Button>
          </div>
        </form>
      </Dialog>
    </div>
  );
}
