import { z } from "zod";
import {
  HR_ATTENDANCE_STATUSES,
  HR_EMPLOYMENT_TYPES,
  HR_SALARY_TYPES,
} from "@/server/db/schema/manufacturing/hr";

const dateRegex = /^\d{4}-\d{2}-\d{2}$/;
const monthRegex = /^\d{4}-\d{2}$/;

export const hrCreateEmployeeSchema = z.object({
  fullName: z.string().trim().min(2, "Full name is required.").max(120),
  workEmail: z.string().trim().email("Valid email address is required.").max(160),
  contactNumber: z.string().trim().max(24).optional().or(z.literal("")),
  designation: z.string().trim().max(100).optional().or(z.literal("")),
  departmentId: z.string().uuid().optional().or(z.literal("")),
  joiningDate: z.string().regex(dateRegex, "Use YYYY-MM-DD format.").optional().or(z.literal("")),
  employmentType: z.enum(HR_EMPLOYMENT_TYPES).default("permanent"),
  salaryType: z.enum(HR_SALARY_TYPES).default("monthly"),
  baseSalary: z.coerce.number().min(0, "Salary cannot be negative.").max(10_000_000).default(0),
  allowances: z.coerce.number().min(0).max(5_000_000).default(0),
  overtimeEligible: z.boolean().default(true),
  overtimeRateHourly: z.coerce.number().min(0).max(100_000).default(0),
  weeklyOffDay: z.string().trim().max(20).default("sunday"),
  workLocation: z.string().trim().max(120).optional().or(z.literal("")),
  address: z.string().trim().max(400).optional().or(z.literal("")),
  emergencyContactName: z.string().trim().max(120).optional().or(z.literal("")),
  emergencyContactPhone: z.string().trim().max(24).optional().or(z.literal("")),
  bankAccountHolder: z.string().trim().max(120).optional().or(z.literal("")),
  bankName: z.string().trim().max(120).optional().or(z.literal("")),
  bankAccountNumber: z.string().trim().max(40).optional().or(z.literal("")),
  bankIfsc: z.string().trim().max(20).optional().or(z.literal("")),
  paymentPreference: z.enum(["bank_transfer", "cash", "upi"]).default("bank_transfer"),
  enablePortalAccess: z.boolean().default(false),
});

export const hrUpdateEmployeeSchema = z.object({
  fullName: z.string().trim().min(2).max(120).optional(),
  contactNumber: z.string().trim().max(24).optional(),
  designation: z.string().trim().max(100).optional(),
  departmentId: z.string().uuid().nullable().optional(),
  employmentStatus: z
    .enum(["invited", "active", "on_leave", "suspended", "resigned", "terminated"])
    .optional(),
  employmentType: z.enum(HR_EMPLOYMENT_TYPES).optional(),
  salaryType: z.enum(HR_SALARY_TYPES).optional(),
  baseSalary: z.coerce.number().min(0).max(10_000_000).optional(),
  allowances: z.coerce.number().min(0).max(5_000_000).optional(),
  overtimeEligible: z.boolean().optional(),
  overtimeRateHourly: z.coerce.number().min(0).max(100_000).optional(),
  bankAccountHolder: z.string().trim().max(120).optional(),
  bankName: z.string().trim().max(120).optional(),
  bankAccountNumber: z.string().trim().max(40).optional(),
  bankIfsc: z.string().trim().max(20).optional(),
  address: z.string().trim().max(400).optional(),
  emergencyContactName: z.string().trim().max(120).optional(),
  emergencyContactPhone: z.string().trim().max(24).optional(),
  archive: z.boolean().optional(),
  exitReason: z.string().trim().max(300).optional(),
});

export const hrMarkAttendanceSchema = z.object({
  workDate: z.string().regex(dateRegex, "Valid YYYY-MM-DD work date required."),
  entries: z
    .array(
      z.object({
        employeeId: z.string().uuid(),
        status: z.enum(HR_ATTENDANCE_STATUSES),
        workingHours: z.coerce.number().min(0).max(24).default(8),
        overtimeHours: z.coerce.number().min(0).max(16).default(0),
        lateMinutes: z.coerce.number().int().min(0).max(600).default(0),
        remarks: z.string().trim().max(240).optional(),
      })
    )
    .min(1, "Select at least one employee.")
    .max(200),
});

export const hrLeaveRequestSchema = z.object({
  employeeId: z.string().uuid(),
  leaveType: z.string().trim().min(2).max(40).default("casual"),
  isPaid: z.boolean().default(true),
  startDate: z.string().regex(dateRegex),
  endDate: z.string().regex(dateRegex),
  isHalfDay: z.boolean().default(false),
  reason: z.string().trim().min(3, "Reason is required.").max(400),
});

export const hrLeaveReviewSchema = z.object({
  leaveId: z.string().uuid(),
  decision: z.enum(["approved", "rejected"]),
  remarks: z.string().trim().max(300).optional(),
});

export const hrPayrollCalculateSchema = z.object({
  periodMonth: z.string().regex(monthRegex, "Use YYYY-MM format."),
  divisorDays: z.coerce.number().int().min(15).max(31).optional(),
});

