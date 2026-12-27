import "server-only";
import { and, asc, desc, eq, gte, lte, sql } from "drizzle-orm";
import { getDb } from "@/server/db/client";
import {
  factoryDepartments,
  factoryEmployees,
  hrAttendanceRecords,
  hrEmployeeDetails,
  hrSettings,
  hrShifts,
  securityEvents,
} from "@/server/db/schema";
import {
  getCurrentMonthKey,
  getMonthDateRange,
  getOrDefaultHrSettings,
  getTodayIso,
} from "@/modules/manufacturing/hr-service";

export interface AttendanceRegisterRow {
  employeeId: string;
  employeeCode: string;
  fullName: string;
  departmentId: string | null;
  departmentName: string;
  shiftId: string | null;
  shiftName: string;
  status: string;
  checkInAt: string | null;
  checkOutAt: string | null;
  workingHours: string;
  overtimeHours: string;
  lateMinutes: number;
  earlyDepartureMinutes: number;
  remarks: string | null;
}

export interface MonthlyChartPoint {
  day: number;
  date: string;
  present: number;
  absent: number;
  halfDay: number;
  leave: number;
  late: number;
}

export interface AttendanceDashboardData {
  selectedDate: string;
  selectedMonth: string;
  summary: {
    totalScheduled: number;
    present: number;
    absent: number;
    late: number;
    halfDay: number;
    onLeave: number;
    weeklyOff: number;
    holiday: number;
    notMarked: number;
    missingPunch: number;
    attendancePct: number;
  };
  departments: Array<{ id: string; name: string }>;
  shifts: Array<{
    id: string;
    name: string;
    startTime: string;
    endTime: string;
    breakMinutes: number;
    graceMinutes: number;
    workingHours: string;
    isOvernight: boolean;
    assignedCount: number;
    presentCount: number;
  }>;
  rules: {
    gracePeriodMinutes: number;
    overtimeMultiplier: string;
    weeklyOffDay: string;
    monetaryDeductionsEnabled: boolean;
    prorationDivisorDays: number;
    employeeCodePrefix: string;
    payrollFrequency: string;
    salaryPayDay: number;
  };
  monthlySeries: MonthlyChartPoint[];
  register: AttendanceRegisterRow[];
  auditLogs: Array<{
    id: string;
    eventType: string;
    outcome: string;
    createdAt: string;
    metadata: Record<string, unknown> | null;
  }>;
}

function isIsoDate(val: string | undefined): val is string {
  return Boolean(val && /^\d{4}-\d{2}-\d{2}$/.test(val));
}

function isMonthKey(val: string | undefined): val is string {
  return Boolean(val && /^\d{4}-\d{2}$/.test(val));
}

/**
 * Loads tenant-scoped real attendance manager data from PostgreSQL.
 * Zero dummy records, zero fake device states.
 */
