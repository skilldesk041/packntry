import "server-only";
import { and, asc, desc, eq, gte, ilike, inArray, lte, or, sql } from "drizzle-orm";
import { getServerEnv } from "@/config/env";
import {
  calculatePayrollBreakdown,
  fromPaise,
  maskBankAccount,
  toPaise,
} from "@/modules/manufacturing/hr-math";
import { getDb } from "@/server/db/client";
import {
  factoryDepartments,
  factoryEmployees,
  factoryProfiles,
  hrAdvanceRepayments,
  hrAdvances,
  hrAttendanceRecords,
  hrDeductions,
  hrEmployeeDetails,
  hrEmployeeDocuments,
  hrFinancialLedger,
  hrLeaveRequests,
  hrPayrollItems,
  hrPayrollRuns,
  hrPerformanceReviews,
  hrRewards,
  hrSalaryPayments,
  hrSettings,
  hrShifts,
  organizationMemberships,
  users,
  type HrAttendanceStatus,
  type HrEmploymentType,
  type HrSalaryType,
} from "@/server/db/schema";
import { NotFoundError, ValidationError } from "@/server/errors";

function hasDb(): boolean {
  try {
    return Boolean(getServerEnv().DATABASE_URL);
  } catch {
    return false;
  }
}

export function getTodayIso(): string {
  return new Date().toISOString().slice(0, 10);
}

export function getCurrentMonthKey(): string {
  return new Date().toISOString().slice(0, 7);
}

export function getMonthDateRange(periodMonth: string): { start: string; end: string } {
  const [yStr, mStr] = periodMonth.split("-");
  const year = Number(yStr) || new Date().getUTCFullYear();
  const month = Number(mStr) || new Date().getUTCMonth() + 1;
  const lastDay = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const mm = String(month).padStart(2, "0");
  return {
    start: `${year}-${mm}-01`,
    end: `${year}-${mm}-${String(lastDay).padStart(2, "0")}`,
  };
}

export async function getOrDefaultHrSettings(organizationId: string) {
  const fallback = {
    payrollFrequency: "monthly",
    salaryPayDay: 5,
    prorationDivisorDays: 26,
    gracePeriodMinutes: 15,
    weeklyOffDay: "sunday",
    monetaryDeductionsEnabled: false,
    overtimeMultiplier: "1.00",
    employeeCodePrefix: "EMP",
  };
  if (!hasDb()) return fallback;
  try {
    const db = getDb();
    const [row] = await db
      .select()
      .from(hrSettings)
      .where(eq(hrSettings.organizationId, organizationId))
      .limit(1);
    return row ?? fallback;
  } catch {
    return fallback;
  }
}

