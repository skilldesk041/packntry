import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  date,
  index,
  integer,
  jsonb,
  numeric,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from "drizzle-orm/pg-core";
import { manufacturingSchema } from "@/server/db/schema/namespaces";
import { organizations } from "@/server/db/schema/platform/organizations";
import { users } from "@/server/db/schema/platform/users";
import { factoryEmployees } from "@/server/db/schema/manufacturing/factory";

export const HR_EMPLOYMENT_TYPES = [
  "permanent",
  "temporary",
  "contractual",
  "part_time",
  "daily_wage",
  "piece_rate",
  "intern",
] as const;
export type HrEmploymentType = (typeof HR_EMPLOYMENT_TYPES)[number];

export const HR_SALARY_TYPES = ["monthly", "daily", "hourly", "piece_rate"] as const;
export type HrSalaryType = (typeof HR_SALARY_TYPES)[number];

export const HR_ATTENDANCE_STATUSES = [
  "present",
  "absent",
  "half_day",
  "paid_leave",
  "unpaid_leave",
  "weekly_off",
  "holiday",
  "not_marked",
] as const;
export type HrAttendanceStatus = (typeof HR_ATTENDANCE_STATUSES)[number];

export const HR_LEAVE_STATUSES = ["pending", "approved", "rejected", "cancelled"] as const;
export type HrLeaveStatus = (typeof HR_LEAVE_STATUSES)[number];

export const HR_PAYROLL_STATUSES = [
  "draft",
  "calculated",
  "under_review",
  "approved",
  "finalized",
  "partially_paid",
  "paid",
  "cancelled",
] as const;
export type HrPayrollStatus = (typeof HR_PAYROLL_STATUSES)[number];

export const HR_ADVANCE_STATUSES = [
  "requested",
  "approved",
  "disbursed",
  "recovering",
  "recovered",
  "rejected",
  "cancelled",
] as const;
export type HrAdvanceStatus = (typeof HR_ADVANCE_STATUSES)[number];

export const HR_DEDUCTION_STATUSES = [
  "pending",
  "disputed",
  "approved",
  "rejected",
  "applied",
  "cancelled",
] as const;
export type HrDeductionStatus = (typeof HR_DEDUCTION_STATUSES)[number];

export const HR_REWARD_STATUSES = [
  "pending",
  "approved",
  "rejected",
  "paid",
  "included_in_payroll",
] as const;
export type HrRewardStatus = (typeof HR_REWARD_STATUSES)[number];

export const HR_DOC_STATUSES = ["pending", "verified", "rejected", "expired"] as const;
export type HrDocStatus = (typeof HR_DOC_STATUSES)[number];

export const HR_LEDGER_ACCOUNTS = ["salary_payable", "advance_receivable"] as const;
export type HrLedgerAccount = (typeof HR_LEDGER_ACCOUNTS)[number];

export const hrDesignations = manufacturingSchema.table(
  "hr_designations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    name: text("name").notNull(),
    code: text("code").notNull(),
    description: text("description"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_hr_designations_org_code").on(table.organizationId, table.code),
    index("idx_hr_designations_org").on(table.organizationId),
  ]
);

export const hrShifts = manufacturingSchema.table(
  "hr_shifts",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    name: text("name").notNull(),
    startTime: text("start_time").notNull(),
    endTime: text("end_time").notNull(),
    breakMinutes: integer("break_minutes").notNull().default(30),
    workingHours: numeric("working_hours", { precision: 5, scale: 2 }).notNull().default("8.00"),
    graceMinutes: integer("grace_minutes").notNull().default(15),
    weeklyOffDay: text("weekly_off_day").notNull().default("sunday"),
    overtimeEligible: boolean("overtime_eligible").notNull().default(true),
    isOvernight: boolean("is_overnight").notNull().default(false),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_hr_shifts_org_name").on(table.organizationId, table.name),
    index("idx_hr_shifts_org").on(table.organizationId),
  ]
);