export async function getAttendanceManagerData(
  organizationId: string,
  options?: { date?: string; month?: string }
): Promise<AttendanceDashboardData> {
  const db = getDb();
  const selectedDate = isIsoDate(options?.date) ? options.date : getTodayIso();
  const selectedMonth = isMonthKey(options?.month) ? options.month : getCurrentMonthKey();
  const { start: monthStart, end: monthEnd } = getMonthDateRange(selectedMonth);

  const [employees, departments, shifts, dayRecords, monthRecords, settings, logs] =
    await Promise.all([
      db
        .select({
          id: factoryEmployees.id,
          employeeCode: factoryEmployees.employeeCode,
          fullName: factoryEmployees.fullName,
          departmentId: factoryEmployees.departmentId,
          shiftId: hrEmployeeDetails.shiftId,
        })
        .from(factoryEmployees)
        .leftJoin(hrEmployeeDetails, eq(hrEmployeeDetails.employeeId, factoryEmployees.id))
        .where(
          and(
            eq(factoryEmployees.organizationId, organizationId),
            eq(factoryEmployees.employmentStatus, "active")
          )
        )
        .orderBy(asc(factoryEmployees.employeeCode))
        .catch(() => []),
      db
        .select({ id: factoryDepartments.id, name: factoryDepartments.name })
        .from(factoryDepartments)
        .where(eq(factoryDepartments.organizationId, organizationId))
        .orderBy(asc(factoryDepartments.name))
        .catch(() => []),
      db
        .select({
          id: hrShifts.id,
          name: hrShifts.name,
          startTime: hrShifts.startTime,
          endTime: hrShifts.endTime,
          breakMinutes: hrShifts.breakMinutes,
          graceMinutes: hrShifts.graceMinutes,
          workingHours: hrShifts.workingHours,
          isOvernight: hrShifts.isOvernight,
        })
        .from(hrShifts)
        .where(and(eq(hrShifts.organizationId, organizationId), eq(hrShifts.isActive, true)))
        .orderBy(asc(hrShifts.startTime))
        .catch(() => []),
      db
        .select({
          employeeId: hrAttendanceRecords.employeeId,
          shiftId: hrAttendanceRecords.shiftId,
          status: hrAttendanceRecords.status,
          checkInAt: hrAttendanceRecords.checkInAt,
          checkOutAt: hrAttendanceRecords.checkOutAt,
          workingHours: hrAttendanceRecords.workingHours,
          overtimeHours: hrAttendanceRecords.overtimeHours,
          lateMinutes: hrAttendanceRecords.lateMinutes,
          earlyDepartureMinutes: hrAttendanceRecords.earlyDepartureMinutes,
          remarks: hrAttendanceRecords.remarks,
        })
        .from(hrAttendanceRecords)
        .where(
          and(
            eq(hrAttendanceRecords.organizationId, organizationId),
            eq(hrAttendanceRecords.workDate, selectedDate)
          )
        )
        .catch(() => []),
      db
        .select({
          workDate: hrAttendanceRecords.workDate,
          status: hrAttendanceRecords.status,
          lateMinutes: hrAttendanceRecords.lateMinutes,
        })
        .from(hrAttendanceRecords)
        .where(
          and(
            eq(hrAttendanceRecords.organizationId, organizationId),
            gte(hrAttendanceRecords.workDate, monthStart),
            lte(hrAttendanceRecords.workDate, monthEnd)
          )
        )
        .catch(() => []),
      getOrDefaultHrSettings(organizationId).catch(() => ({
        gracePeriodMinutes: 15,
        overtimeMultiplier: "1.50",
        weeklyOffDay: "sunday",
        monetaryDeductionsEnabled: false,
        prorationDivisorDays: 30,
        employeeCodePrefix: "EMP",
        payrollFrequency: "monthly",
        salaryPayDay: 5,
      })),
      db
        .select({
          id: securityEvents.id,
          eventType: securityEvents.eventType,
          outcome: securityEvents.outcome,
          createdAt: securityEvents.createdAt,
          metadata: securityEvents.metadata,
        })
        .from(securityEvents)
        .where(
          and(
            eq(securityEvents.organizationId, organizationId),
            sql`(${securityEvents.eventType} LIKE 'factory.hr.%' OR ${securityEvents.eventType} LIKE 'factory.attendance.%')`
          )
        )
        .orderBy(desc(securityEvents.createdAt))
        .limit(25)
        .catch(() => []),
    ]);

  const deptMap = new Map(departments.map((d) => [d.id, d.name]));
  const shiftMap = new Map(shifts.map((s) => [s.id, s.name]));
  const recordByEmp = new Map(dayRecords.map((r) => [r.employeeId, r]));

  let present = 0;
  let absent = 0;
  let late = 0;
  let halfDay = 0;
  let onLeave = 0;
  let weeklyOff = 0;
  let holiday = 0;
  let notMarked = 0;
  let missingPunch = 0;

  const shiftAssignedCount = new Map<string, number>();
  const shiftPresentCount = new Map<string, number>();

  const register: AttendanceRegisterRow[] = employees.map((emp) => {
    const rec = recordByEmp.get(emp.id);
    const effectiveShiftId = rec?.shiftId ?? emp.shiftId ?? null;
    if (effectiveShiftId) {
      shiftAssignedCount.set(effectiveShiftId, (shiftAssignedCount.get(effectiveShiftId) ?? 0) + 1);
    }

    const status = rec?.status ?? "not_marked";
    if (status === "present") {
      present += 1;
      if (effectiveShiftId) {
        shiftPresentCount.set(effectiveShiftId, (shiftPresentCount.get(effectiveShiftId) ?? 0) + 1);
      }
    } else if (status === "absent") absent += 1;
    else if (status === "half_day") {
      halfDay += 1;
      if (effectiveShiftId) {
        shiftPresentCount.set(effectiveShiftId, (shiftPresentCount.get(effectiveShiftId) ?? 0) + 1);
      }
    } else if (status === "paid_leave" || status === "unpaid_leave") onLeave += 1;
    else if (status === "weekly_off") weeklyOff += 1;
    else if (status === "holiday") holiday += 1;
    else notMarked += 1;

    if ((rec?.lateMinutes ?? 0) > 0) late += 1;
    if (rec?.checkInAt && !rec?.checkOutAt) missingPunch += 1;

    return {
      employeeId: emp.id,
      employeeCode: emp.employeeCode,
      fullName: emp.fullName,
      departmentId: emp.departmentId,
      departmentName: (emp.departmentId && deptMap.get(emp.departmentId)) || "Unassigned",
      shiftId: effectiveShiftId,
      shiftName: (effectiveShiftId && shiftMap.get(effectiveShiftId)) || "General",
      status,
      checkInAt: rec?.checkInAt ? rec.checkInAt.toISOString() : null,
      checkOutAt: rec?.checkOutAt ? rec.checkOutAt.toISOString() : null,
      workingHours: rec?.workingHours ?? "0.00",
      overtimeHours: rec?.overtimeHours ?? "0.00",
      lateMinutes: rec?.lateMinutes ?? 0,
      earlyDepartureMinutes: rec?.earlyDepartureMinutes ?? 0,
      remarks: rec?.remarks ?? null,
    };
  });

  const totalScheduled = employees.length;
  const attendancePct =
    totalScheduled > 0
      ? Number((((present + halfDay * 0.5) / totalScheduled) * 100).toFixed(1))
      : 0;

  // Build monthly chart points strictly from real hrAttendanceRecords
  const [yr, mo] = selectedMonth.split("-").map(Number);
  const daysInMonth = yr && mo ? new Date(yr, mo, 0).getDate() : 30;
  const monthBuckets = new Map<string, MonthlyChartPoint>();
  for (let d = 1; d <= daysInMonth; d++) {
    const dateKey = `${selectedMonth}-${String(d).padStart(2, "0")}`;
    monthBuckets.set(dateKey, {
      day: d,
      date: dateKey,
      present: 0,
      absent: 0,
      halfDay: 0,
      leave: 0,
      late: 0,
    });
  }

  for (const row of monthRecords) {
    const bucket = monthBuckets.get(String(row.workDate));
    if (!bucket) continue;
    if (row.status === "present") bucket.present += 1;
    else if (row.status === "absent") bucket.absent += 1;
    else if (row.status === "half_day") bucket.halfDay += 1;
    else if (row.status === "paid_leave" || row.status === "unpaid_leave") bucket.leave += 1;
    if ((row.lateMinutes ?? 0) > 0) bucket.late += 1;
  }

  return {
    selectedDate,
    selectedMonth,
    summary: {
      totalScheduled,
      present,
      absent,
      late,
      halfDay,
      onLeave,
      weeklyOff,
      holiday,
      notMarked,
      missingPunch,
      attendancePct,
    },
    departments,
    shifts: shifts.map((s) => ({
      ...s,
      assignedCount: shiftAssignedCount.get(s.id) ?? 0,
      presentCount: shiftPresentCount.get(s.id) ?? 0,
    })),
    rules: {
      gracePeriodMinutes: settings.gracePeriodMinutes,
      overtimeMultiplier: String(settings.overtimeMultiplier),
      weeklyOffDay: settings.weeklyOffDay,
      monetaryDeductionsEnabled: settings.monetaryDeductionsEnabled,
      prorationDivisorDays: settings.prorationDivisorDays,
      employeeCodePrefix: settings.employeeCodePrefix,
      payrollFrequency: settings.payrollFrequency,
      salaryPayDay: settings.salaryPayDay,
    },
    monthlySeries: Array.from(monthBuckets.values()),
    register,
    auditLogs: logs.map((l) => ({
      id: l.id,
      eventType: l.eventType,
      outcome: l.outcome,
      createdAt: l.createdAt.toISOString(),
      metadata: (l.metadata as Record<string, unknown> | null) ?? null,
    })),
  };
}

export async function getRawAttendanceSettingsRow(organizationId: string) {
  const db = getDb();
  const [row] = await db
    .select()
    .from(hrSettings)
    .where(eq(hrSettings.organizationId, organizationId))
    .limit(1);
  return row ?? null;
}