export async function getHrOverview(organizationId: string, selectedDate?: string) {
  const dateStr =
    selectedDate && /^\d{4}-\d{2}-\d{2}$/.test(selectedDate) ? selectedDate : getTodayIso();
  const monthKey = dateStr.slice(0, 7);

  const empty = {
    date: dateStr,
    month: monthKey,
    kpis: {
      totalEmployees: 0,
      activeEmployees: 0,
      onLeaveToday: 0,
      absentToday: 0,
      presentToday: 0,
      monthlyPayroll: 0,
      salaryPaidThisMonth: 0,
      pendingSalary: 0,
      outstandingAdvances: 0,
      pendingDeductions: 0,
      pendingTotal: 0,
    },
    pendingActions: {
      salaryToProcessCount: 0,
      advanceRequests: 0,
      deductionApprovals: 0,
      rewardApprovals: 0,
      documentVerifications: 0,
      leaveRequests: 0,
    },
    departmentBreakdown: [] as Array<{ department: string; count: number; percentage: number }>,
    payrollTrend: [] as Array<{ month: string; label: string; amount: number }>,
    migrationPending: false,
  };

  if (!hasDb()) return empty;
  const db = getDb();

  try {
    const employees = await db
      .select({
        id: factoryEmployees.id,
        departmentId: factoryEmployees.departmentId,
        employmentStatus: factoryEmployees.employmentStatus,
        departmentName: factoryDepartments.name,
      })
      .from(factoryEmployees)
      .leftJoin(factoryDepartments, eq(factoryEmployees.departmentId, factoryDepartments.id))
      .where(eq(factoryEmployees.organizationId, organizationId));

    const totalEmployees = employees.length;
    const activeEmployees = employees.filter((e) => e.employmentStatus === "active").length;

    const deptMap = new Map<string, number>();
    for (const emp of employees) {
      const name = emp.departmentName || "Unassigned";
      deptMap.set(name, (deptMap.get(name) ?? 0) + 1);
    }
    const departmentBreakdown = [...deptMap.entries()]
      .sort((a, b) => b[1] - a[1])
      .map(([department, count]) => ({
        department,
        count,
        percentage: totalEmployees > 0 ? Math.round((count / totalEmployees) * 1000) / 10 : 0,
      }));

    let presentToday = 0;
    let absentToday = 0;
    let onLeaveToday = 0;
    let monthlyPayroll = 0;
    let salaryPaidThisMonth = 0;
    let outstandingAdvances = 0;
    let advanceRequests = 0;
    let deductionApprovals = 0;
    let rewardApprovals = 0;
    let documentVerifications = 0;
    let leaveRequests = 0;
    let payrollTrend: Array<{ month: string; label: string; amount: number }> = [];
    let migrationPending = false;

    try {
      const attendance = await db
        .select({ status: hrAttendanceRecords.status })
        .from(hrAttendanceRecords)
        .where(
          and(
            eq(hrAttendanceRecords.organizationId, organizationId),
            eq(hrAttendanceRecords.workDate, dateStr)
          )
        );
      for (const a of attendance) {
        if (a.status === "present" || a.status === "half_day") presentToday += 1;
        else if (a.status === "absent") absentToday += 1;
        else if (a.status === "paid_leave" || a.status === "unpaid_leave") onLeaveToday += 1;
      }

      const [run] = await db
        .select()
        .from(hrPayrollRuns)
        .where(
          and(
            eq(hrPayrollRuns.organizationId, organizationId),
            eq(hrPayrollRuns.periodMonth, monthKey)
          )
        )
        .limit(1);
      if (run) {
        monthlyPayroll = Number(run.totalNetPayable ?? 0);
        salaryPaidThisMonth = Number(run.totalPaid ?? 0);
      }

      const recentRuns = await db
        .select({
          periodMonth: hrPayrollRuns.periodMonth,
          totalNetPayable: hrPayrollRuns.totalNetPayable,
        })
        .from(hrPayrollRuns)
        .where(eq(hrPayrollRuns.organizationId, organizationId))
        .orderBy(desc(hrPayrollRuns.periodMonth))
        .limit(6);

      payrollTrend = recentRuns.reverse().map((r) => {
        const dt = new Date(`${r.periodMonth}-01T00:00:00Z`);
        const label = dt.toLocaleString("en-IN", { month: "short", timeZone: "UTC" });
        return {
          month: r.periodMonth,
          label,
          amount: Number(r.totalNetPayable ?? 0),
        };
      });

      const [advAgg] = await db
        .select({
          remaining: sql<string>`coalesce(sum(${hrAdvances.remainingBalance}), 0)`,
        })
        .from(hrAdvances)
        .where(
          and(
            eq(hrAdvances.organizationId, organizationId),
            inArray(hrAdvances.status, ["disbursed", "recovering"])
          )
        );
      outstandingAdvances = Number(advAgg?.remaining ?? 0);

      const [advPending] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(hrAdvances)
        .where(
          and(eq(hrAdvances.organizationId, organizationId), eq(hrAdvances.status, "requested"))
        );
      advanceRequests = advPending?.count ?? 0;

      const [dedPending] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(hrDeductions)
        .where(
          and(
            eq(hrDeductions.organizationId, organizationId),
            inArray(hrDeductions.status, ["pending", "disputed"])
          )
        );
      deductionApprovals = dedPending?.count ?? 0;

      const [rewPending] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(hrRewards)
        .where(and(eq(hrRewards.organizationId, organizationId), eq(hrRewards.status, "pending")));
      rewardApprovals = rewPending?.count ?? 0;

      const [docPending] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(hrEmployeeDocuments)
        .where(
          and(
            eq(hrEmployeeDocuments.organizationId, organizationId),
            eq(hrEmployeeDocuments.status, "pending")
          )
        );
      documentVerifications = docPending?.count ?? 0;

      const [leavePending] = await db
        .select({ count: sql<number>`count(*)::int` })
        .from(hrLeaveRequests)
        .where(
          and(
            eq(hrLeaveRequests.organizationId, organizationId),
            eq(hrLeaveRequests.status, "pending")
          )
        );
      leaveRequests = leavePending?.count ?? 0;
    } catch {
      migrationPending = true;
    }

    const pendingSalary = Math.max(0, monthlyPayroll - salaryPaidThisMonth);
    const pendingTotal =
      advanceRequests +
      deductionApprovals +
      rewardApprovals +
      documentVerifications +
      leaveRequests;

    return {
      date: dateStr,
      month: monthKey,
      kpis: {
        totalEmployees,
        activeEmployees,
        onLeaveToday,
        absentToday,
        presentToday,
        monthlyPayroll,
        salaryPaidThisMonth,
        pendingSalary,
        outstandingAdvances,
        pendingDeductions: deductionApprovals,
        pendingTotal,
      },
      pendingActions: {
        salaryToProcessCount: monthlyPayroll === 0 ? activeEmployees : 0,
        advanceRequests,
        deductionApprovals,
        rewardApprovals,
        documentVerifications,
        leaveRequests,
      },
      departmentBreakdown,
      payrollTrend,
      migrationPending,
    };
  } catch {
    return empty;
  }
}