export const hrEmployeeDetails = manufacturingSchema.table(
  "hr_employee_details",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => factoryEmployees.id, { onDelete: "cascade", onUpdate: "cascade" }),
    dateOfBirth: date("date_of_birth"),
    gender: text("gender"),
    address: text("address"),
    emergencyContactName: text("emergency_contact_name"),
    emergencyContactPhone: text("emergency_contact_phone"),
    emergencyContactRelation: text("emergency_contact_relation"),
    employmentType: text("employment_type")
      .$type<HrEmploymentType>()
      .notNull()
      .default("permanent"),
    workLocation: text("work_location"),
    shiftId: uuid("shift_id").references(() => hrShifts.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    weeklyOffDay: text("weekly_off_day").notNull().default("sunday"),
    probationEndDate: date("probation_end_date"),
    contractStartDate: date("contract_start_date"),
    contractEndDate: date("contract_end_date"),
    salaryType: text("salary_type").$type<HrSalaryType>().notNull().default("monthly"),
    baseSalary: numeric("base_salary", { precision: 14, scale: 2 }).notNull().default("0.00"),
    allowances: numeric("allowances", { precision: 14, scale: 2 }).notNull().default("0.00"),
    overtimeEligible: boolean("overtime_eligible").notNull().default(true),
    overtimeRateHourly: numeric("overtime_rate_hourly", { precision: 10, scale: 2 })
      .notNull()
      .default("0.00"),
    salaryEffectiveDate: date("salary_effective_date"),
    bankAccountHolder: text("bank_account_holder"),
    bankName: text("bank_name"),
    bankAccountNumberMasked: text("bank_account_number_masked"),
    bankIfsc: text("bank_ifsc"),
    paymentPreference: text("payment_preference").notNull().default("bank_transfer"),
    archivedAt: timestamp("archived_at", { withTimezone: true, mode: "date" }),
    exitDate: date("exit_date"),
    exitReason: text("exit_reason"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_hr_employee_details_employee").on(table.employeeId),
    index("idx_hr_employee_details_org").on(table.organizationId),
    check("chk_hr_emp_details_base_salary", sql`${table.baseSalary} >= 0`),
    check("chk_hr_emp_details_allowances", sql`${table.allowances} >= 0`),
  ]
);

export const hrAttendanceRecords = manufacturingSchema.table(
  "hr_attendance_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => factoryEmployees.id, { onDelete: "cascade", onUpdate: "cascade" }),
    workDate: date("work_date").notNull(),
    status: text("status").$type<HrAttendanceStatus>().notNull().default("not_marked"),
    shiftId: uuid("shift_id").references(() => hrShifts.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    checkInAt: timestamp("check_in_at", { withTimezone: true, mode: "date" }),
    checkOutAt: timestamp("check_out_at", { withTimezone: true, mode: "date" }),
    workingHours: numeric("working_hours", { precision: 5, scale: 2 }).notNull().default("0.00"),
    overtimeHours: numeric("overtime_hours", { precision: 5, scale: 2 }).notNull().default("0.00"),
    lateMinutes: integer("late_minutes").notNull().default(0),
    earlyDepartureMinutes: integer("early_departure_minutes").notNull().default(0),
    remarks: text("remarks"),
    markedByUserId: uuid("marked_by_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_hr_attendance_org_emp_date").on(
      table.organizationId,
      table.employeeId,
      table.workDate
    ),
    index("idx_hr_attendance_org_date").on(table.organizationId, table.workDate),
    index("idx_hr_attendance_emp_date").on(table.employeeId, table.workDate),
  ]
);

export const hrLeaveTypes = manufacturingSchema.table(
  "hr_leave_types",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    code: text("code").notNull(),
    name: text("name").notNull(),
    isPaid: boolean("is_paid").notNull().default(true),
    annualQuota: numeric("annual_quota", { precision: 5, scale: 1 }).notNull().default("12.0"),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("uq_hr_leave_types_org_code").on(table.organizationId, table.code)]
);

