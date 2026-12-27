import { describe, expect, it } from "vitest";
import {
  calculatePayrollBreakdown,
  fromPaise,
  maskBankAccount,
  toPaise,
} from "@/modules/manufacturing/hr-math";
import {
  hrAdvanceCreateSchema,
  hrCreateEmployeeSchema,
  hrDeductionCreateSchema,
  hrSalaryPaymentSchema,
} from "@/validations/hr";

describe("HR Hub Payroll Math & Validations", () => {
  it("converts currency to paise and back without floating-point drift", () => {
    expect(toPaise(19.99) + toPaise(0.01)).toBe(2000);
    expect(fromPaise(2000)).toBe("20.00");
    expect(toPaise("12345.67")).toBe(1234567);
  });

  it("masks bank account numbers leaving only the last 4 digits visible", () => {
    expect(maskBankAccount("123456789012")).toBe("••••••••9012");
    expect(maskBankAccount("1234")).toBe("1234");
    expect(maskBankAccount(null)).toBeNull();
  });

  it("calculates prorated monthly payroll using configurable divisor days", () => {
    const out = calculatePayrollBreakdown({
      salaryType: "monthly",
      baseSalary: 26000,
      allowances: 2600,
      overtimeRateHourly: 100,
      overtimeMultiplier: 1.5,
      divisorDays: 26,
      presentDays: 20,
      paidLeaveDays: 2,
      halfDays: 2, // 20 + 2 + 1 = 23 payable days
      overtimeHours: 4, // 4 * 100 * 1.5 = 600
      approvedRewards: 500,
      approvedDeductions: 200,
      statutoryDeductions: 0,
      scheduledAdvanceRecovery: 1500,
      outstandingAdvanceBalance: 3000,
    });

    expect(out.payableDays).toBe(23);
    expect(out.earnedBase).toBe("23000.00");
    expect(out.allowances).toBe("2300.00");
    expect(out.overtimeEarnings).toBe("600.00");
    expect(out.rewardsAmount).toBe("500.00");
    expect(out.grossEarnings).toBe("26400.00");
    expect(out.advanceRecovery).toBe("1500.00");
    expect(out.netPayable).toBe("24700.00");
  });

  it("caps advance recovery at outstanding balance and never produces negative net salary", () => {
    const out = calculatePayrollBreakdown({
      salaryType: "daily",
      baseSalary: 500,
      allowances: 0,
      overtimeRateHourly: 0,
      overtimeMultiplier: 1,
      divisorDays: 26,
      presentDays: 4, // 2000 earned
      paidLeaveDays: 0,
      halfDays: 0,
      overtimeHours: 0,
      approvedRewards: 0,
      approvedDeductions: 1200, // 800 left after deduction
      statutoryDeductions: 0,
      scheduledAdvanceRecovery: 2000,
      outstandingAdvanceBalance: 5000,
    });

    expect(out.grossEarnings).toBe("2000.00");
    expect(out.advanceRecovery).toBe("800.00");
    expect(out.netPayable).toBe("0.00");
  });

  it("validates employee onboarding, advance, deduction, and salary payment schemas", () => {
    expect(
      hrCreateEmployeeSchema.safeParse({
        fullName: "Ravi Kumar",
        workEmail: "ravi@factory.test",
        employmentType: "permanent",
        salaryType: "monthly",
        baseSalary: 18000,
      }).success
    ).toBe(true);

    expect(
      hrCreateEmployeeSchema.safeParse({
        fullName: "A",
        workEmail: "bad-email",
        baseSalary: -500,
      }).success
    ).toBe(false);

    expect(
      hrAdvanceCreateSchema.safeParse({
        employeeId: "550e8400-e29b-41d4-a716-446655440000",
        requestedAmount: 0,
        reason: "Medical",
      }).success
    ).toBe(false);

    expect(
      hrDeductionCreateSchema.safeParse({
        employeeId: "550e8400-e29b-41d4-a716-446655440000",
        incidentDate: "2026-12-26",
        description: "Safety briefing reminder",
        isMonetary: false,
      }).success
    ).toBe(true);

    expect(
      hrSalaryPaymentSchema.safeParse({
        payrollItemId: "550e8400-e29b-41d4-a716-446655440000",
        amount: 12000,
        paymentDate: "2026-12-26",
        idempotencyKey: "pay-item-2026-12-01",
      }).success
    ).toBe(true);
  });
});