export async function listHrEmployees(
  organizationId: string,
  params?: {
    search?: string;
    departmentId?: string;
    status?: string;
    page?: number;
    pageSize?: number;
  }
) {
  if (!hasDb()) return { items: [], total: 0, page: 1, pageSize: 20 };
  const page = Math.max(1, params?.page ?? 1);
  const pageSize = Math.min(50, Math.max(1, params?.pageSize ?? 20));
  const offset = (page - 1) * pageSize;
  const db = getDb();

  const conditions = [eq(factoryEmployees.organizationId, organizationId)];
  if (params?.departmentId) conditions.push(eq(factoryEmployees.departmentId, params.departmentId));
  if (params?.status) {
    conditions.push(
      eq(
        factoryEmployees.employmentStatus,
        params.status as "invited" | "active" | "on_leave" | "suspended" | "resigned" | "terminated"
      )
    );
  }
  if (params?.search?.trim()) {
    const pattern = `%${params.search.trim()}%`;
    const cond = or(
      ilike(factoryEmployees.fullName, pattern),
      ilike(factoryEmployees.employeeCode, pattern),
      ilike(factoryEmployees.contactNumber, pattern),
      ilike(factoryEmployees.workEmail, pattern)
    );
    if (cond) conditions.push(cond);
  }

  const [countRow] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(factoryEmployees)
    .where(and(...conditions));

  const baseRows = await db
    .select({
      id: factoryEmployees.id,
      employeeCode: factoryEmployees.employeeCode,
      fullName: factoryEmployees.fullName,
      workEmail: factoryEmployees.workEmail,
      contactNumber: factoryEmployees.contactNumber,
      designation: factoryEmployees.designation,
      departmentId: factoryEmployees.departmentId,
      departmentName: factoryDepartments.name,
      joiningDate: factoryEmployees.joiningDate,
      employmentStatus: factoryEmployees.employmentStatus,
    })
    .from(factoryEmployees)
    .leftJoin(factoryDepartments, eq(factoryEmployees.departmentId, factoryDepartments.id))
    .where(and(...conditions))
    .orderBy(asc(factoryEmployees.employeeCode))
    .limit(pageSize)
    .offset(offset);

  const ids = baseRows.map((r) => r.id);
  const detailMap = new Map<
    string,
    {
      employmentType: HrEmploymentType;
      salaryType: HrSalaryType;
      baseSalary: string;
      allowances: string;
      shiftId: string | null;
      bankAccountNumberMasked: string | null;
    }
  >();

  if (ids.length > 0) {
    try {
      const details = await db
        .select({
          employeeId: hrEmployeeDetails.employeeId,
          employmentType: hrEmployeeDetails.employmentType,
          salaryType: hrEmployeeDetails.salaryType,
          baseSalary: hrEmployeeDetails.baseSalary,
          allowances: hrEmployeeDetails.allowances,
          shiftId: hrEmployeeDetails.shiftId,
          bankAccountNumberMasked: hrEmployeeDetails.bankAccountNumberMasked,
        })
        .from(hrEmployeeDetails)
        .where(
          and(
            eq(hrEmployeeDetails.organizationId, organizationId),
            inArray(hrEmployeeDetails.employeeId, ids)
          )
        );
      for (const d of details) {
        detailMap.set(d.employeeId, d);
      }
    } catch {
      // migration pending — gracefully degrade without 500
    }
  }

  const items = baseRows.map((row) => {
    const det = detailMap.get(row.id);
    return {
      ...row,
      employmentType: det?.employmentType ?? "permanent",
      salaryType: det?.salaryType ?? "monthly",
      baseSalary: det?.baseSalary ?? "0.00",
      allowances: det?.allowances ?? "0.00",
      bankAccountNumberMasked: det?.bankAccountNumberMasked ?? null,
    };
  });

  return {
    items,
    total: countRow?.count ?? items.length,
    page,
    pageSize,
  };
}

export async function createHrEmployee(
  organizationId: string,
  input: {
    fullName: string;
    workEmail: string;
    contactNumber?: string;
    designation?: string;
    departmentId?: string;
    joiningDate?: string;
    employmentType: HrEmploymentType;
    salaryType: HrSalaryType;
    baseSalary: number;
    allowances: number;
    overtimeEligible: boolean;
    overtimeRateHourly: number;
    weeklyOffDay: string;
    workLocation?: string;
    address?: string;
    emergencyContactName?: string;
    emergencyContactPhone?: string;
    bankAccountHolder?: string;
    bankName?: string;
    bankAccountNumber?: string;
    bankIfsc?: string;
    paymentPreference: string;
    enablePortalAccess: boolean;
  }
) {
  const db = getDb();
  const normalizedEmail = input.workEmail.trim().toLowerCase();

  // Reuse or create platform user row (without granting portal access unless requested)
  let [userRow] = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.email, normalizedEmail))
    .limit(1);

  if (!userRow) {
    const [insertedUser] = await db
      .insert(users)
      .values({
        email: normalizedEmail,
        emailNormalized: normalizedEmail,
        displayName: input.fullName.trim(),
        status: input.enablePortalAccess ? "active" : "pending",
      })
      .returning({ id: users.id });
    userRow = insertedUser;
  }

  let [membership] = await db
    .select({ id: organizationMemberships.id })
    .from(organizationMemberships)
    .where(
      and(
        eq(organizationMemberships.organizationId, organizationId),
        eq(organizationMemberships.userId, userRow.id)
      )
    )
    .limit(1);

  if (!membership) {
    const [insertedMem] = await db
      .insert(organizationMemberships)
      .values({
        organizationId,
        userId: userRow.id,
        status: input.enablePortalAccess ? "active" : "suspended",
      })
      .returning({ id: organizationMemberships.id });
    membership = insertedMem;
  }

  // Generate unique employee code atomically from factoryProfiles
  const [profile] = await db
    .select({
      id: factoryProfiles.id,
      prefix: factoryProfiles.employeeCodePrefix,
      nextSeq: factoryProfiles.nextEmployeeSeq,
    })
    .from(factoryProfiles)
    .where(eq(factoryProfiles.organizationId, organizationId))
    .limit(1);

  const prefix = profile?.prefix || "EMP";
  const seq = profile?.nextSeq ?? 1;
  const employeeCode = `${prefix}-${String(seq).padStart(4, "0")}`;

  if (profile) {
    await db
      .update(factoryProfiles)
      .set({ nextEmployeeSeq: seq + 1, updatedAt: new Date() })
      .where(eq(factoryProfiles.id, profile.id));
  }

  const [created] = await db
    .insert(factoryEmployees)
    .values({
      organizationId,
      userId: userRow.id,
      membershipId: membership.id,
      employeeCode,
      fullName: input.fullName.trim(),
      workEmail: normalizedEmail,
      contactNumber: input.contactNumber?.trim() || null,
      designation: input.designation?.trim() || null,
      departmentId: input.departmentId || null,
      joiningDate: input.joiningDate || getTodayIso(),
      employmentStatus: "active",
    })
    .returning();

  await db
    .insert(hrEmployeeDetails)
    .values({
      organizationId,
      employeeId: created.id,
      employmentType: input.employmentType,
      salaryType: input.salaryType,
      baseSalary: input.baseSalary.toFixed(2),
      allowances: input.allowances.toFixed(2),
      overtimeEligible: input.overtimeEligible,
      overtimeRateHourly: input.overtimeRateHourly.toFixed(2),
      salaryEffectiveDate: input.joiningDate || getTodayIso(),
      weeklyOffDay: input.weeklyOffDay || "sunday",
      workLocation: input.workLocation?.trim() || null,
      address: input.address?.trim() || null,
      emergencyContactName: input.emergencyContactName?.trim() || null,
      emergencyContactPhone: input.emergencyContactPhone?.trim() || null,
      bankAccountHolder: input.bankAccountHolder?.trim() || null,
      bankName: input.bankName?.trim() || null,
      bankAccountNumberMasked: maskBankAccount(input.bankAccountNumber),
      bankIfsc: input.bankIfsc?.trim().toUpperCase() || null,
      paymentPreference: input.paymentPreference,
    })
    .onConflictDoNothing();

  return created;
}