export const hrLeaveRequests = manufacturingSchema.table(
  "hr_leave_requests",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => factoryEmployees.id, { onDelete: "cascade", onUpdate: "cascade" }),
    leaveType: text("leave_type").notNull().default("casual"),
    isPaid: boolean("is_paid").notNull().default(true),
    startDate: date("start_date").notNull(),
    endDate: date("end_date").notNull(),
    totalDays: numeric("total_days", { precision: 5, scale: 1 }).notNull().default("1.0"),
    isHalfDay: boolean("is_half_day").notNull().default(false),
    reason: text("reason").notNull(),
    status: text("status").$type<HrLeaveStatus>().notNull().default("pending"),
    reviewedByUserId: uuid("reviewed_by_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    reviewRemarks: text("review_remarks"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true, mode: "date" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_hr_leave_org_status").on(table.organizationId, table.status),
    index("idx_hr_leave_emp").on(table.employeeId),
  ]
);

export const hrHolidays = manufacturingSchema.table(
  "hr_holidays",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    holidayDate: date("holiday_date").notNull(),
    name: text("name").notNull(),
    isOptional: boolean("is_optional").notNull().default(false),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("uq_hr_holidays_org_date").on(table.organizationId, table.holidayDate)]
);

export const hrPayrollRuns = manufacturingSchema.table(
  "hr_payroll_runs",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    periodMonth: text("period_month").notNull(),
    status: text("status").$type<HrPayrollStatus>().notNull().default("draft"),
    employeeCount: integer("employee_count").notNull().default(0),
    totalGross: numeric("total_gross", { precision: 16, scale: 2 }).notNull().default("0.00"),
    totalDeductions: numeric("total_deductions", { precision: 16, scale: 2 })
      .notNull()
      .default("0.00"),
    totalAdvanceRecovery: numeric("total_advance_recovery", { precision: 16, scale: 2 })
      .notNull()
      .default("0.00"),
    totalNetPayable: numeric("total_net_payable", { precision: 16, scale: 2 })
      .notNull()
      .default("0.00"),
    totalPaid: numeric("total_paid", { precision: 16, scale: 2 }).notNull().default("0.00"),
    divisorDays: integer("divisor_days").notNull().default(26),
    approvedByUserId: uuid("approved_by_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    approvedAt: timestamp("approved_at", { withTimezone: true, mode: "date" }),
    finalizedAt: timestamp("finalized_at", { withTimezone: true, mode: "date" }),
    createdByUserId: uuid("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_hr_payroll_runs_org_month").on(table.organizationId, table.periodMonth),
    index("idx_hr_payroll_runs_org_status").on(table.organizationId, table.status),
  ]
);

