"use client";

import {
  AlertTriangle,
  CalendarDays,
  CheckCircle2,
  ChevronRight,
  Clock,
  Download,
  Eye,
  FileText,
  Gavel,
  IndianRupee,
  LayoutDashboard,
  Plus,
  Search,
  Settings,
  TrendingUp,
  Trophy,
  UserCheck,
  UserPlus,
  Users,
  Wallet,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useCallback, useEffect, useState } from "react";
import {
  HrAddEmployeeModal,
  type HrDepartmentOption,
} from "@/components/factory/hr/HrAddEmployeeModal";
import { InlineAlert } from "@/components/feedback/Feedback";
import { Button } from "@/components/ui/Button";
import { cn, formatINR } from "@/lib/utils";

type HrTab =
  | "overview"
  | "employees"
  | "attendance"
  | "leave"
  | "payroll"
  | "advance"
  | "fine"
  | "rewards"
  | "performance"
  | "documents"
  | "settings";

export interface HrOverviewData {
  date: string;
  month: string;
  kpis: {
    totalEmployees: number;
    activeEmployees: number;
    onLeaveToday: number;
    absentToday: number;
    presentToday: number;
    monthlyPayroll: number;
    salaryPaidThisMonth: number;
    pendingSalary: number;
    outstandingAdvances: number;
    pendingDeductions: number;
    pendingTotal: number;
  };
  pendingActions: {
    salaryToProcessCount: number;
    advanceRequests: number;
    deductionApprovals: number;
    rewardApprovals: number;
    documentVerifications: number;
    leaveRequests: number;
  };
  departmentBreakdown: Array<{ department: string; count: number; percentage: number }>;
  payrollTrend: Array<{ month: string; label: string; amount: number }>;
  migrationPending: boolean;
}

export interface HrEmployeeRow {
  id: string;
  employeeCode: string;
  fullName: string;
  workEmail: string;
  contactNumber: string | null;
  designation: string | null;
  departmentId: string | null;
  departmentName: string | null;
  joiningDate: string | null;
  employmentStatus: string;
  employmentType: string;
  salaryType: string;
  baseSalary: string;
}

const HUB_TABS: Array<{ id: HrTab; label: string; icon: typeof Users }> = [
  { id: "overview", label: "Overview", icon: LayoutDashboard },
  { id: "employees", label: "Employees", icon: Users },
  { id: "attendance", label: "Attendance", icon: Clock },
  { id: "leave", label: "Leave", icon: CalendarDays },
  { id: "payroll", label: "Salary & Payroll", icon: IndianRupee },
  { id: "advance", label: "Advance", icon: Wallet },
  { id: "fine", label: "Deductions", icon: AlertTriangle },
  { id: "rewards", label: "Rewards", icon: Trophy },
  { id: "performance", label: "Performance", icon: TrendingUp },
  { id: "documents", label: "Documents", icon: FileText },
  { id: "settings", label: "Settings", icon: Settings },
];

const DEPT_COLORS = ["#075532", "#2563EB", "#7C3AED", "#D97706", "#64748B"];