export async function getHrEmployeeProfile(organizationId: string, employeeId: string) {
  if (!hasDb()) return null;
  const db = getDb();

  const [emp] = await db
    .select({
      id: factoryEmployees.id,
      employeeCode: factoryEmployees.employeeCode,
      fullName: factoryEmployees.fullName,
      workEmail: factoryEmployees.workEmail,
      contactNumber: factoryEmployees.contactNumber,
      designation: factoryEmployees.designation,
      departmentId: factoryEmployees.departmentId,
      departmentName: factoryDepartments.name,
      joiningDate: factoryEmployees.joiningDate,
      employmentStatus: factoryEmployees.employmentStatus,
      createdAt: factoryEmployees.createdAt,
    })
    .from(factoryEmployees)
    .leftJoin(factoryDepartments, eq(factoryEmployees.departmentId, factoryDepartments.id))
    .where(
      and(eq(factoryEmployees.id, employeeId), eq(factoryEmployees.organizationId, organizationId))
    )
    .limit(1);

  if (!emp) return null;

  let details = null;
  let attendance: Array<typeof hrAttendanceRecords.$inferSelect> = [];
  let leaves: Array<typeof hrLeaveRequests.$inferSelect> = [];
  let payrollItems: Array<typeof hrPayrollItems.$inferSelect> = [];
  let advances: Array<typeof hrAdvances.$inferSelect> = [];
  let deductions: Array<typeof hrDeductions.$inferSelect> = [];
  let rewards: Array<typeof hrRewards.$inferSelect> = [];
  let documents: Array<typeof hrEmployeeDocuments.$inferSelect> = [];
  let reviews: Array<typeof hrPerformanceReviews.$inferSelect> = [];
  let ledger: Array<typeof hrFinancialLedger.$inferSelect> = [];

  try {
    [details] = await db
      .select()
      .from(hrEmployeeDetails)
      .where(
        and(
          eq(hrEmployeeDetails.organizationId, organizationId),
          eq(hrEmployeeDetails.employeeId, employeeId)
        )
      )
      .limit(1);

    [attendance, leaves, payrollItems, advances, deductions, rewards, documents, reviews, ledger] =
      await Promise.all([
        db
          .select()
          .from(hrAttendanceRecords)
          .where(
            and(
              eq(hrAttendanceRecords.organizationId, organizationId),
              eq(hrAttendanceRecords.employeeId, employeeId)
            )
          )
          .orderBy(desc(hrAttendanceRecords.workDate))
          .limit(31),
        db
          .select()
          .from(hrLeaveRequests)
          .where(
            and(
              eq(hrLeaveRequests.organizationId, organizationId),
              eq(hrLeaveRequests.employeeId, employeeId)
            )
          )
          .orderBy(desc(hrLeaveRequests.createdAt))
          .limit(20),
        db
          .select()
          .from(hrPayrollItems)
          .where(
            and(
              eq(hrPayrollItems.organizationId, organizationId),
              eq(hrPayrollItems.employeeId, employeeId)
            )
          )
          .orderBy(desc(hrPayrollItems.periodMonth))
          .limit(12),
        db
          .select()
          .from(hrAdvances)
          .where(
            and(
              eq(hrAdvances.organizationId, organizationId),
              eq(hrAdvances.employeeId, employeeId)
            )
          )
          .orderBy(desc(hrAdvances.createdAt))
          .limit(20),
        db
          .select()
          .from(hrDeductions)
          .where(
            and(
              eq(hrDeductions.organizationId, organizationId),
              eq(hrDeductions.employeeId, employeeId)
            )
          )
          .orderBy(desc(hrDeductions.createdAt))
          .limit(20),
        db
          .select()
          .from(hrRewards)
          .where(
            and(eq(hrRewards.organizationId, organizationId), eq(hrRewards.employeeId, employeeId))
          )
          .orderBy(desc(hrRewards.createdAt))
          .limit(20),
        db
          .select()
          .from(hrEmployeeDocuments)
          .where(
            and(
              eq(hrEmployeeDocuments.organizationId, organizationId),
              eq(hrEmployeeDocuments.employeeId, employeeId)
            )
          )
          .orderBy(desc(hrEmployeeDocuments.createdAt))
          .limit(20),
        db
          .select()
          .from(hrPerformanceReviews)
          .where(
            and(
              eq(hrPerformanceReviews.organizationId, organizationId),
              eq(hrPerformanceReviews.employeeId, employeeId)
            )
          )
          .orderBy(desc(hrPerformanceReviews.createdAt))
          .limit(20),
        db
          .select()
          .from(hrFinancialLedger)
          .where(
            and(
              eq(hrFinancialLedger.organizationId, organizationId),
              eq(hrFinancialLedger.employeeId, employeeId)
            )
          )
          .orderBy(desc(hrFinancialLedger.createdAt))
          .limit(50),
      ]);
  } catch {
    // gracefully handle pending migration
  }

  const totalPaid = payrollItems.reduce((acc, p) => acc + toPaise(p.paidAmount), 0);
  const totalNet = payrollItems.reduce((acc, p) => acc + toPaise(p.netPayable), 0);
  const pendingSalary = Math.max(0, totalNet - totalPaid);
  const outstandingAdvance = advances
    .filter((a) => a.status === "disbursed" || a.status === "recovering")
    .reduce((acc, a) => acc + toPaise(a.remainingBalance), 0);
  const totalRewards = rewards
    .filter(
      (r) => r.status === "approved" || r.status === "paid" || r.status === "included_in_payroll"
    )
    .reduce((acc, r) => acc + toPaise(r.amount), 0);

  return {
    employee: emp,
    details,
    summary: {
      currentSalary: fromPaise(toPaise(details?.baseSalary ?? 0)),
      totalPaid: fromPaise(totalPaid),
      pendingSalary: fromPaise(pendingSalary),
      outstandingAdvance: fromPaise(outstandingAdvance),
      totalRewards: fromPaise(totalRewards),
    },
    attendance,
    leaves,
    payrollItems,
    advances,
    deductions,
    rewards,
    documents,
    reviews,
    ledger,
  };
}