export const hrPayrollItems = manufacturingSchema.table(
  "hr_payroll_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    payrollRunId: uuid("payroll_run_id")
      .notNull()
      .references(() => hrPayrollRuns.id, { onDelete: "cascade", onUpdate: "cascade" }),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => factoryEmployees.id, { onDelete: "restrict", onUpdate: "cascade" }),
    periodMonth: text("period_month").notNull(),
    presentDays: numeric("present_days", { precision: 5, scale: 1 }).notNull().default("0.0"),
    paidLeaveDays: numeric("paid_leave_days", { precision: 5, scale: 1 }).notNull().default("0.0"),
    unpaidLeaveDays: numeric("unpaid_leave_days", { precision: 5, scale: 1 })
      .notNull()
      .default("0.0"),
    absentDays: numeric("absent_days", { precision: 5, scale: 1 }).notNull().default("0.0"),
    overtimeHours: numeric("overtime_hours", { precision: 6, scale: 2 }).notNull().default("0.00"),
    baseSalarySnapshot: numeric("base_salary_snapshot", { precision: 14, scale: 2 })
      .notNull()
      .default("0.00"),
    earnedBase: numeric("earned_base", { precision: 14, scale: 2 }).notNull().default("0.00"),
    allowances: numeric("allowances", { precision: 14, scale: 2 }).notNull().default("0.00"),
    overtimeEarnings: numeric("overtime_earnings", { precision: 14, scale: 2 })
      .notNull()
      .default("0.00"),
    rewardsAmount: numeric("rewards_amount", { precision: 14, scale: 2 }).notNull().default("0.00"),
    grossEarnings: numeric("gross_earnings", { precision: 14, scale: 2 }).notNull().default("0.00"),
    statutoryDeductions: numeric("statutory_deductions", { precision: 14, scale: 2 })
      .notNull()
      .default("0.00"),
    advanceRecovery: numeric("advance_recovery", { precision: 14, scale: 2 })
      .notNull()
      .default("0.00"),
    otherDeductions: numeric("other_deductions", { precision: 14, scale: 2 })
      .notNull()
      .default("0.00"),
    netPayable: numeric("net_payable", { precision: 14, scale: 2 }).notNull().default("0.00"),
    paidAmount: numeric("paid_amount", { precision: 14, scale: 2 }).notNull().default("0.00"),
    paymentStatus: text("payment_status").notNull().default("unpaid"),
    breakdownJson: jsonb("breakdown_json").$type<Record<string, unknown>>().default({}),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_hr_payroll_items_org_emp_month").on(
      table.organizationId,
      table.employeeId,
      table.periodMonth
    ),
    index("idx_hr_payroll_items_run").on(table.payrollRunId),
  ]
);

export const hrSalaryPayments = manufacturingSchema.table(
  "hr_salary_payments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    payrollItemId: uuid("payroll_item_id")
      .notNull()
      .references(() => hrPayrollItems.id, { onDelete: "restrict", onUpdate: "cascade" }),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => factoryEmployees.id, { onDelete: "restrict", onUpdate: "cascade" }),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
    paymentDate: date("payment_date").notNull(),
    paymentMethod: text("payment_method").notNull().default("bank_transfer"),
    referenceNumber: text("reference_number"),
    idempotencyKey: text("idempotency_key").notNull(),
    remarks: text("remarks"),
    recordedByUserId: uuid("recorded_by_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex("uq_hr_salary_payments_idem").on(table.organizationId, table.idempotencyKey),
    index("idx_hr_salary_payments_emp").on(table.employeeId),
    check("chk_hr_salary_payments_positive", sql`${table.amount} > 0`),
  ]
);

export const hrAdvances = manufacturingSchema.table(
  "hr_advances",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => factoryEmployees.id, { onDelete: "restrict", onUpdate: "cascade" }),
    requestedAmount: numeric("requested_amount", { precision: 14, scale: 2 }).notNull(),
    approvedAmount: numeric("approved_amount", { precision: 14, scale: 2 })
      .notNull()
      .default("0.00"),
    disbursedAmount: numeric("disbursed_amount", { precision: 14, scale: 2 })
      .notNull()
      .default("0.00"),
    recoveredAmount: numeric("recovered_amount", { precision: 14, scale: 2 })
      .notNull()
      .default("0.00"),
    remainingBalance: numeric("remaining_balance", { precision: 14, scale: 2 })
      .notNull()
      .default("0.00"),
    installmentAmount: numeric("installment_amount", { precision: 14, scale: 2 })
      .notNull()
      .default("0.00"),
    installmentCount: integer("installment_count").notNull().default(1),
    recoveryStartMonth: text("recovery_start_month"),
    reason: text("reason").notNull(),
    paymentMethod: text("payment_method").notNull().default("bank_transfer"),
    status: text("status").$type<HrAdvanceStatus>().notNull().default("requested"),
    requestDate: date("request_date").notNull(),
    approvedAt: timestamp("approved_at", { withTimezone: true, mode: "date" }),
    disbursedAt: timestamp("disbursed_at", { withTimezone: true, mode: "date" }),
    reviewedByUserId: uuid("reviewed_by_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    remarks: text("remarks"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_hr_advances_org_status").on(table.organizationId, table.status),
    index("idx_hr_advances_emp").on(table.employeeId),
    check("chk_hr_advances_requested_positive", sql`${table.requestedAmount} > 0`),
    check("chk_hr_advances_remaining_nonneg", sql`${table.remainingBalance} >= 0`),
  ]
);