export const hrPayrollTransitionSchema = z.object({
  payrollRunId: z.string().uuid(),
  action: z.enum(["approve", "finalize", "cancel"]),
});

export const hrSalaryPaymentSchema = z.object({
  payrollItemId: z.string().uuid(),
  amount: z.coerce.number().positive("Payment amount must be greater than zero."),
  paymentDate: z.string().regex(dateRegex),
  paymentMethod: z.enum(["bank_transfer", "cash", "upi", "cheque"]).default("bank_transfer"),
  referenceNumber: z.string().trim().max(100).optional(),
  idempotencyKey: z.string().trim().min(8).max(120),
  remarks: z.string().trim().max(300).optional(),
});

export const hrAdvanceCreateSchema = z.object({
  employeeId: z.string().uuid(),
  requestedAmount: z.coerce.number().positive("Amount must be greater than zero.").max(5_000_000),
  installmentCount: z.coerce.number().int().min(1).max(60).default(1),
  recoveryStartMonth: z.string().regex(monthRegex).optional().or(z.literal("")),
  paymentMethod: z.enum(["bank_transfer", "cash", "upi"]).default("bank_transfer"),
  reason: z.string().trim().min(3, "Reason is required.").max(400),
});

export const hrAdvanceActionSchema = z.object({
  advanceId: z.string().uuid(),
  action: z.enum(["approve", "disburse", "reject", "repay"]),
  approvedAmount: z.coerce.number().positive().optional(),
  repayAmount: z.coerce.number().positive().optional(),
  remarks: z.string().trim().max(300).optional(),
});

export const hrDeductionCreateSchema = z.object({
  employeeId: z.string().uuid(),
  category: z.string().trim().min(2).max(60).default("disciplinary_warning"),
  isMonetary: z.boolean().default(false),
  amount: z.coerce.number().min(0).max(1_000_000).default(0),
  incidentDate: z.string().regex(dateRegex),
  description: z.string().trim().min(4, "Description is required.").max(500),
  payrollMonth: z.string().regex(monthRegex).optional().or(z.literal("")),
});

export const hrDeductionReviewSchema = z.object({
  deductionId: z.string().uuid(),
  decision: z.enum(["approved", "rejected", "disputed"]),
  employeeExplanation: z.string().trim().max(400).optional(),
  resolutionRemarks: z.string().trim().max(400).optional(),
});

export const hrRewardCreateSchema = z.object({
  employeeId: z.string().uuid(),
  category: z.string().trim().min(2).max(60).default("performance_bonus"),
  amount: z.coerce.number().min(0).max(1_000_000).default(0),
  reason: z.string().trim().min(3, "Reason is required.").max(400),
  achievementDate: z.string().regex(dateRegex),
  payoutMode: z
    .enum(["include_in_payroll", "separate", "recognition_only"])
    .default("include_in_payroll"),
  payrollMonth: z.string().regex(monthRegex).optional().or(z.literal("")),
});

export const hrRewardReviewSchema = z.object({
  rewardId: z.string().uuid(),
  decision: z.enum(["approved", "rejected", "paid"]),
});

export const hrDocumentCreateSchema = z.object({
  employeeId: z.string().uuid(),
  docType: z.string().trim().min(2).max(60),
  title: z.string().trim().min(2).max(160),
  documentUrl: z
    .string()
    .trim()
    .url("Enter a valid document URL.")
    .refine((v) => v.startsWith("https://") || v.startsWith("http://"), "Use http/https URL."),
  expiryDate: z.string().regex(dateRegex).optional().or(z.literal("")),
});

export const hrDocumentVerifySchema = z.object({
  documentId: z.string().uuid(),
  status: z.enum(["verified", "rejected"]),
  remarks: z.string().trim().max(300).optional(),
});

export const hrPerformanceReviewSchema = z.object({
  employeeId: z.string().uuid(),
  reviewPeriod: z.string().trim().min(2).max(40),
  qualityNotes: z.string().trim().max(500).optional(),
  supervisorFeedback: z.string().trim().min(4, "Feedback is required.").max(1000),
});

export const hrSettingsUpdateSchema = z.object({
  payrollFrequency: z.enum(["monthly", "weekly", "biweekly"]).default("monthly"),
  salaryPayDay: z.coerce.number().int().min(1).max(28).default(5),
  prorationDivisorDays: z.coerce.number().int().min(15).max(31).default(26),
  gracePeriodMinutes: z.coerce.number().int().min(0).max(120).default(15),
  weeklyOffDay: z.string().trim().min(3).max(20).default("sunday"),
  monetaryDeductionsEnabled: z.boolean().default(false),
  overtimeMultiplier: z.coerce.number().min(1).max(3).default(1),
  employeeCodePrefix: z.string().trim().min(2).max(10).default("EMP"),
});

export const hrDepartmentCreateSchema = z.object({
  name: z.string().trim().min(2, "Department name is required.").max(80),
  code: z.string().trim().min(2, "Code is required.").max(20),
  description: z.string().trim().max(240).optional(),
});