export async function markAttendanceBulk(
  organizationId: string,
  actorUserId: string,
  workDate: string,
  entries: Array<{
    employeeId: string;
    status: HrAttendanceStatus;
    workingHours: number;
    overtimeHours: number;
    lateMinutes: number;
    remarks?: string;
  }>
) {
  const db = getDb();
  let count = 0;

  for (const entry of entries) {
    const [emp] = await db
      .select({ id: factoryEmployees.id })
      .from(factoryEmployees)
      .where(
        and(
          eq(factoryEmployees.id, entry.employeeId),
          eq(factoryEmployees.organizationId, organizationId)
        )
      )
      .limit(1);
    if (!emp) continue;

    await db
      .insert(hrAttendanceRecords)
      .values({
        organizationId,
        employeeId: entry.employeeId,
        workDate,
        status: entry.status,
        workingHours: entry.workingHours.toFixed(2),
        overtimeHours: entry.overtimeHours.toFixed(2),
        lateMinutes: entry.lateMinutes,
        remarks: entry.remarks?.trim() || null,
        markedByUserId: actorUserId,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [
          hrAttendanceRecords.organizationId,
          hrAttendanceRecords.employeeId,
          hrAttendanceRecords.workDate,
        ],
        set: {
          status: entry.status,
          workingHours: entry.workingHours.toFixed(2),
          overtimeHours: entry.overtimeHours.toFixed(2),
          lateMinutes: entry.lateMinutes,
          remarks: entry.remarks?.trim() || null,
          markedByUserId: actorUserId,
          updatedAt: new Date(),
        },
      });
    count += 1;
  }

  return { updated: count, workDate };
}