export const hrAdvanceRepayments = manufacturingSchema.table(
  "hr_advance_repayments",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    advanceId: uuid("advance_id")
      .notNull()
      .references(() => hrAdvances.id, { onDelete: "restrict", onUpdate: "cascade" }),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => factoryEmployees.id, { onDelete: "restrict", onUpdate: "cascade" }),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull(),
    source: text("source").notNull().default("manual"),
    payrollItemId: uuid("payroll_item_id").references(() => hrPayrollItems.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    repaymentDate: date("repayment_date").notNull(),
    remarks: text("remarks"),
    recordedByUserId: uuid("recorded_by_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_hr_advance_repayments_adv").on(table.advanceId),
    check("chk_hr_advance_repayments_positive", sql`${table.amount} > 0`),
  ]
);

export const hrDeductions = manufacturingSchema.table(
  "hr_deductions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => factoryEmployees.id, { onDelete: "restrict", onUpdate: "cascade" }),
    category: text("category").notNull().default("disciplinary_warning"),
    isMonetary: boolean("is_monetary").notNull().default(false),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull().default("0.00"),
    incidentDate: date("incident_date").notNull(),
    description: text("description").notNull(),
    employeeExplanation: text("employee_explanation"),
    payrollMonth: text("payroll_month"),
    status: text("status").$type<HrDeductionStatus>().notNull().default("pending"),
    approvedByUserId: uuid("approved_by_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    resolutionRemarks: text("resolution_remarks"),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true, mode: "date" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_hr_deductions_org_status").on(table.organizationId, table.status),
    index("idx_hr_deductions_emp").on(table.employeeId),
    check("chk_hr_deductions_nonneg", sql`${table.amount} >= 0`),
  ]
);

export const hrRewards = manufacturingSchema.table(
  "hr_rewards",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => factoryEmployees.id, { onDelete: "restrict", onUpdate: "cascade" }),
    category: text("category").notNull().default("performance_bonus"),
    amount: numeric("amount", { precision: 14, scale: 2 }).notNull().default("0.00"),
    reason: text("reason").notNull(),
    achievementDate: date("achievement_date").notNull(),
    payoutMode: text("payout_mode").notNull().default("include_in_payroll"),
    payrollMonth: text("payroll_month"),
    status: text("status").$type<HrRewardStatus>().notNull().default("pending"),
    approvedByUserId: uuid("approved_by_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    reviewedAt: timestamp("reviewed_at", { withTimezone: true, mode: "date" }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_hr_rewards_org_status").on(table.organizationId, table.status),
    index("idx_hr_rewards_emp").on(table.employeeId),
    check("chk_hr_rewards_nonneg", sql`${table.amount} >= 0`),
  ]
);

export const hrOvertimeRecords = manufacturingSchema.table(
  "hr_overtime_records",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => factoryEmployees.id, { onDelete: "restrict", onUpdate: "cascade" }),
    overtimeDate: date("overtime_date").notNull(),
    actualHours: numeric("actual_hours", { precision: 5, scale: 2 }).notNull(),
    approvedHours: numeric("approved_hours", { precision: 5, scale: 2 }).notNull().default("0.00"),
    hourlyRate: numeric("hourly_rate", { precision: 10, scale: 2 }).notNull().default("0.00"),
    calculatedAmount: numeric("calculated_amount", { precision: 14, scale: 2 })
      .notNull()
      .default("0.00"),
    payrollMonth: text("payroll_month"),
    status: text("status").notNull().default("pending"),
    approvedByUserId: uuid("approved_by_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    remarks: text("remarks"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_hr_overtime_org_status").on(table.organizationId, table.status),
    index("idx_hr_overtime_emp").on(table.employeeId),
  ]
);

