/**
 * Pure exact minor-unit (paise) payroll & HR utility math.
 * Zero floating-point drift on authoritative payroll calculations.
 */

export function toPaise(value: number | string | null | undefined): number {
  const num = Number(value ?? 0);
  if (!Number.isFinite(num)) return 0;
  return Math.round(num * 100);
}

export function fromPaise(paise: number): string {
  return (Math.round(paise) / 100).toFixed(2);
}

export function maskBankAccount(accountNumber: string | null | undefined): string | null {
  if (!accountNumber) return null;
  const cleaned = accountNumber.replace(/\s+/g, "");
  if (cleaned.length <= 4) return cleaned;
  return `${"•".repeat(Math.max(4, cleaned.length - 4))}${cleaned.slice(-4)}`;
}

export interface PayrollCalcInput {
  salaryType: "monthly" | "daily" | "hourly" | "piece_rate";
  baseSalary: number | string;
  allowances: number | string;
  overtimeRateHourly: number | string;
  overtimeMultiplier: number | string;
  divisorDays: number;
  presentDays: number;
  paidLeaveDays: number;
  halfDays: number;
  overtimeHours: number;
  approvedRewards: number | string;
  approvedDeductions: number | string;
  statutoryDeductions: number | string;
  scheduledAdvanceRecovery: number | string;
  outstandingAdvanceBalance: number | string;
}

export interface PayrollCalcOutput {
  earnedBase: string;
  allowances: string;
  overtimeEarnings: string;
  rewardsAmount: string;
  grossEarnings: string;
  statutoryDeductions: string;
  advanceRecovery: string;
  otherDeductions: string;
  netPayable: string;
  payableDays: number;
}

export function calculatePayrollBreakdown(input: PayrollCalcInput): PayrollCalcOutput {
  const safeDivisor = Math.max(15, Math.min(31, Math.round(input.divisorDays || 26)));
  const payableDays = Math.max(0, input.presentDays + input.paidLeaveDays + input.halfDays * 0.5);

  const basePaise = Math.max(0, toPaise(input.baseSalary));
  const allowancesPaise = Math.max(0, toPaise(input.allowances));
  const otRatePaise = Math.max(0, toPaise(input.overtimeRateHourly));
  const otMultiplier = Math.max(1, Number(input.overtimeMultiplier) || 1);
  const otHours = Math.max(0, Number(input.overtimeHours) || 0);

  let earnedBasePaise = 0;
  let proratedAllowancesPaise = allowancesPaise;

  if (input.salaryType === "monthly") {
    const ratio = payableDays > 0 ? Math.min(1.5, payableDays / safeDivisor) : 0;
    earnedBasePaise = Math.round(basePaise * ratio);
    proratedAllowancesPaise = Math.round(allowancesPaise * ratio);
  } else if (input.salaryType === "daily") {
    earnedBasePaise = Math.round(basePaise * payableDays);
  } else if (input.salaryType === "hourly") {
    earnedBasePaise = Math.round(basePaise * payableDays * 8);
  } else {
    // Piece-rate earnings come from verified output entries added via rewards/base adjustments
    earnedBasePaise = basePaise;
  }

  const overtimePaise = Math.round(otHours * otRatePaise * otMultiplier);
  const rewardsPaise = Math.max(0, toPaise(input.approvedRewards));
  const grossPaise = earnedBasePaise + proratedAllowancesPaise + overtimePaise + rewardsPaise;

  const statutoryPaise = Math.max(0, toPaise(input.statutoryDeductions));
  const otherDedPaise = Math.max(0, toPaise(input.approvedDeductions));

  const maxAfterMandatoryDed = Math.max(0, grossPaise - statutoryPaise - otherDedPaise);
  const outstandingAdvPaise = Math.max(0, toPaise(input.outstandingAdvanceBalance));
  const scheduledAdvPaise = Math.max(0, toPaise(input.scheduledAdvanceRecovery));
  const advanceRecoveryPaise = Math.min(
    outstandingAdvPaise,
    scheduledAdvPaise,
    maxAfterMandatoryDed
  );

  const netPayablePaise = Math.max(
    0,
    grossPaise - statutoryPaise - otherDedPaise - advanceRecoveryPaise
  );

  return {
    earnedBase: fromPaise(earnedBasePaise),
    allowances: fromPaise(proratedAllowancesPaise),
    overtimeEarnings: fromPaise(overtimePaise),
    rewardsAmount: fromPaise(rewardsPaise),
    grossEarnings: fromPaise(grossPaise),
    statutoryDeductions: fromPaise(statutoryPaise),
    advanceRecovery: fromPaise(advanceRecoveryPaise),
    otherDeductions: fromPaise(otherDedPaise),
    netPayable: fromPaise(netPayablePaise),
    payableDays,
  };
}