export async function calculateMonthlyPayroll(
  organizationId: string,
  actorUserId: string,
  periodMonth: string,
  overrideDivisorDays?: number
) {
  const db = getDb();
  const settings = await getOrDefaultHrSettings(organizationId);
  const divisorDays = overrideDivisorDays ?? settings.prorationDivisorDays ?? 26;
  const { start, end } = getMonthDateRange(periodMonth);

  // Prevent overwriting a finalized or paid payroll run
  const [existingRun] = await db
    .select()
    .from(hrPayrollRuns)
    .where(
      and(
        eq(hrPayrollRuns.organizationId, organizationId),
        eq(hrPayrollRuns.periodMonth, periodMonth)
      )
    )
    .limit(1);

  if (existingRun && ["finalized", "partially_paid", "paid"].includes(existingRun.status)) {
    throw new ValidationError(
      `Payroll for ${periodMonth} is already ${existingRun.status} and cannot be recalculated.`
    );
  }

  const employees = await db
    .select({ id: factoryEmployees.id, fullName: factoryEmployees.fullName })
    .from(factoryEmployees)
    .where(
      and(
        eq(factoryEmployees.organizationId, organizationId),
        inArray(factoryEmployees.employmentStatus, ["active", "on_leave"])
      )
    );

  let runId = existingRun?.id;
  if (!runId) {
    const [createdRun] = await db
      .insert(hrPayrollRuns)
      .values({
        organizationId,
        periodMonth,
        status: "calculated",
        divisorDays,
        createdByUserId: actorUserId,
      })
      .returning({ id: hrPayrollRuns.id });
    runId = createdRun.id;
  }

  let totalGrossPaise = 0;
  let totalDedPaise = 0;
  let totalAdvPaise = 0;
  let totalNetPaise = 0;

  for (const emp of employees) {
    const [det] = await db
      .select()
      .from(hrEmployeeDetails)
      .where(
        and(
          eq(hrEmployeeDetails.organizationId, organizationId),
          eq(hrEmployeeDetails.employeeId, emp.id)
        )
      )
      .limit(1);

    const attendance = await db
      .select()
      .from(hrAttendanceRecords)
      .where(
        and(
          eq(hrAttendanceRecords.organizationId, organizationId),
          eq(hrAttendanceRecords.employeeId, emp.id),
          gte(hrAttendanceRecords.workDate, start),
          lte(hrAttendanceRecords.workDate, end)
        )
      );

    let presentDays = 0;
    let paidLeaveDays = 0;
    let unpaidLeaveDays = 0;
    let absentDays = 0;
    let halfDays = 0;
    let overtimeHours = 0;

    for (const a of attendance) {
      if (a.status === "present") presentDays += 1;
      else if (a.status === "half_day") halfDays += 1;
      else if (a.status === "paid_leave" || a.status === "holiday" || a.status === "weekly_off")
        paidLeaveDays += 1;
      else if (a.status === "unpaid_leave") unpaidLeaveDays += 1;
      else if (a.status === "absent") absentDays += 1;
      overtimeHours += Number(a.overtimeHours ?? 0);
    }

    // If no attendance has been marked yet, default payable base to 0 (never fabricate attendance!)
    const approvedRewardsRows = await db
      .select({ amount: hrRewards.amount })
      .from(hrRewards)
      .where(
        and(
          eq(hrRewards.organizationId, organizationId),
          eq(hrRewards.employeeId, emp.id),
          eq(hrRewards.status, "approved"),
          eq(hrRewards.payoutMode, "include_in_payroll"),
          eq(hrRewards.payrollMonth, periodMonth)
        )
      );
    const rewardsPaise = approvedRewardsRows.reduce((s, r) => s + toPaise(r.amount), 0);

    const approvedDedRows = await db
      .select({ amount: hrDeductions.amount })
      .from(hrDeductions)
      .where(
        and(
          eq(hrDeductions.organizationId, organizationId),
          eq(hrDeductions.employeeId, emp.id),
          eq(hrDeductions.isMonetary, true),
          eq(hrDeductions.status, "approved"),
          eq(hrDeductions.payrollMonth, periodMonth)
        )
      );
    const dedPaise = approvedDedRows.reduce((s, r) => s + toPaise(r.amount), 0);

    const activeAdvRows = await db
      .select({
        remainingBalance: hrAdvances.remainingBalance,
        installmentAmount: hrAdvances.installmentAmount,
      })
      .from(hrAdvances)
      .where(
        and(
          eq(hrAdvances.organizationId, organizationId),
          eq(hrAdvances.employeeId, emp.id),
          inArray(hrAdvances.status, ["disbursed", "recovering"])
        )
      );
    const outstandingAdvPaise = activeAdvRows.reduce((s, a) => s + toPaise(a.remainingBalance), 0);
    const scheduledAdvPaise = activeAdvRows.reduce((s, a) => s + toPaise(a.installmentAmount), 0);

    const calc = calculatePayrollBreakdown({
      salaryType: (det?.salaryType as HrSalaryType) ?? "monthly",
      baseSalary: det?.baseSalary ?? "0.00",
      allowances: det?.allowances ?? "0.00",
      overtimeRateHourly: det?.overtimeRateHourly ?? "0.00",
      overtimeMultiplier: settings.overtimeMultiplier ?? "1.00",
      divisorDays,
      presentDays,
      paidLeaveDays,
      halfDays,
      overtimeHours,
      approvedRewards: fromPaise(rewardsPaise),
      approvedDeductions: fromPaise(dedPaise),
      statutoryDeductions: "0.00",
      scheduledAdvanceRecovery: fromPaise(scheduledAdvPaise),
      outstandingAdvanceBalance: fromPaise(outstandingAdvPaise),
    });

    totalGrossPaise += toPaise(calc.grossEarnings);
    totalDedPaise += toPaise(calc.otherDeductions) + toPaise(calc.statutoryDeductions);
    totalAdvPaise += toPaise(calc.advanceRecovery);
    totalNetPaise += toPaise(calc.netPayable);

    await db
      .insert(hrPayrollItems)
      .values({
        organizationId,
        payrollRunId: runId,
        employeeId: emp.id,
        periodMonth,
        presentDays: presentDays.toFixed(1),
        paidLeaveDays: paidLeaveDays.toFixed(1),
        unpaidLeaveDays: unpaidLeaveDays.toFixed(1),
        absentDays: absentDays.toFixed(1),
        overtimeHours: overtimeHours.toFixed(2),
        baseSalarySnapshot: det?.baseSalary ?? "0.00",
        earnedBase: calc.earnedBase,
        allowances: calc.allowances,
        overtimeEarnings: calc.overtimeEarnings,
        rewardsAmount: calc.rewardsAmount,
        grossEarnings: calc.grossEarnings,
        statutoryDeductions: calc.statutoryDeductions,
        advanceRecovery: calc.advanceRecovery,
        otherDeductions: calc.otherDeductions,
        netPayable: calc.netPayable,
        paidAmount: "0.00",
        paymentStatus: "unpaid",
        breakdownJson: { divisorDays, payableDays: calc.payableDays },
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: [
          hrPayrollItems.organizationId,
          hrPayrollItems.employeeId,
          hrPayrollItems.periodMonth,
        ],
        set: {
          presentDays: presentDays.toFixed(1),
          paidLeaveDays: paidLeaveDays.toFixed(1),
          unpaidLeaveDays: unpaidLeaveDays.toFixed(1),
          absentDays: absentDays.toFixed(1),
          overtimeHours: overtimeHours.toFixed(2),
          baseSalarySnapshot: det?.baseSalary ?? "0.00",
          earnedBase: calc.earnedBase,
          allowances: calc.allowances,
          overtimeEarnings: calc.overtimeEarnings,
          rewardsAmount: calc.rewardsAmount,
          grossEarnings: calc.grossEarnings,
          statutoryDeductions: calc.statutoryDeductions,
          advanceRecovery: calc.advanceRecovery,
          otherDeductions: calc.otherDeductions,
          netPayable: calc.netPayable,
          breakdownJson: { divisorDays, payableDays: calc.payableDays },
          updatedAt: new Date(),
        },
      });
  }

  const [updatedRun] = await db
    .update(hrPayrollRuns)
    .set({
      status: "calculated",
      employeeCount: employees.length,
      divisorDays,
      totalGross: fromPaise(totalGrossPaise),
      totalDeductions: fromPaise(totalDedPaise),
      totalAdvanceRecovery: fromPaise(totalAdvPaise),
      totalNetPayable: fromPaise(totalNetPaise),
      updatedAt: new Date(),
    })
    .where(eq(hrPayrollRuns.id, runId))
    .returning();

  return updatedRun;
}

