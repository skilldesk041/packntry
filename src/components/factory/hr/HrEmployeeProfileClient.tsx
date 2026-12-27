"use client";

import {
  ArrowLeft,
  CalendarDays,
  CreditCard,
  FileText,
  IndianRupee,
  Mail,
  Phone,
  ShieldAlert,
  TrendingUp,
  Trophy,
  User,
  Wallet,
} from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { StatusBadge } from "@/components/ui/StatusBadge";
import { cn, formatINR } from "@/lib/utils";

type ProfileTab =
  | "overview"
  | "attendance"
  | "leave"
  | "payroll"
  | "advances"
  | "deductions"
  | "rewards"
  | "documents"
  | "ledger"
  | "performance";

interface EmployeeProfileData {
  employee: {
    id: string;
    employeeCode: string;
    fullName: string;
    workEmail: string;
    contactNumber: string | null;
    designation: string | null;
    departmentName: string | null;
    joiningDate: string | null;
    employmentStatus: string;
  };
  details: {
    employmentType?: string;
    salaryType?: string;
    baseSalary?: string;
    allowances?: string;
    overtimeRateHourly?: string;
    weeklyOffDay?: string;
    workLocation?: string | null;
    address?: string | null;
    emergencyContactName?: string | null;
    bankAccountHolder?: string | null;
    bankName?: string | null;
    bankAccountNumberMasked?: string | null;
    bankIfsc?: string | null;
    paymentPreference?: string;
  } | null;
  summary: {
    currentSalary: string;
    totalPaid: string;
    pendingSalary: string;
    outstandingAdvance: string;
    totalRewards: string;
  };
  attendance: Array<{
    id: string;
    workDate: string;
    status: string;
    workingHours: string;
    overtimeHours: string;
    lateMinutes: number;
  }>;
  leaves: Array<{
    id: string;
    leaveType: string;
    startDate: string;
    endDate: string;
    totalDays: string;
    status: string;
    reason: string;
  }>;
  payrollItems: Array<{
    id: string;
    periodMonth: string;
    presentDays: string;
    grossEarnings: string;
    advanceRecovery: string;
    otherDeductions: string;
    netPayable: string;
    paidAmount: string;
    paymentStatus: string;
  }>;
  advances: Array<{
    id: string;
    requestedAmount: string;
    approvedAmount: string;
    remainingBalance: string;
    reason: string;
    status: string;
    requestDate: string;
  }>;
  deductions: Array<{
    id: string;
    category: string;
    isMonetary: boolean;
    amount: string;
    incidentDate: string;
    description: string;
    status: string;
  }>;
  rewards: Array<{
    id: string;
    category: string;
    amount: string;
    reason: string;
    achievementDate: string;
    status: string;
  }>;
  documents: Array<{
    id: string;
    docType: string;
    title: string;
    documentUrl: string;
    status: string;
  }>;
  reviews: Array<{
    id: string;
    reviewPeriod: string;
    qualityNotes: string | null;
    supervisorFeedback: string;
  }>;
  ledger: Array<{
    id: string;
    accountType: string;
    transactionType: string;
    description: string;
    debit: string;
    credit: string;
    balanceAfter: string;
    transactionDate: string;
  }>;
}

const TABS: Array<{ id: ProfileTab; label: string; icon: typeof User }> = [
  { id: "overview", label: "Overview", icon: User },
  { id: "attendance", label: "Attendance", icon: CalendarDays },
  { id: "leave", label: "Leave", icon: CalendarDays },
  { id: "payroll", label: "Payroll", icon: IndianRupee },
  { id: "advances", label: "Advances", icon: Wallet },
  { id: "deductions", label: "Deductions", icon: ShieldAlert },
  { id: "rewards", label: "Rewards", icon: Trophy },
  { id: "documents", label: "Documents", icon: FileText },
  { id: "ledger", label: "Ledger", icon: CreditCard },
  { id: "performance", label: "Performance", icon: TrendingUp },
];