export function HrHubClient({
  initialOverview,
  initialEmployees,
  initialDepartments,
}: {
  initialOverview: HrOverviewData;
  initialEmployees: HrEmployeeRow[];
  initialDepartments: HrDepartmentOption[];
}) {
  const [activeTab, setActiveTab] = useState<HrTab>("overview");
  const [selectedDate, setSelectedDate] = useState(initialOverview.date);
  const [overview, setOverview] = useState<HrOverviewData>(initialOverview);
  const [employees, setEmployees] = useState<HrEmployeeRow[]>(initialEmployees);
  const [departments, setDepartments] = useState<HrDepartmentOption[]>(initialDepartments);
  const [search, setSearch] = useState("");
  const [deptFilter, setDeptFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [addModalOpen, setAddModalOpen] = useState(false);
  const [banner, setBanner] = useState<{ type: "success" | "error"; text: string } | null>(null);

  const refreshHub = useCallback(
    async (dateOverride?: string) => {
      const d = dateOverride ?? selectedDate;
      const [ovRes, empRes, depRes] = await Promise.all([
        fetch(`/api/factory/hr/overview?date=${encodeURIComponent(d)}`, { cache: "no-store" }),
        fetch(`/api/factory/hr/employees?page=1&pageSize=50`, { cache: "no-store" }),
        fetch("/api/factory/hr/departments", { cache: "no-store" }),
      ]);
      if (ovRes.ok) {
        const json = (await ovRes.json()) as { data?: HrOverviewData };
        if (json.data) setOverview(json.data);
      }
      if (empRes.ok) {
        const json = (await empRes.json()) as { data?: { items?: HrEmployeeRow[] } };
        if (Array.isArray(json.data?.items)) setEmployees(json.data.items);
      }
      if (depRes.ok) {
        const json = (await depRes.json()) as { data?: HrDepartmentOption[] };
        if (Array.isArray(json.data)) setDepartments(json.data);
      }
    },
    [selectedDate]
  );

  const filteredEmployees = employees.filter((e) => {
    if (deptFilter && e.departmentId !== deptFilter) return false;
    if (statusFilter && e.employmentStatus !== statusFilter) return false;
    if (search.trim()) {
      const q = search.trim().toLowerCase();
      return (
        e.fullName.toLowerCase().includes(q) ||
        e.employeeCode.toLowerCase().includes(q) ||
        (e.contactNumber ?? "").toLowerCase().includes(q) ||
        e.workEmail.toLowerCase().includes(q)
      );
    }
    return true;
  });

  const activePct =
    overview.kpis.totalEmployees > 0
      ? ((overview.kpis.activeEmployees / overview.kpis.totalEmployees) * 100).toFixed(1)
      : "0.0";

  return (
    <div className="space-y-4">
      {/* Header matching reference */}
      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
        <div className="flex items-center gap-3">
          <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#E8F5EC] text-[#075532]">
            <Users className="h-5 w-5" aria-hidden="true" />
          </span>
          <div>
            <h1 className="font-heading text-2xl font-bold leading-tight text-foreground">
              HR Hub
            </h1>
            <p className="text-xs text-muted-foreground">
              People · Attendance · Payroll · Performance
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            type="date"
            value={selectedDate}
            aria-label="HR overview date"
            onChange={(e) => {
              const next = e.target.value;
              setSelectedDate(next);
              void refreshHub(next);
            }}
            className="h-9 rounded-lg border border-border bg-white px-2.5 text-xs font-medium text-foreground focus:border-[#075532] focus:outline-none"
          />
          <a
            href="/api/factory/hr/reports/export"
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border bg-white px-3 text-xs font-semibold text-foreground hover:bg-muted-surface"
          >
            <Download className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Export</span>
          </a>
          <Button
            size="sm"
            onClick={() => setAddModalOpen(true)}
            className="h-9 gap-1.5 bg-[#075532] text-white hover:bg-[#086B3E]"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Add Employee</span>
          </Button>
        </div>
      </div>

      {/* Pill Navigation Tabs */}
      <div
        role="tablist"
        aria-label="HR Hub modules"
        className="flex gap-1.5 overflow-x-auto rounded-xl border border-border bg-white p-1.5 shadow-sm [scrollbar-width:none]"
      >
        {HUB_TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              role="tab"
              type="button"
              aria-selected={active}
              onClick={() => {
                setActiveTab(tab.id);
                setBanner(null);
              }}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                active
                  ? "bg-[#075532] text-white shadow-sm"
                  : "text-[#475467] hover:bg-[#F6F8F7] hover:text-foreground"
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {overview.migrationPending && (
        <InlineAlert variant="warning">
          Extended HR tables are awaiting migration (<code>drizzle/0017_hr_hub_payroll.sql</code>).
          Run <code>npm run db:migrate</code> to persist attendance, payroll, advances, and ledger
          records. Existing employee records remain safe.
        </InlineAlert>
      )}

      {banner && (
        <InlineAlert variant={banner.type === "success" ? "success" : "error"}>
          {banner.text}
        </InlineAlert>
      )}

      {/* OVERVIEW TAB */}
      {activeTab === "overview" && (
        <div className="space-y-4">
          {/* 6 KPI Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-6">
            <KpiCard
              label="Total Employees"
              value={String(overview.kpis.totalEmployees)}
              sub="Registered in factory"
              tone="bg-[#EEF8F1] border-[#CBE8D3]"
              icon={<Users className="h-5 w-5 text-[#075532]" aria-hidden="true" />}
              onClick={() => setActiveTab("employees")}
            />
            <KpiCard
              label="Active"
              value={String(overview.kpis.activeEmployees)}
              sub={`${activePct}% of total`}
              tone="bg-[#EFF6FF] border-[#DBEAFE]"
              icon={<UserCheck className="h-5 w-5 text-blue-600" aria-hidden="true" />}
              onClick={() => {
                setStatusFilter("active");
                setActiveTab("employees");
              }}
            />
            <KpiCard
              label="On Leave"
              value={String(overview.kpis.onLeaveToday)}
              sub="Selected date"
              tone="bg-[#FFFBEB] border-[#FEF3C7]"
              icon={<Clock className="h-5 w-5 text-amber-600" aria-hidden="true" />}
              onClick={() => setActiveTab("leave")}
            />
            <KpiCard
              label="Absent"
              value={String(overview.kpis.absentToday)}
              sub="Selected date"
              tone="bg-[#FEF2F2] border-[#FEE2E2]"
              icon={<AlertTriangle className="h-5 w-5 text-rose-600" aria-hidden="true" />}
              onClick={() => setActiveTab("attendance")}
            />
            <KpiCard
              label="Monthly Payroll"
              value={formatINR(overview.kpis.monthlyPayroll.toFixed(0))}
              sub={`For ${overview.month}`}
              tone="bg-[#F5F3FF] border-[#EDE9FE]"
              icon={<IndianRupee className="h-5 w-5 text-violet-600" aria-hidden="true" />}
              onClick={() => setActiveTab("payroll")}
            />
            <KpiCard
              label="Outstanding"
              value={formatINR(overview.kpis.outstandingAdvances.toFixed(0))}
              sub="Employee advances"
              tone="bg-[#ECFDF5] border-[#D1FAE5]"
              icon={<Wallet className="h-5 w-5 text-emerald-700" aria-hidden="true" />}
              onClick={() => setActiveTab("advance")}
            />
          </div>

          {/* Main Grid: Employees + Charts (Left) | Today + Pending + Quick Actions (Right) */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            <div className="space-y-4 xl:col-span-9">
              {/* Employees Preview Table */}
              <div className="rounded-xl border border-border bg-white p-4">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-foreground">
                    <Users className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                    <span>Employees ({filteredEmployees.length})</span>
                  </h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search
                        className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground"
                        aria-hidden="true"
                      />
                      <input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search name, ID, phone..."
                        className="h-8 w-48 rounded-lg border border-border bg-background pl-8 pr-2.5 text-xs focus:border-[#075532] focus:outline-none"
                      />
                    </div>
                    <select
                      value={deptFilter}
                      onChange={(e) => setDeptFilter(e.target.value)}
                      aria-label="Filter by department"
                      className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs focus:border-[#075532] focus:outline-none"
                    >
                      <option value="">All Departments</option>
                      {departments.map((d) => (
                        <option key={d.id} value={d.id}>
                          {d.name}
                        </option>
                      ))}
                    </select>
                    <select
                      value={statusFilter}
                      onChange={(e) => setStatusFilter(e.target.value)}
                      aria-label="Filter by status"
                      className="h-8 rounded-lg border border-border bg-background px-2.5 text-xs focus:border-[#075532] focus:outline-none"
                    >
                      <option value="">All Status</option>
                      <option value="active">Active</option>
                      <option value="on_leave">On Leave</option>
                      <option value="suspended">Suspended</option>
                      <option value="resigned">Resigned</option>
                    </select>
                  </div>
                </div>

                <div className="mt-3">
                  <EmployeesTable rows={filteredEmployees.slice(0, 8)} />
                </div>
              </div>

              {/* Analytics Charts Row */}
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                <PayrollTrendChart data={overview.payrollTrend} />
                <DepartmentDonutChart
                  total={overview.kpis.totalEmployees}
                  data={overview.departmentBreakdown}
                />
              </div>
            </div>

            {/* Right Rail */}
            <div className="space-y-4 xl:col-span-3">
              {/* Today at a Glance */}
              <div className="rounded-xl border border-border bg-white p-4">
                <h2 className="flex items-center gap-2 text-sm font-bold text-foreground">
                  <CalendarDays className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                  <span>Today at a Glance</span>
                </h2>
                <ul className="mt-3 divide-y divide-border text-xs">
                  <li className="flex items-center justify-between py-2">
                    <span className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      Present
                    </span>
                    <span className="font-bold tabular-nums">{overview.kpis.presentToday}</span>
                  </li>
                  <li className="flex items-center justify-between py-2">
                    <span className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-rose-500" />
                      Absent
                    </span>
                    <span className="font-bold tabular-nums">{overview.kpis.absentToday}</span>
                  </li>
                  <li className="flex items-center justify-between py-2">
                    <span className="flex items-center gap-2">
                      <span className="h-2 w-2 rounded-full bg-amber-500" />
                      On Leave
                    </span>
                    <span className="font-bold tabular-nums">{overview.kpis.onLeaveToday}</span>
                  </li>
                </ul>
              </div>

              {/* Pending Actions */}
              <div className="rounded-xl border border-border bg-white p-4">
                <div className="flex items-center justify-between">
                  <h2 className="flex items-center gap-2 text-sm font-bold text-foreground">
                    <AlertTriangle className="h-4 w-4 text-rose-500" aria-hidden="true" />
                    <span>Pending Actions</span>
                  </h2>
                  <span className="inline-flex h-5 min-w-[20px] items-center justify-center rounded-full bg-rose-600 px-1.5 text-[10px] font-bold text-white">
                    {overview.kpis.pendingTotal}
                  </span>
                </div>
                <ul className="mt-3 divide-y divide-border text-xs">
                  {[
                    {
                      label: "Salary to Process",
                      value: `${overview.pendingActions.salaryToProcessCount} emp`,
                      tab: "payroll" as HrTab,
                    },
                    {
                      label: "Advance Requests",
                      value: `${overview.pendingActions.advanceRequests} pending`,
                      tab: "advance" as HrTab,
                    },
                    {
                      label: "Deduction Approvals",
                      value: `${overview.pendingActions.deductionApprovals} pending`,
                      tab: "fine" as HrTab,
                    },
                    {
                      label: "Reward Approvals",
                      value: `${overview.pendingActions.rewardApprovals} pending`,
                      tab: "rewards" as HrTab,
                    },
                    {
                      label: "Leave Requests",
                      value: `${overview.pendingActions.leaveRequests} pending`,
                      tab: "leave" as HrTab,
                    },
                    {
                      label: "Document Verification",
                      value: `${overview.pendingActions.documentVerifications} pending`,
                      tab: "documents" as HrTab,
                    },
                  ].map((item) => (
                    <li key={item.label}>
                      <button
                        type="button"
                        onClick={() => setActiveTab(item.tab)}
                        className="flex w-full items-center justify-between py-2 text-left hover:text-[#075532]"
                      >
                        <span className="font-medium text-foreground">{item.label}</span>
                        <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
                          {item.value}
                          <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>

              {/* Quick Actions */}
              <div className="rounded-xl border border-border bg-white p-4">
                <h2 className="flex items-center gap-2 text-sm font-bold text-foreground">
                  <Zap className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                  <span>Quick Actions</span>
                </h2>
                <div className="mt-3 grid grid-cols-3 gap-2">
                  {[
                    { label: "Mark Attendance", icon: CalendarDays, tab: "attendance" as HrTab },
                    { label: "Run Payroll", icon: IndianRupee, tab: "payroll" as HrTab },
                    { label: "Add Advance", icon: Wallet, tab: "advance" as HrTab },
                    { label: "Record Note", icon: Gavel, tab: "fine" as HrTab },
                    { label: "Give Reward", icon: Trophy, tab: "rewards" as HrTab },
                    { label: "Add Employee", icon: UserPlus, tab: null },
                  ].map((qa) => {
                    const Icon = qa.icon;
                    return (
                      <button
                        key={qa.label}
                        type="button"
                        onClick={() => (qa.tab ? setActiveTab(qa.tab) : setAddModalOpen(true))}
                        className="flex flex-col items-center gap-1 rounded-lg border border-border bg-[#F8FAF9] p-2 text-center text-[10px] font-semibold text-foreground transition-colors hover:border-[#075532] hover:bg-[#E8F5EC]"
                      >
                        <Icon className="h-4 w-4 text-[#075532]" aria-hidden="true" />
                        <span className="leading-tight">{qa.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* EMPLOYEES TAB */}
      {activeTab === "employees" && (
        <div className="rounded-xl border border-border bg-white p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h2 className="text-base font-bold text-foreground">
              Employee Directory ({filteredEmployees.length})
            </h2>
            <div className="flex flex-wrap items-center gap-2">
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search name, ID, phone..."
                className="h-9 rounded-lg border border-border bg-background px-3 text-xs focus:border-[#075532] focus:outline-none"
              />
              <select
                value={deptFilter}
                onChange={(e) => setDeptFilter(e.target.value)}
                className="h-9 rounded-lg border border-border bg-background px-3 text-xs"
              >
                <option value="">All Departments</option>
                {departments.map((d) => (
                  <option key={d.id} value={d.id}>
                    {d.name}
                  </option>
                ))}
              </select>
              <select
                value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value)}
                className="h-9 rounded-lg border border-border bg-background px-3 text-xs"
              >
                <option value="">All Status</option>
                <option value="active">Active</option>
                <option value="on_leave">On Leave</option>
                <option value="suspended">Suspended</option>
                <option value="resigned">Resigned</option>
              </select>
            </div>
          </div>
          <EmployeesTable rows={filteredEmployees} />
        </div>
      )}

      {/* ATTENDANCE TAB */}
      {activeTab === "attendance" && (
        <AttendancePanel
          employees={employees}
          workDate={selectedDate}
          onDone={(msg) => {
            setBanner({ type: "success", text: msg });
            void refreshHub();
          }}
        />
      )}

      {/* LEAVE TAB */}
      {activeTab === "leave" && (
        <LeavePanel employees={employees} onChanged={() => void refreshHub()} />
      )}

      {/* PAYROLL TAB */}
      {activeTab === "payroll" && (
        <PayrollPanel month={overview.month} onChanged={() => void refreshHub()} />
      )}

      {/* ADVANCE TAB */}
      {activeTab === "advance" && (
        <AdvancePanel employees={employees} onChanged={() => void refreshHub()} />
      )}

      {/* DEDUCTIONS / FINE TAB */}
      {activeTab === "fine" && (
        <DeductionsPanel employees={employees} onChanged={() => void refreshHub()} />
      )}

      {/* REWARDS TAB */}
      {activeTab === "rewards" && (
        <RewardsPanel employees={employees} onChanged={() => void refreshHub()} />
      )}

      {/* PERFORMANCE TAB */}
      {activeTab === "performance" && <PerformancePanel employees={employees} />}

      {/* DOCUMENTS TAB */}
      {activeTab === "documents" && (
        <DocumentsPanel employees={employees} onChanged={() => void refreshHub()} />
      )}

      {/* SETTINGS TAB */}
      {activeTab === "settings" && (
        <HrSettingsPanel departments={departments} onDeptCreated={() => void refreshHub()} />
      )}

      <HrAddEmployeeModal
        open={addModalOpen}
        departments={departments}
        onClose={() => setAddModalOpen(false)}
        onCreated={() => {
          setBanner({ type: "success", text: "Employee registered successfully." });
          void refreshHub();
        }}
      />
    </div>
  );
}

function KpiCard({
  label,
  value,
  sub,
  tone,
  icon,
  onClick,
}: {
  label: string;
  value: string;
  sub: string;
  tone: string;
  icon: React.ReactNode;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={cn(
        "flex items-start gap-3 rounded-xl border p-3.5 text-left transition-shadow hover:shadow-sm",
        tone
      )}
    >
      <span className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-white/80">
        {icon}
      </span>
      <span className="min-w-0">
        <span className="block truncate text-[11px] font-semibold text-muted-foreground">
          {label}
        </span>
        <span className="block truncate text-xl font-extrabold tabular-nums text-foreground">
          {value}
        </span>
        <span className="block truncate text-[10px] text-muted-foreground">{sub}</span>
      </span>
    </button>
  );
}

function EmployeesTable({ rows }: { rows: HrEmployeeRow[] }) {
  if (rows.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border py-10 text-center">
        <Users className="mx-auto h-7 w-7 text-muted-foreground/60" aria-hidden="true" />
        <p className="mt-2 text-sm font-semibold text-foreground">No employees found</p>
        <p className="mt-0.5 text-xs text-muted-foreground">
          Click <strong>+ Add Employee</strong> to register your first factory employee.
        </p>
      </div>
    );
  }

  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-xs">
        <thead className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
          <tr>
            <th className="whitespace-nowrap py-2.5 pr-3 font-semibold">Emp ID</th>
            <th className="whitespace-nowrap py-2.5 pr-3 font-semibold">Employee</th>
            <th className="whitespace-nowrap py-2.5 pr-3 font-semibold">Department</th>
            <th className="whitespace-nowrap py-2.5 pr-3 font-semibold">Role</th>
            <th className="whitespace-nowrap py-2.5 pr-3 font-semibold">Joining</th>
            <th className="whitespace-nowrap py-2.5 pr-3 font-semibold">Salary</th>
            <th className="whitespace-nowrap py-2.5 pr-3 font-semibold">Status</th>
            <th className="whitespace-nowrap py-2.5 font-semibold">View</th>
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((e) => {
            const initials = e.fullName
              .split(" ")
              .map((p) => p[0])
              .join("")
              .slice(0, 2)
              .toUpperCase();
            return (
              <tr key={e.id} className="hover:bg-[#F8FAF9]">
                <td className="whitespace-nowrap py-2.5 pr-3 font-mono text-[11px] font-semibold">
                  {e.employeeCode}
                </td>
                <td className="whitespace-nowrap py-2.5 pr-3">
                  <div className="flex items-center gap-2.5">
                    <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#E8F5EC] text-[11px] font-bold text-[#075532]">
                      {initials}
                    </span>
                    <div>
                      <p className="font-semibold text-foreground">{e.fullName}</p>
                      <p className="text-[11px] text-muted-foreground">
                        {e.contactNumber || e.workEmail}
                      </p>
                    </div>
                  </div>
                </td>
                <td className="whitespace-nowrap py-2.5 pr-3">
                  <span className="rounded-full bg-[#E8F5EC] px-2.5 py-0.5 text-[11px] font-semibold text-[#075532]">
                    {e.departmentName || "Unassigned"}
                  </span>
                </td>
                <td className="whitespace-nowrap py-2.5 pr-3 text-muted-foreground">
                  {e.designation || "—"}
                </td>
                <td className="whitespace-nowrap py-2.5 pr-3 text-muted-foreground">
                  {e.joiningDate || "—"}
                </td>
                <td className="whitespace-nowrap py-2.5 pr-3 font-semibold tabular-nums">
                  {Number(e.baseSalary) > 0 ? formatINR(e.baseSalary) : "—"}
                </td>
                <td className="whitespace-nowrap py-2.5 pr-3">
                  <span
                    className={cn(
                      "rounded-full px-2.5 py-0.5 text-[11px] font-semibold capitalize",
                      e.employmentStatus === "active"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                    )}
                  >
                    {e.employmentStatus.replace("_", " ")}
                  </span>
                </td>
                <td className="whitespace-nowrap py-2.5">
                  <Link
                    href={`/factory/employees/${e.id}`}
                    className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-semibold text-[#075532] hover:bg-[#E8F5EC]"
                  >
                    <Eye className="h-3 w-3" aria-hidden="true" />
                    Profile
                  </Link>
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function PayrollTrendChart({
  data,
}: {
  data: Array<{ month: string; label: string; amount: number }>;
}) {
  const maxVal = Math.max(1, ...data.map((d) => d.amount));
  return (
    <div className="rounded-xl border border-border bg-white p-4">
      <h2 className="flex items-center gap-2 text-sm font-bold text-foreground">
        <TrendingUp className="h-4 w-4 text-[#075532]" aria-hidden="true" />
        <span>Payroll Trend (Last 6 Months)</span>
      </h2>
      {data.length === 0 ? (
        <p className="py-14 text-center text-xs text-muted-foreground">
          No payroll runs calculated yet. Run monthly payroll to view trend data.
        </p>
      ) : (
        <div className="mt-4 flex h-44 items-end gap-3 px-2">
          {data.map((item) => {
            const pct = Math.max(8, Math.round((item.amount / maxVal) * 100));
            return (
              <div key={item.month} className="flex flex-1 flex-col items-center gap-1.5">
                <span className="text-[10px] font-semibold tabular-nums text-[#075532]">
                  {formatINR(item.amount.toFixed(0))}
                </span>
                <div
                  className="w-full max-w-[44px] rounded-t-md bg-gradient-to-t from-[#075532] to-emerald-400 transition-all"
                  style={{ height: `${pct}%` }}
                />
                <span className="text-[11px] font-medium text-muted-foreground">{item.label}</span>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function DepartmentDonutChart({
  total,
  data,
}: {
  total: number;
  data: Array<{ department: string; count: number; percentage: number }>;
}) {
  const radius = 52;
  const circumference = 2 * Math.PI * radius;

  const segments = data.slice(0, 5).reduce<
    Array<{
      department: string;
      count: number;
      percentage: number;
      color: string;
      dash: number;
      offset: number;
    }>
  >((acc, d, idx) => {
    const prevOffset = acc.reduce((sum, s) => sum + s.dash, 0);
    const dash = total > 0 ? (d.count / total) * circumference : 0;
    acc.push({
      ...d,
      color: DEPT_COLORS[idx % DEPT_COLORS.length],
      dash,
      offset: -prevOffset,
    });
    return acc;
  }, []);

  return (
    <div className="rounded-xl border border-border bg-white p-4">
      <h2 className="flex items-center gap-2 text-sm font-bold text-foreground">
        <Users className="h-4 w-4 text-[#075532]" aria-hidden="true" />
        <span>Employees by Department</span>
      </h2>
      {data.length === 0 ? (
        <p className="py-14 text-center text-xs text-muted-foreground">
          No department distribution yet.
        </p>
      ) : (
        <div className="mt-4 flex flex-col items-center gap-4 sm:flex-row">
          <div className="relative h-36 w-36 shrink-0">
            <svg viewBox="0 0 140 140" className="h-full w-full -rotate-90">
              <circle cx="70" cy="70" r={radius} fill="none" stroke="#F2F4F7" strokeWidth="20" />
              {segments.map((s) => (
                <circle
                  key={s.department}
                  cx="70"
                  cy="70"
                  r={radius}
                  fill="none"
                  stroke={s.color}
                  strokeWidth="20"
                  strokeDasharray={`${s.dash} ${circumference}`}
                  strokeDashoffset={s.offset}
                />
              ))}
            </svg>
            <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
              <span className="text-xl font-extrabold text-foreground">{total}</span>
              <span className="text-[10px] text-muted-foreground">Employees</span>
            </div>
          </div>

          <ul className="w-full flex-1 space-y-2 text-xs">
            {segments.map((s) => (
              <li key={s.department} className="flex items-center justify-between gap-2">
                <span className="flex min-w-0 items-center gap-2">
                  <span
                    className="h-2.5 w-2.5 shrink-0 rounded-sm"
                    style={{ backgroundColor: s.color }}
                  />
                  <span className="truncate font-medium text-foreground">{s.department}</span>
                </span>
                <span className="shrink-0 tabular-nums text-muted-foreground">
                  <strong className="text-foreground">{s.count}</strong> ({s.percentage}%)
                </span>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/* ---------- INTERACTIVE SUB-MODULE PANELS ---------- */

function AttendancePanel({
  employees,
  workDate,
  onDone,
}: {
  employees: HrEmployeeRow[];
  workDate: string;
  onDone: (msg: string) => void;
}) {
  const [statuses, setStatuses] = useState<Record<string, string>>({});
  const [overtime, setOvertime] = useState<Record<string, string>>({});
  const [saving, setSaving] = useState(false);

  async function handleSaveAll() {
    if (employees.length === 0) return;
    setSaving(true);
    try {
      const entries = employees.map((e) => ({
        employeeId: e.id,
        status: statuses[e.id] || "present",
        workingHours: (statuses[e.id] || "present") === "half_day" ? 4 : 8,
        overtimeHours: Number(overtime[e.id] || 0),
        lateMinutes: 0,
      }));
      const res = await fetch("/api/factory/hr/attendance", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ workDate, entries }),
      });
      if (res.ok) {
        onDone(`Attendance saved for ${entries.length} employee(s) on ${workDate}.`);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="rounded-xl border border-border bg-white p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-foreground">Daily Attendance — {workDate}</h2>
          <p className="text-xs text-muted-foreground">
            Mark status and approved overtime hours for each active employee.
          </p>
        </div>
        <Button
          size="sm"
          loading={saving}
          disabled={employees.length === 0}
          onClick={handleSaveAll}
        >
          <CheckCircle2 className="mr-1.5 h-4 w-4" aria-hidden="true" />
          Save Attendance
        </Button>
      </div>

      {employees.length === 0 ? (
        <p className="py-10 text-center text-xs text-muted-foreground">
          Register employees first to mark daily attendance.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="border-b border-border text-[11px] uppercase text-muted-foreground">
              <tr>
                <th className="py-2 pr-3">Employee</th>
                <th className="py-2 pr-3">Status</th>
                <th className="py-2">OT Hours</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {employees.map((e) => (
                <tr key={e.id}>
                  <td className="py-2.5 pr-3">
                    <p className="font-semibold">{e.fullName}</p>
                    <p className="font-mono text-[10px] text-muted-foreground">{e.employeeCode}</p>
                  </td>
                  <td className="py-2.5 pr-3">
                    <select
                      value={statuses[e.id] || "present"}
                      onChange={(ev) => setStatuses((p) => ({ ...p, [e.id]: ev.target.value }))}
                      className="h-8 rounded-lg border border-border bg-background px-2 text-xs"
                    >
                      <option value="present">Present</option>
                      <option value="absent">Absent</option>
                      <option value="half_day">Half Day</option>
                      <option value="paid_leave">Paid Leave</option>
                      <option value="unpaid_leave">Unpaid Leave</option>
                      <option value="weekly_off">Weekly Off</option>
                      <option value="holiday">Holiday</option>
                    </select>
                  </td>
                  <td className="py-2.5">
                    <input
                      type="number"
                      min="0"
                      max="16"
                      step="0.5"
                      value={overtime[e.id] || "0"}
                      onChange={(ev) => setOvertime((p) => ({ ...p, [e.id]: ev.target.value }))}
                      className="h-8 w-20 rounded-lg border border-border bg-background px-2 text-xs"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function LeavePanel({
  employees,
  onChanged,
}: {
  employees: HrEmployeeRow[];
  onChanged: () => void;
}) {
  const [items, setItems] = useState<
    Array<{
      id: string;
      fullName: string;
      leaveType: string;
      startDate: string;
      endDate: string;
      totalDays: string;
      reason: string;
      status: string;
    }>
  >([]);
  const [employeeId, setEmployeeId] = useState("");
  const [leaveType, setLeaveType] = useState("casual");
  const [startDate, setStartDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [endDate, setEndDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [reason, setReason] = useState("");

  useEffect(() => {
    fetch("/api/factory/hr/leave", { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { data?: typeof items }) => {
        if (Array.isArray(j.data)) setItems(j.data);
      })
      .catch(() => undefined);
  }, []);

  async function submitLeave() {
    if (!employeeId || !reason.trim()) return;
    const res = await fetch("/api/factory/hr/leave", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ employeeId, leaveType, isPaid: true, startDate, endDate, reason }),
    });
    if (res.ok) {
      setReason("");
      const r = await fetch("/api/factory/hr/leave", { cache: "no-store" });
      const j = (await r.json()) as { data?: typeof items };
      if (Array.isArray(j.data)) setItems(j.data);
      onChanged();
    }
  }

  async function reviewLeave(leaveId: string, decision: "approved" | "rejected") {
    const res = await fetch("/api/factory/hr/leave", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ leaveId, decision }),
    });
    if (res.ok) {
      setItems((p) => p.map((i) => (i.id === leaveId ? { ...i, status: decision } : i)));
      onChanged();
    }
  }

  return (
    <div className="space-y-4 rounded-xl border border-border bg-white p-4">
      <h2 className="text-base font-bold text-foreground">Leave Requests</h2>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-6">
        <select
          value={employeeId}
          onChange={(e) => setEmployeeId(e.target.value)}
          className="h-9 rounded-lg border border-border bg-background px-2 text-xs sm:col-span-2"
        >
          <option value="">Select Employee</option>
          {employees.map((e) => (
            <option key={e.id} value={e.id}>
              {e.fullName}
            </option>
          ))}
        </select>
        <select
          value={leaveType}
          onChange={(e) => setLeaveType(e.target.value)}
          className="h-9 rounded-lg border border-border bg-background px-2 text-xs"
        >
          <option value="casual">Casual</option>
          <option value="sick">Sick</option>
          <option value="earned">Earned</option>
          <option value="unpaid">Unpaid</option>
        </select>
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="h-9 rounded-lg border border-border bg-background px-2 text-xs"
        />
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="h-9 rounded-lg border border-border bg-background px-2 text-xs"
        />
        <Button size="sm" onClick={submitLeave}>
          Submit Leave
        </Button>
      </div>
      <input
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="Reason for leave request..."
        className="h-9 w-full rounded-lg border border-border bg-background px-3 text-xs"
      />
      {items.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted-foreground">No leave requests yet.</p>
      ) : (
        <div className="divide-y divide-border text-xs">
          {items.map((l) => (
            <div key={l.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div>
                <p className="font-semibold">
                  {l.fullName} · <span className="capitalize">{l.leaveType}</span> ({l.totalDays}d)
                </p>
                <p className="text-muted-foreground">
                  {l.startDate} to {l.endDate} — {l.reason}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold capitalize">
                  {l.status}
                </span>
                {l.status === "pending" && (
                  <>
                    <Button size="sm" onClick={() => reviewLeave(l.id, "approved")}>
                      Approve
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      onClick={() => reviewLeave(l.id, "rejected")}
                    >
                      Reject
                    </Button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PayrollPanel({ month, onChanged }: { month: string; onChanged: () => void }) {
  const [periodMonth, setPeriodMonth] = useState(month);
  const [running, setRunning] = useState(false);
  const [items, setItems] = useState<
    Array<{
      id: string;
      fullName: string;
      employeeCode: string;
      presentDays: string;
      grossEarnings: string;
      advanceRecovery: string;
      otherDeductions: string;
      netPayable: string;
      paidAmount: string;
      paymentStatus: string;
    }>
  >([]);

  const loadPayroll = useCallback(async (m: string) => {
    const res = await fetch(`/api/factory/hr/payroll?month=${encodeURIComponent(m)}`, {
      cache: "no-store",
    });
    if (res.ok) {
      const j = (await res.json()) as { data?: { items?: typeof items } };
      setItems(Array.isArray(j.data?.items) ? j.data.items : []);
    }
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch(`/api/factory/hr/payroll?month=${encodeURIComponent(periodMonth)}`, {
      cache: "no-store",
    })
      .then((res) => (res.ok ? res.json() : null))
      .then((j: { data?: { items?: typeof items } } | null) => {
        if (!cancelled && j) {
          setItems(Array.isArray(j.data?.items) ? j.data.items : []);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, [periodMonth]);

  async function runCalculation() {
    setRunning(true);
    try {
      const res = await fetch("/api/factory/hr/payroll", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "calculate", payload: { periodMonth } }),
      });
      if (res.ok) {
        await loadPayroll(periodMonth);
        onChanged();
      }
    } finally {
      setRunning(false);
    }
  }

  async function payBalance(item: (typeof items)[number]) {
    const remaining = Math.max(0, Number(item.netPayable) - Number(item.paidAmount));
    if (remaining <= 0) return;
    const res = await fetch("/api/factory/hr/payroll", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        kind: "pay",
        payload: {
          payrollItemId: item.id,
          amount: remaining,
          paymentDate: new Date().toISOString().slice(0, 10),
          paymentMethod: "bank_transfer",
          idempotencyKey: `pay-${item.id}-${crypto.randomUUID()}`,
        },
      }),
    });
    if (res.ok) {
      await loadPayroll(periodMonth);
      onChanged();
    }
  }

  return (
    <div className="space-y-4 rounded-xl border border-border bg-white p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h2 className="text-base font-bold text-foreground">Salary &amp; Payroll Engine</h2>
          <p className="text-xs text-muted-foreground">
            Calculates earned pay from real attendance, approved rewards, deductions, and advance
            recovery using exact paise arithmetic.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <input
            type="month"
            value={periodMonth}
            onChange={(e) => setPeriodMonth(e.target.value)}
            className="h-9 rounded-lg border border-border bg-background px-2.5 text-xs"
          />
          <Button size="sm" loading={running} onClick={runCalculation}>
            Calculate Payroll
          </Button>
        </div>
      </div>

      {items.length === 0 ? (
        <p className="py-8 text-center text-xs text-muted-foreground">
          No payroll calculated for {periodMonth}. Click <strong>Calculate Payroll</strong> to run.
        </p>
      ) : (
        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left text-xs">
            <thead className="border-b border-border text-[11px] uppercase text-muted-foreground">
              <tr>
                <th className="py-2 pr-3">Employee</th>
                <th className="py-2 pr-3">Present</th>
                <th className="py-2 pr-3">Gross</th>
                <th className="py-2 pr-3">Adv. Rec.</th>
                <th className="py-2 pr-3">Net Payable</th>
                <th className="py-2 pr-3">Paid</th>
                <th className="py-2">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {items.map((p) => {
                const rem = Math.max(0, Number(p.netPayable) - Number(p.paidAmount));
                return (
                  <tr key={p.id}>
                    <td className="py-2.5 pr-3 font-semibold">{p.fullName}</td>
                    <td className="py-2.5 pr-3">{p.presentDays}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{formatINR(p.grossEarnings)}</td>
                    <td className="py-2.5 pr-3 tabular-nums">{formatINR(p.advanceRecovery)}</td>
                    <td className="py-2.5 pr-3 font-bold tabular-nums">
                      {formatINR(p.netPayable)}
                    </td>
                    <td className="py-2.5 pr-3 tabular-nums">{formatINR(p.paidAmount)}</td>
                    <td className="py-2.5">
                      {rem > 0 ? (
                        <Button size="sm" onClick={() => payBalance(p)}>
                          Record Paid
                        </Button>
                      ) : (
                        <span className="font-semibold text-emerald-700">Paid</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function AdvancePanel({
  employees,
  onChanged,
}: {
  employees: HrEmployeeRow[];
  onChanged: () => void;
}) {
  const [items, setItems] = useState<
    Array<{
      id: string;
      fullName: string;
      requestedAmount: string;
      remainingBalance: string;
      reason: string;
      status: string;
    }>
  >([]);
  const [employeeId, setEmployeeId] = useState("");
  const [amount, setAmount] = useState("");
  const [installments, setInstallments] = useState("1");
  const [reason, setReason] = useState("");

  const load = useCallback(async () => {
    const r = await fetch("/api/factory/hr/advances", { cache: "no-store" });
    const j = (await r.json()) as { data?: typeof items };
    if (Array.isArray(j.data)) setItems(j.data);
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetch("/api/factory/hr/advances", { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((j: { data?: typeof items } | null) => {
        if (!cancelled && Array.isArray(j?.data)) {
          setItems(j.data);
        }
      })
      .catch(() => undefined);
    return () => {
      cancelled = true;
    };
  }, []);

  async function createAdvance() {
    if (!employeeId || !amount || !reason.trim()) return;
    const res = await fetch("/api/factory/hr/advances", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employeeId,
        requestedAmount: Number(amount),
        installmentCount: Number(installments || 1),
        reason,
      }),
    });
    if (res.ok) {
      setAmount("");
      setReason("");
      await load();
      onChanged();
    }
  }

  async function act(advanceId: string, action: "approve" | "disburse" | "reject") {
    const res = await fetch("/api/factory/hr/advances", {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ advanceId, action }),
    });
    if (res.ok) {
      await load();
      onChanged();
    }
  }

  return (
    <div className="space-y-4 rounded-xl border border-border bg-white p-4">
      <h2 className="text-base font-bold text-foreground">Salary Advances &amp; Loans</h2>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-5">
        <select
          value={employeeId}
          onChange={(e) => setEmployeeId(e.target.value)}
          className="h-9 rounded-lg border border-border bg-background px-2 text-xs"
        >
          <option value="">Select Employee</option>
          {employees.map((e) => (
            <option key={e.id} value={e.id}>
              {e.fullName}
            </option>
          ))}
        </select>
        <input
          type="number"
          min="1"
          placeholder="Amount (₹)"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="h-9 rounded-lg border border-border bg-background px-3 text-xs"
        />
        <input
          type="number"
          min="1"
          max="60"
          placeholder="Installments"
          value={installments}
          onChange={(e) => setInstallments(e.target.value)}
          className="h-9 rounded-lg border border-border bg-background px-3 text-xs"
        />
        <input
          placeholder="Reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="h-9 rounded-lg border border-border bg-background px-3 text-xs"
        />
        <Button size="sm" onClick={createAdvance}>
          Request Advance
        </Button>
      </div>
      {items.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted-foreground">No advance records yet.</p>
      ) : (
        <div className="divide-y divide-border text-xs">
          {items.map((a) => (
            <div key={a.id} className="flex flex-wrap items-center justify-between gap-2 py-2.5">
              <div>
                <p className="font-semibold">
                  {a.fullName} — {formatINR(a.requestedAmount)} (Rem:{" "}
                  {formatINR(a.remainingBalance)})
                </p>
                <p className="text-muted-foreground">{a.reason}</p>
              </div>
              <div className="flex items-center gap-2">
                <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold capitalize">
                  {a.status}
                </span>
                {a.status === "requested" && (
                  <>
                    <Button size="sm" onClick={() => act(a.id, "approve")}>
                      Approve
                    </Button>
                    <Button size="sm" variant="outline" onClick={() => act(a.id, "reject")}>
                      Reject
                    </Button>
                  </>
                )}
                {a.status === "approved" && (
                  <Button size="sm" onClick={() => act(a.id, "disburse")}>
                    Disburse
                  </Button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function DeductionsPanel({
  employees,
  onChanged,
}: {
  employees: HrEmployeeRow[];
  onChanged: () => void;
}) {
  const [items, setItems] = useState<
    Array<{
      id: string;
      fullName: string;
      description: string;
      isMonetary: boolean;
      amount: string;
      status: string;
    }>
  >([]);
  const [employeeId, setEmployeeId] = useState("");
  const [description, setDescription] = useState("");
  const [incidentDate, setIncidentDate] = useState(() => new Date().toISOString().slice(0, 10));

  useEffect(() => {
    fetch("/api/factory/hr/deductions", { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { data?: typeof items }) => {
        if (Array.isArray(j.data)) setItems(j.data);
      })
      .catch(() => undefined);
  }, []);

  async function recordWarning() {
    if (!employeeId || !description.trim()) return;
    const res = await fetch("/api/factory/hr/deductions", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employeeId,
        category: "disciplinary_warning",
        isMonetary: false,
        amount: 0,
        incidentDate,
        description,
      }),
    });
    if (res.ok) {
      setDescription("");
      const r = await fetch("/api/factory/hr/deductions", { cache: "no-store" });
      const j = (await r.json()) as { data?: typeof items };
      if (Array.isArray(j.data)) setItems(j.data);
      onChanged();
    }
  }

  return (
    <div className="space-y-4 rounded-xl border border-border bg-white p-4">
      <div>
        <h2 className="text-base font-bold text-foreground">
          Disciplinary Notes &amp; Authorized Deductions
        </h2>
        <p className="text-xs text-muted-foreground">
          Monetary deductions are disabled by default until statutory compliance is validated in HR
          Settings.
        </p>
      </div>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
        <select
          value={employeeId}
          onChange={(e) => setEmployeeId(e.target.value)}
          className="h-9 rounded-lg border border-border bg-background px-2 text-xs"
        >
          <option value="">Select Employee</option>
          {employees.map((e) => (
            <option key={e.id} value={e.id}>
              {e.fullName}
            </option>
          ))}
        </select>
        <input
          type="date"
          value={incidentDate}
          onChange={(e) => setIncidentDate(e.target.value)}
          className="h-9 rounded-lg border border-border bg-background px-2 text-xs"
        />
        <input
          placeholder="Documented warning / reason"
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          className="h-9 rounded-lg border border-border bg-background px-3 text-xs"
        />
        <Button size="sm" onClick={recordWarning}>
          Record Warning
        </Button>
      </div>
      {items.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted-foreground">No records logged.</p>
      ) : (
        <div className="divide-y divide-border text-xs">
          {items.map((d) => (
            <div key={d.id} className="flex items-center justify-between py-2.5">
              <div>
                <p className="font-semibold">
                  {d.fullName} · {d.isMonetary ? formatINR(d.amount) : "Warning"}
                </p>
                <p className="text-muted-foreground">{d.description}</p>
              </div>
              <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold capitalize">
                {d.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function RewardsPanel({
  employees,
  onChanged,
}: {
  employees: HrEmployeeRow[];
  onChanged: () => void;
}) {
  const [items, setItems] = useState<
    Array<{ id: string; fullName: string; amount: string; reason: string; status: string }>
  >([]);
  const [employeeId, setEmployeeId] = useState("");
  const [amount, setAmount] = useState("");
  const [reason, setReason] = useState("");

  useEffect(() => {
    fetch("/api/factory/hr/rewards", { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { data?: typeof items }) => {
        if (Array.isArray(j.data)) setItems(j.data);
      })
      .catch(() => undefined);
  }, []);

  async function addReward() {
    if (!employeeId || !reason.trim()) return;
    const res = await fetch("/api/factory/hr/rewards", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        employeeId,
        category: "performance_bonus",
        amount: Number(amount || 0),
        reason,
        achievementDate: new Date().toISOString().slice(0, 10),
        payoutMode: Number(amount || 0) > 0 ? "include_in_payroll" : "recognition_only",
        payrollMonth: new Date().toISOString().slice(0, 7),
      }),
    });
    if (res.ok) {
      setAmount("");
      setReason("");
      const r = await fetch("/api/factory/hr/rewards", { cache: "no-store" });
      const j = (await r.json()) as { data?: typeof items };
      if (Array.isArray(j.data)) setItems(j.data);
      onChanged();
    }
  }

  return (
    <div className="space-y-4 rounded-xl border border-border bg-white p-4">
      <h2 className="text-base font-bold text-foreground">Rewards, Bonuses &amp; Recognition</h2>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
        <select
          value={employeeId}
          onChange={(e) => setEmployeeId(e.target.value)}
          className="h-9 rounded-lg border border-border bg-background px-2 text-xs"
        >
          <option value="">Select Employee</option>
          {employees.map((e) => (
            <option key={e.id} value={e.id}>
              {e.fullName}
            </option>
          ))}
        </select>
        <input
          type="number"
          min="0"
          placeholder="Amount (₹, optional)"
          value={amount}
          onChange={(e) => setAmount(e.target.value)}
          className="h-9 rounded-lg border border-border bg-background px-3 text-xs"
        />
        <input
          placeholder="Achievement / reason"
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          className="h-9 rounded-lg border border-border bg-background px-3 text-xs"
        />
        <Button size="sm" onClick={addReward}>
          Give Reward
        </Button>
      </div>
      {items.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted-foreground">No rewards issued yet.</p>
      ) : (
        <div className="divide-y divide-border text-xs">
          {items.map((r) => (
            <div key={r.id} className="flex items-center justify-between py-2.5">
              <div>
                <p className="font-semibold">
                  {r.fullName} · {formatINR(r.amount)}
                </p>
                <p className="text-muted-foreground">{r.reason}</p>
              </div>
              <span className="rounded bg-emerald-50 px-2 py-0.5 font-semibold text-emerald-700 capitalize">
                {r.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function PerformancePanel({ employees }: { employees: HrEmployeeRow[] }) {
  const [items, setItems] = useState<
    Array<{ id: string; fullName: string; reviewPeriod: string; supervisorFeedback: string }>
  >([]);
  const [employeeId, setEmployeeId] = useState("");
  const [reviewPeriod, setReviewPeriod] = useState(() => new Date().toISOString().slice(0, 7));
  const [feedback, setFeedback] = useState("");

  useEffect(() => {
    fetch("/api/factory/hr/performance", { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { data?: typeof items }) => {
        if (Array.isArray(j.data)) setItems(j.data);
      })
      .catch(() => undefined);
  }, []);

  async function addReview() {
    if (!employeeId || !feedback.trim()) return;
    const res = await fetch("/api/factory/hr/performance", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ employeeId, reviewPeriod, supervisorFeedback: feedback }),
    });
    if (res.ok) {
      setFeedback("");
      const r = await fetch("/api/factory/hr/performance", { cache: "no-store" });
      const j = (await r.json()) as { data?: typeof items };
      if (Array.isArray(j.data)) setItems(j.data);
    }
  }

  return (
    <div className="space-y-4 rounded-xl border border-border bg-white p-4">
      <h2 className="text-base font-bold text-foreground">Performance Reviews</h2>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
        <select
          value={employeeId}
          onChange={(e) => setEmployeeId(e.target.value)}
          className="h-9 rounded-lg border border-border bg-background px-2 text-xs"
        >
          <option value="">Select Employee</option>
          {employees.map((e) => (
            <option key={e.id} value={e.id}>
              {e.fullName}
            </option>
          ))}
        </select>
        <input
          type="month"
          value={reviewPeriod}
          onChange={(e) => setReviewPeriod(e.target.value)}
          className="h-9 rounded-lg border border-border bg-background px-2 text-xs"
        />
        <input
          placeholder="Supervisor feedback..."
          value={feedback}
          onChange={(e) => setFeedback(e.target.value)}
          className="h-9 rounded-lg border border-border bg-background px-3 text-xs"
        />
        <Button size="sm" onClick={addReview}>
          Save Review
        </Button>
      </div>
      {items.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted-foreground">No reviews recorded yet.</p>
      ) : (
        <div className="divide-y divide-border text-xs">
          {items.map((r) => (
            <div key={r.id} className="py-2.5">
              <p className="font-semibold">
                {r.fullName} · {r.reviewPeriod}
              </p>
              <p className="text-muted-foreground">{r.supervisorFeedback}</p>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function DocumentsPanel({
  employees,
  onChanged,
}: {
  employees: HrEmployeeRow[];
  onChanged: () => void;
}) {
  const [items, setItems] = useState<
    Array<{
      id: string;
      fullName: string;
      docType: string;
      title: string;
      documentUrl: string;
      status: string;
    }>
  >([]);
  const [employeeId, setEmployeeId] = useState("");
  const [title, setTitle] = useState("");
  const [documentUrl, setDocumentUrl] = useState("");

  useEffect(() => {
    fetch("/api/factory/hr/documents", { cache: "no-store" })
      .then((r) => r.json())
      .then((j: { data?: typeof items }) => {
        if (Array.isArray(j.data)) setItems(j.data);
      })
      .catch(() => undefined);
  }, []);

  async function addDoc() {
    if (!employeeId || !title.trim() || !documentUrl.trim()) return;
    const res = await fetch("/api/factory/hr/documents", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ employeeId, docType: "identity_proof", title, documentUrl }),
    });
    if (res.ok) {
      setTitle("");
      setDocumentUrl("");
      const r = await fetch("/api/factory/hr/documents", { cache: "no-store" });
      const j = (await r.json()) as { data?: typeof items };
      if (Array.isArray(j.data)) setItems(j.data);
      onChanged();
    }
  }

  return (
    <div className="space-y-4 rounded-xl border border-border bg-white p-4">
      <h2 className="text-base font-bold text-foreground">Employee Documents</h2>
      <div className="grid grid-cols-1 gap-2 sm:grid-cols-4">
        <select
          value={employeeId}
          onChange={(e) => setEmployeeId(e.target.value)}
          className="h-9 rounded-lg border border-border bg-background px-2 text-xs"
        >
          <option value="">Select Employee</option>
          {employees.map((e) => (
            <option key={e.id} value={e.id}>
              {e.fullName}
            </option>
          ))}
        </select>
        <input
          placeholder="Document title"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          className="h-9 rounded-lg border border-border bg-background px-3 text-xs"
        />
        <input
          type="url"
          placeholder="https://..."
          value={documentUrl}
          onChange={(e) => setDocumentUrl(e.target.value)}
          className="h-9 rounded-lg border border-border bg-background px-3 text-xs"
        />
        <Button size="sm" onClick={addDoc}>
          Add Document
        </Button>
      </div>
      {items.length === 0 ? (
        <p className="py-6 text-center text-xs text-muted-foreground">No documents uploaded.</p>
      ) : (
        <div className="divide-y divide-border text-xs">
          {items.map((d) => (
            <div key={d.id} className="flex items-center justify-between py-2.5">
              <div>
                <p className="font-semibold">
                  {d.fullName} · {d.title}
                </p>
                <a
                  href={d.documentUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#075532] hover:underline"
                >
                  Open Document
                </a>
              </div>
              <span className="rounded bg-slate-100 px-2 py-0.5 font-semibold capitalize">
                {d.status}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

function HrSettingsPanel({
  departments,
  onDeptCreated,
}: {
  departments: HrDepartmentOption[];
  onDeptCreated: () => void;
}) {
  const [deptName, setDeptName] = useState("");
  const [deptCode, setDeptCode] = useState("");
  const [divisorDays, setDivisorDays] = useState("26");
  const [otMultiplier, setOtMultiplier] = useState("1.00");
  const [msg, setMsg] = useState<string | null>(null);

  async function addDepartment() {
    if (!deptName.trim() || !deptCode.trim()) return;
    const res = await fetch("/api/factory/hr/departments", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name: deptName, code: deptCode }),
    });
    if (res.ok) {
      setDeptName("");
      setDeptCode("");
      setMsg("Department created.");
      onDeptCreated();
    }
  }

  async function saveSettings() {
    const res = await fetch("/api/factory/hr/settings", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        prorationDivisorDays: Number(divisorDays || 26),
        overtimeMultiplier: Number(otMultiplier || 1),
      }),
    });
    if (res.ok) setMsg("HR settings saved.");
  }

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
      <div className="space-y-3 rounded-xl border border-border bg-white p-4">
        <h2 className="text-base font-bold text-foreground">Payroll Policy Settings</h2>
        {msg && <InlineAlert variant="success">{msg}</InlineAlert>}
        <div className="grid grid-cols-2 gap-3 text-xs">
          <div>
            <label className="mb-1 block font-medium">Salary Proration Divisor (days)</label>
            <input
              type="number"
              min="15"
              max="31"
              value={divisorDays}
              onChange={(e) => setDivisorDays(e.target.value)}
              className="h-9 w-full rounded-lg border border-border bg-background px-3"
            />
          </div>
          <div>
            <label className="mb-1 block font-medium">Overtime Multiplier</label>
            <input
              type="number"
              min="1"
              max="3"
              step="0.25"
              value={otMultiplier}
              onChange={(e) => setOtMultiplier(e.target.value)}
              className="h-9 w-full rounded-lg border border-border bg-background px-3"
            />
          </div>
        </div>
        <Button size="sm" onClick={saveSettings}>
          Save Settings
        </Button>
      </div>

      <div className="space-y-3 rounded-xl border border-border bg-white p-4">
        <h2 className="text-base font-bold text-foreground">Departments ({departments.length})</h2>
        <div className="flex gap-2">
          <input
            placeholder="Name (e.g. Production)"
            value={deptName}
            onChange={(e) => setDeptName(e.target.value)}
            className="h-9 flex-1 rounded-lg border border-border bg-background px-3 text-xs"
          />
          <input
            placeholder="Code"
            value={deptCode}
            onChange={(e) => setDeptCode(e.target.value)}
            className="h-9 w-24 rounded-lg border border-border bg-background px-3 text-xs uppercase"
          />
          <Button size="sm" onClick={addDepartment}>
            Add
          </Button>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {departments.map((d) => (
            <span
              key={d.id}
              className="rounded-full bg-[#E8F5EC] px-3 py-1 text-xs font-semibold text-[#075532]"
            >
              {d.name}
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