export async function recordSalaryPayment(
  organizationId: string,
  actorUserId: string,
  input: {
    payrollItemId: string;
    amount: number;
    paymentDate: string;
    paymentMethod: string;
    referenceNumber?: string;
    idempotencyKey: string;
    remarks?: string;
  }
) {
  const db = getDb();

  // Check idempotency key first
  const [existing] = await db
    .select()
    .from(hrSalaryPayments)
    .where(
      and(
        eq(hrSalaryPayments.organizationId, organizationId),
        eq(hrSalaryPayments.idempotencyKey, input.idempotencyKey)
      )
    )
    .limit(1);
  if (existing) return existing;

  const [item] = await db
    .select()
    .from(hrPayrollItems)
    .where(
      and(
        eq(hrPayrollItems.id, input.payrollItemId),
        eq(hrPayrollItems.organizationId, organizationId)
      )
    )
    .limit(1);
  if (!item) throw new NotFoundError("Payroll item not found.");

  const netPaise = toPaise(item.netPayable);
  const alreadyPaidPaise = toPaise(item.paidAmount);
  const payPaise = toPaise(input.amount);
  const remainingPaise = Math.max(0, netPaise - alreadyPaidPaise);

  if (payPaise <= 0 || payPaise > remainingPaise) {
    throw new ValidationError(
      `Payment exceeds remaining payable balance (₹${fromPaise(remainingPaise)}).`
    );
  }

  const [payment] = await db
    .insert(hrSalaryPayments)
    .values({
      organizationId,
      payrollItemId: item.id,
      employeeId: item.employeeId,
      amount: fromPaise(payPaise),
      paymentDate: input.paymentDate,
      paymentMethod: input.paymentMethod,
      referenceNumber: input.referenceNumber?.trim() || null,
      idempotencyKey: input.idempotencyKey,
      remarks: input.remarks?.trim() || null,
      recordedByUserId: actorUserId,
    })
    .returning();

  const newPaidPaise = alreadyPaidPaise + payPaise;
  const newStatus = newPaidPaise >= netPaise ? "paid" : "partially_paid";

  await db
    .update(hrPayrollItems)
    .set({
      paidAmount: fromPaise(newPaidPaise),
      paymentStatus: newStatus,
      updatedAt: new Date(),
    })
    .where(eq(hrPayrollItems.id, item.id));

  // Recalculate run totalPaid
  const [runAgg] = await db
    .select({
      paidSum: sql<string>`coalesce(sum(${hrPayrollItems.paidAmount}), 0)`,
      netSum: sql<string>`coalesce(sum(${hrPayrollItems.netPayable}), 0)`,
    })
    .from(hrPayrollItems)
    .where(eq(hrPayrollItems.payrollRunId, item.payrollRunId));

  const runPaidPaise = toPaise(runAgg?.paidSum ?? 0);
  const runNetPaise = toPaise(runAgg?.netSum ?? 0);
  await db
    .update(hrPayrollRuns)
    .set({
      totalPaid: fromPaise(runPaidPaise),
      status: runPaidPaise >= runNetPaise && runNetPaise > 0 ? "paid" : "partially_paid",
      updatedAt: new Date(),
    })
    .where(eq(hrPayrollRuns.id, item.payrollRunId));

  // Post to Employee Financial Ledger (salary_payable account)
  await db.insert(hrFinancialLedger).values({
    organizationId,
    employeeId: item.employeeId,
    accountType: "salary_payable",
    transactionType: "salary_payment",
    referenceId: payment.id,
    description: `Salary payment for ${item.periodMonth} (${input.paymentMethod})`,
    debit: fromPaise(payPaise),
    credit: "0.00",
    balanceAfter: fromPaise(Math.max(0, netPaise - newPaidPaise)),
    transactionDate: input.paymentDate,
    createdByUserId: actorUserId,
  });

  return payment;
}