export const hrEmployeeDocuments = manufacturingSchema.table(
  "hr_employee_documents",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => factoryEmployees.id, { onDelete: "cascade", onUpdate: "cascade" }),
    docType: text("doc_type").notNull(),
    title: text("title").notNull(),
    documentUrl: text("document_url").notNull(),
    status: text("status").$type<HrDocStatus>().notNull().default("pending"),
    expiryDate: date("expiry_date"),
    verifiedByUserId: uuid("verified_by_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    verifiedAt: timestamp("verified_at", { withTimezone: true, mode: "date" }),
    remarks: text("remarks"),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_hr_docs_org_status").on(table.organizationId, table.status),
    index("idx_hr_docs_emp").on(table.employeeId),
  ]
);

export const hrPerformanceReviews = manufacturingSchema.table(
  "hr_performance_reviews",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => factoryEmployees.id, { onDelete: "cascade", onUpdate: "cascade" }),
    reviewPeriod: text("review_period").notNull(),
    attendanceScore: numeric("attendance_score", { precision: 5, scale: 2 }),
    qualityNotes: text("quality_notes"),
    supervisorFeedback: text("supervisor_feedback").notNull(),
    reviewerUserId: uuid("reviewer_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [index("idx_hr_perf_org_emp").on(table.organizationId, table.employeeId)]
);

export const hrFinancialLedger = manufacturingSchema.table(
  "hr_financial_ledger",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    employeeId: uuid("employee_id")
      .notNull()
      .references(() => factoryEmployees.id, { onDelete: "restrict", onUpdate: "cascade" }),
    accountType: text("account_type").$type<HrLedgerAccount>().notNull(),
    transactionType: text("transaction_type").notNull(),
    referenceId: text("reference_id"),
    description: text("description").notNull(),
    debit: numeric("debit", { precision: 14, scale: 2 }).notNull().default("0.00"),
    credit: numeric("credit", { precision: 14, scale: 2 }).notNull().default("0.00"),
    balanceAfter: numeric("balance_after", { precision: 14, scale: 2 }).notNull().default("0.00"),
    transactionDate: date("transaction_date").notNull(),
    createdByUserId: uuid("created_by_user_id").references(() => users.id, {
      onDelete: "set null",
      onUpdate: "cascade",
    }),
    createdAt: timestamp("created_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [
    index("idx_hr_ledger_org_emp").on(table.organizationId, table.employeeId),
    index("idx_hr_ledger_account").on(table.employeeId, table.accountType),
  ]
);

export const hrSettings = manufacturingSchema.table(
  "hr_settings",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    organizationId: uuid("organization_id")
      .notNull()
      .references(() => organizations.id, { onDelete: "restrict", onUpdate: "cascade" }),
    payrollFrequency: text("payroll_frequency").notNull().default("monthly"),
    salaryPayDay: integer("salary_pay_day").notNull().default(5),
    prorationDivisorDays: integer("proration_divisor_days").notNull().default(26),
    gracePeriodMinutes: integer("grace_period_minutes").notNull().default(15),
    weeklyOffDay: text("weekly_off_day").notNull().default("sunday"),
    monetaryDeductionsEnabled: boolean("monetary_deductions_enabled").notNull().default(false),
    overtimeMultiplier: numeric("overtime_multiplier", { precision: 4, scale: 2 })
      .notNull()
      .default("1.00"),
    employeeCodePrefix: text("employee_code_prefix").notNull().default("EMP"),
    updatedAt: timestamp("updated_at", { withTimezone: true, mode: "date" }).defaultNow().notNull(),
  },
  (table) => [uniqueIndex("uq_hr_settings_org").on(table.organizationId)]
);