export function HrEmployeeProfileClient({ data }: { data: EmployeeProfileData }) {
  const [activeTab, setActiveTab] = useState<ProfileTab>("overview");
  const { employee, details, summary } = data;
  const initials = employee.fullName
    .split(" ")
    .map((p) => p[0])
    .join("")
    .slice(0, 2)
    .toUpperCase();

  return (
    <div className="space-y-5">
      <Link
        href="/factory/employees"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#075532] hover:underline"
      >
        <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
        <span>Back to HR Hub</span>
      </Link>

      {/* Profile Header */}
      <div className="flex flex-col justify-between gap-4 rounded-xl border border-border bg-white p-5 sm:flex-row sm:items-center">
        <div className="flex items-center gap-4">
          <div className="inline-flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#E8F5EC] text-lg font-extrabold text-[#075532]">
            {initials}
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h1 className="text-xl font-bold text-foreground">{employee.fullName}</h1>
              <span className="rounded bg-[#F2F4F7] px-2 py-0.5 font-mono text-xs font-semibold text-foreground">
                {employee.employeeCode}
              </span>
              <StatusBadge
                status={employee.employmentStatus === "active" ? "active" : "pending"}
                label={employee.employmentStatus}
              />
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {employee.designation || "Role unassigned"} ·{" "}
              {employee.departmentName || "Department unassigned"} · Joined{" "}
              {employee.joiningDate || "—"}
            </p>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-muted-foreground">
              <span className="inline-flex items-center gap-1">
                <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                {employee.workEmail}
              </span>
              {employee.contactNumber && (
                <span className="inline-flex items-center gap-1">
                  <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                  {employee.contactNumber}
                </span>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Financial Summary */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
        {[
          {
            label: "Current Salary",
            value: formatINR(summary.currentSalary),
            tone: "bg-[#E8F5EC] text-[#075532]",
          },
          {
            label: "Total Paid",
            value: formatINR(summary.totalPaid),
            tone: "bg-sky-50 text-sky-700",
          },
          {
            label: "Pending Salary",
            value: formatINR(summary.pendingSalary),
            tone: "bg-amber-50 text-amber-700",
          },
          {
            label: "Outstanding Advance",
            value: formatINR(summary.outstandingAdvance),
            tone: "bg-rose-50 text-rose-700",
          },
          {
            label: "Total Rewards",
            value: formatINR(summary.totalRewards),
            tone: "bg-violet-50 text-violet-700",
          },
        ].map((card) => (
          <div
            key={card.label}
            className={cn("rounded-xl border border-border/60 p-3.5", card.tone)}
          >
            <p className="text-[11px] font-semibold uppercase tracking-wide opacity-80">
              {card.label}
            </p>
            <p className="mt-1 text-lg font-extrabold tabular-nums">{card.value}</p>
          </div>
        ))}
      </div>

      {/* Tabs */}
      <div className="flex gap-1.5 overflow-x-auto rounded-xl border border-border bg-white p-1.5 [scrollbar-width:none]">
        {TABS.map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={cn(
                "inline-flex shrink-0 items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors",
                active ? "bg-[#075532] text-white" : "text-[#475467] hover:bg-[#F6F8F7]"
              )}
            >
              <Icon className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{tab.label}</span>
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      <div className="rounded-xl border border-border bg-white p-5">
        {activeTab === "overview" && (
          <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
            <div>
              <h2 className="text-sm font-bold text-foreground">Employment &amp; Salary</h2>
              <dl className="mt-3 divide-y divide-border text-xs">
                {[
                  ["Employment Type", details?.employmentType ?? "permanent"],
                  ["Salary Type", details?.salaryType ?? "monthly"],
                  ["Base Salary", formatINR(details?.baseSalary ?? "0")],
                  ["Allowances", formatINR(details?.allowances ?? "0")],
                  ["Overtime Rate / Hr", formatINR(details?.overtimeRateHourly ?? "0")],
                  ["Weekly Off", details?.weeklyOffDay ?? "sunday"],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between py-2">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="font-semibold text-foreground">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
            <div>
              <h2 className="text-sm font-bold text-foreground">Bank &amp; Contact (Masked)</h2>
              <dl className="mt-3 divide-y divide-border text-xs">
                {[
                  ["Account Holder", details?.bankAccountHolder || "—"],
                  ["Bank Name", details?.bankName || "—"],
                  ["Account Number", details?.bankAccountNumberMasked || "—"],
                  ["IFSC Code", details?.bankIfsc || "—"],
                  ["Payment Preference", details?.paymentPreference || "bank_transfer"],
                  ["Emergency Contact", details?.emergencyContactName || "—"],
                ].map(([k, v]) => (
                  <div key={k} className="flex justify-between py-2">
                    <dt className="text-muted-foreground">{k}</dt>
                    <dd className="font-semibold text-foreground">{v}</dd>
                  </div>
                ))}
              </dl>
            </div>
          </div>
        )}

        {activeTab === "attendance" && (
          <SimpleTable
            headers={["Date", "Status", "Hours", "OT Hours", "Late (min)"]}
            rows={data.attendance.map((a) => [
              a.workDate,
              a.status,
              a.workingHours,
              a.overtimeHours,
              String(a.lateMinutes),
            ])}
            emptyText="No attendance records recorded yet for this employee."
          />
        )}

        {activeTab === "leave" && (
          <SimpleTable
            headers={["Type", "From", "To", "Days", "Status", "Reason"]}
            rows={data.leaves.map((l) => [
              l.leaveType,
              l.startDate,
              l.endDate,
              l.totalDays,
              l.status,
              l.reason,
            ])}
            emptyText="No leave requests found."
          />
        )}

        {activeTab === "payroll" && (
          <SimpleTable
            headers={[
              "Month",
              "Present",
              "Gross",
              "Advance Rec.",
              "Deductions",
              "Net",
              "Paid",
              "Status",
            ]}
            rows={data.payrollItems.map((p) => [
              p.periodMonth,
              p.presentDays,
              formatINR(p.grossEarnings),
              formatINR(p.advanceRecovery),
              formatINR(p.otherDeductions),
              formatINR(p.netPayable),
              formatINR(p.paidAmount),
              p.paymentStatus,
            ])}
            emptyText="No payroll runs generated for this employee yet."
          />
        )}

        {activeTab === "advances" && (
          <SimpleTable
            headers={["Date", "Requested", "Approved", "Remaining", "Reason", "Status"]}
            rows={data.advances.map((a) => [
              a.requestDate,
              formatINR(a.requestedAmount),
              formatINR(a.approvedAmount),
              formatINR(a.remainingBalance),
              a.reason,
              a.status,
            ])}
            emptyText="No salary advances or loans recorded."
          />
        )}

        {activeTab === "deductions" && (
          <SimpleTable
            headers={["Date", "Category", "Monetary", "Amount", "Description", "Status"]}
            rows={data.deductions.map((d) => [
              d.incidentDate,
              d.category,
              d.isMonetary ? "Yes" : "Warning",
              formatINR(d.amount),
              d.description,
              d.status,
            ])}
            emptyText="No deductions or disciplinary records found."
          />
        )}

        {activeTab === "rewards" && (
          <SimpleTable
            headers={["Date", "Category", "Amount", "Reason", "Status"]}
            rows={data.rewards.map((r) => [
              r.achievementDate,
              r.category,
              formatINR(r.amount),
              r.reason,
              r.status,
            ])}
            emptyText="No rewards or bonuses recorded."
          />
        )}

        {activeTab === "documents" && (
          <SimpleTable
            headers={["Type", "Title", "Status", "Link"]}
            rows={data.documents.map((d) => [
              d.docType,
              d.title,
              d.status,
              <a
                key={d.id}
                href={d.documentUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-semibold text-[#075532] hover:underline"
              >
                Open
              </a>,
            ])}
            emptyText="No documents uploaded yet."
          />
        )}

        {activeTab === "ledger" && (
          <SimpleTable
            headers={["Date", "Account", "Type", "Description", "Debit", "Credit", "Balance"]}
            rows={data.ledger.map((l) => [
              l.transactionDate,
              l.accountType,
              l.transactionType,
              l.description,
              formatINR(l.debit),
              formatINR(l.credit),
              formatINR(l.balanceAfter),
            ])}
            emptyText="No financial ledger entries posted yet."
          />
        )}

        {activeTab === "performance" && (
          <SimpleTable
            headers={["Period", "Quality Notes", "Supervisor Feedback"]}
            rows={data.reviews.map((r) => [
              r.reviewPeriod,
              r.qualityNotes || "—",
              r.supervisorFeedback,
            ])}
            emptyText="No performance reviews recorded yet."
          />
        )}
      </div>
    </div>
  );
}

function SimpleTable({
  headers,
  rows,
  emptyText,
}: {
  headers: string[];
  rows: Array<Array<string | React.ReactNode>>;
  emptyText: string;
}) {
  if (rows.length === 0) {
    return <p className="py-8 text-center text-xs text-muted-foreground">{emptyText}</p>;
  }
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left text-xs">
        <thead className="border-b border-border text-[11px] uppercase tracking-wider text-muted-foreground">
          <tr>
            {headers.map((h) => (
              <th key={h} className="whitespace-nowrap py-2.5 pr-4 font-semibold">
                {h}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-border">
          {rows.map((cells, idx) => (
            <tr key={idx}>
              {cells.map((cell, ci) => (
                <td key={ci} className="whitespace-nowrap py-2.5 pr-4 text-foreground">
                  {cell}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