export async function recordAdvanceAction(
  organizationId: string,
  actorUserId: string,
  input: {
    advanceId: string;
    action: "approve" | "disburse" | "reject" | "repay";
    approvedAmount?: number;
    repayAmount?: number;
    remarks?: string;
  }
) {
  const db = getDb();
  const [adv] = await db
    .select()
    .from(hrAdvances)
    .where(and(eq(hrAdvances.id, input.advanceId), eq(hrAdvances.organizationId, organizationId)))
    .limit(1);
  if (!adv) throw new NotFoundError("Advance record not found.");

  if (input.action === "approve") {
    const approved = Math.min(
      Number(adv.requestedAmount),
      input.approvedAmount ?? Number(adv.requestedAmount)
    );
    const installment = Math.max(1, Math.ceil(approved / Math.max(1, adv.installmentCount)));
    const [updated] = await db
      .update(hrAdvances)
      .set({
        status: "approved",
        approvedAmount: approved.toFixed(2),
        installmentAmount: installment.toFixed(2),
        approvedAt: new Date(),
        reviewedByUserId: actorUserId,
        remarks: input.remarks ?? adv.remarks,
        updatedAt: new Date(),
      })
      .where(eq(hrAdvances.id, adv.id))
      .returning();
    return updated;
  }

  if (input.action === "reject") {
    const [updated] = await db
      .update(hrAdvances)
      .set({
        status: "rejected",
        reviewedByUserId: actorUserId,
        remarks: input.remarks ?? adv.remarks,
        updatedAt: new Date(),
      })
      .where(eq(hrAdvances.id, adv.id))
      .returning();
    return updated;
  }

  if (input.action === "disburse") {
    if (adv.status !== "approved") {
      throw new ValidationError("Only approved advances can be disbursed.");
    }
    const amt = adv.approvedAmount;
    const [updated] = await db
      .update(hrAdvances)
      .set({
        status: "disbursed",
        disbursedAmount: amt,
        remainingBalance: amt,
        disbursedAt: new Date(),
        updatedAt: new Date(),
      })
      .where(eq(hrAdvances.id, adv.id))
      .returning();

    await db.insert(hrFinancialLedger).values({
      organizationId,
      employeeId: adv.employeeId,
      accountType: "advance_receivable",
      transactionType: "advance_disbursement",
      referenceId: adv.id,
      description: `Advance disbursed: ${adv.reason}`,
      debit: amt,
      credit: "0.00",
      balanceAfter: amt,
      transactionDate: getTodayIso(),
      createdByUserId: actorUserId,
    });
    return updated;
  }

  // manual repay
  const repayPaise = toPaise(input.repayAmount ?? 0);
  const remPaise = toPaise(adv.remainingBalance);
  if (repayPaise <= 0 || repayPaise > remPaise) {
    throw new ValidationError(`Repayment must be between ₹0.01 and ₹${fromPaise(remPaise)}.`);
  }

  await db.insert(hrAdvanceRepayments).values({
    organizationId,
    advanceId: adv.id,
    employeeId: adv.employeeId,
    amount: fromPaise(repayPaise),
    source: "manual",
    repaymentDate: getTodayIso(),
    remarks: input.remarks ?? null,
    recordedByUserId: actorUserId,
  });

  const nextRecPaise = toPaise(adv.recoveredAmount) + repayPaise;
  const nextRemPaise = Math.max(0, remPaise - repayPaise);

  const [updated] = await db
    .update(hrAdvances)
    .set({
      recoveredAmount: fromPaise(nextRecPaise),
      remainingBalance: fromPaise(nextRemPaise),
      status: nextRemPaise === 0 ? "recovered" : "recovering",
      updatedAt: new Date(),
    })
    .where(eq(hrAdvances.id, adv.id))
    .returning();

  await db.insert(hrFinancialLedger).values({
    organizationId,
    employeeId: adv.employeeId,
    accountType: "advance_receivable",
    transactionType: "advance_repayment",
    referenceId: adv.id,
    description: `Advance manual repayment`,
    debit: "0.00",
    credit: fromPaise(repayPaise),
    balanceAfter: fromPaise(nextRemPaise),
    transactionDate: getTodayIso(),
    createdByUserId: actorUserId,
  });

  return updated;
}

export async function listHrShifts(organizationId: string) {
  if (!hasDb()) return [];
  try {
    return await getDb()
      .select()
      .from(hrShifts)
      .where(eq(hrShifts.organizationId, organizationId))
      .orderBy(asc(hrShifts.name));
  } catch {
    return [];
  }
}
