"use client";

import { UserPlus, X } from "lucide-react";
import { useState, type FormEvent } from "react";
import { InlineAlert } from "@/components/feedback/Feedback";
import { Button } from "@/components/ui/Button";

export interface HrDepartmentOption {
  id: string;
  name: string;
}

export function HrAddEmployeeModal({
  open,
  departments,
  onClose,
  onCreated,
}: {
  open: boolean;
  departments: HrDepartmentOption[];
  onClose: () => void;
  onCreated: () => void;
}) {
  const [fullName, setFullName] = useState("");
  const [workEmail, setWorkEmail] = useState("");
  const [contactNumber, setContactNumber] = useState("");
  const [designation, setDesignation] = useState("");
  const [departmentId, setDepartmentId] = useState("");
  const [joiningDate, setJoiningDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [employmentType, setEmploymentType] = useState("permanent");
  const [salaryType, setSalaryType] = useState("monthly");
  const [baseSalary, setBaseSalary] = useState("");
  const [allowances, setAllowances] = useState("0");
  const [overtimeRateHourly, setOvertimeRateHourly] = useState("0");
  const [bankAccountHolder, setBankAccountHolder] = useState("");
  const [bankName, setBankName] = useState("");
  const [bankAccountNumber, setBankAccountNumber] = useState("");
  const [bankIfsc, setBankIfsc] = useState("");
  const [paymentPreference, setPaymentPreference] = useState("bank_transfer");
  const [emergencyContactName, setEmergencyContactName] = useState("");
  const [emergencyContactPhone, setEmergencyContactPhone] = useState("");
  const [enablePortalAccess, setEnablePortalAccess] = useState(false);

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  if (!open) return null;

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/hr/employees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          workEmail,
          contactNumber,
          designation,
          departmentId,
          joiningDate,
          employmentType,
          salaryType,
          baseSalary: Number(baseSalary || 0),
          allowances: Number(allowances || 0),
          overtimeEligible: true,
          overtimeRateHourly: Number(overtimeRateHourly || 0),
          weeklyOffDay: "sunday",
          bankAccountHolder,
          bankName,
          bankAccountNumber,
          bankIfsc,
          paymentPreference,
          emergencyContactName,
          emergencyContactPhone,
          enablePortalAccess,
        }),
      });
      const json = (await res.json().catch(() => ({}))) as {
        ok?: boolean;
        error?: { message?: string };
      };
      if (!res.ok || !json.ok) {
        throw new Error(json.error?.message || "Failed to register employee.");
      }
      setFullName("");
      setWorkEmail("");
      setContactNumber("");
      setDesignation("");
      setDepartmentId("");
      setBaseSalary("");
      setAllowances("0");
      setBankAccountNumber("");
      setEnablePortalAccess(false);
      onCreated();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unable to register employee.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-[2px]"
      role="dialog"
      aria-modal="true"
      aria-label="Add new employee"
      onClick={onClose}
    >
      <div
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl border border-border bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-5 py-4">
          <div className="flex items-center gap-2.5">
            <span className="inline-flex h-9 w-9 items-center justify-center rounded-lg bg-[#E8F5EC] text-[#075532]">
              <UserPlus className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base font-bold text-foreground">Register New Employee</h2>
              <p className="text-xs text-muted-foreground">
                Employee code is generated automatically. Portal access is optional.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close modal"
            className="rounded-full p-1.5 text-muted-foreground hover:bg-muted-surface hover:text-foreground"
          >
            <X className="h-4 w-4" aria-hidden="true" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex-1 space-y-5 overflow-y-auto p-5">
          {error && <InlineAlert variant="error">{error}</InlineAlert>}

          {/* Personal */}
          <fieldset className="space-y-3">
            <legend className="text-xs font-bold uppercase tracking-wider text-[#075532]">
              Personal Information
            </legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  Full Name *
                </label>
                <input
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Enter employee name"
                  className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm focus:border-[#075532] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">Email *</label>
                <input
                  required
                  type="email"
                  value={workEmail}
                  onChange={(e) => setWorkEmail(e.target.value)}
                  placeholder="name@example.com"
                  className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm focus:border-[#075532] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  Mobile Number
                </label>
                <input
                  value={contactNumber}
                  onChange={(e) => setContactNumber(e.target.value)}
                  placeholder="+91 ..."
                  className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm focus:border-[#075532] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  Emergency Contact
                </label>
                <input
                  value={emergencyContactName}
                  onChange={(e) => setEmergencyContactName(e.target.value)}
                  placeholder="Contact person name"
                  className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm focus:border-[#075532] focus:outline-none"
                />
              </div>
            </div>
          </fieldset>

          {/* Employment */}
          <fieldset className="space-y-3">
            <legend className="text-xs font-bold uppercase tracking-wider text-[#075532]">
              Employment Details
            </legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">Department</label>
                <select
                  value={departmentId}
                  onChange={(e) => setDepartmentId(e.target.value)}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm focus:border-[#075532] focus:outline-none"
                >
                  <option value="">Unassigned</option>
                  {departments.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  Designation / Role
                </label>
                <input
                  value={designation}
                  onChange={(e) => setDesignation(e.target.value)}
                  placeholder="e.g. Machine Operator"
                  className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm focus:border-[#075532] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  Employment Type
                </label>
                <select
                  value={employmentType}
                  onChange={(e) => setEmploymentType(e.target.value)}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm focus:border-[#075532] focus:outline-none"
                >
                  <option value="permanent">Permanent</option>
                  <option value="temporary">Temporary</option>
                  <option value="contractual">Contractual</option>
                  <option value="part_time">Part-time</option>
                  <option value="daily_wage">Daily Wage</option>
                  <option value="piece_rate">Piece-rate Worker</option>
                  <option value="intern">Intern</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  Joining Date
                </label>
                <input
                  type="date"
                  value={joiningDate}
                  onChange={(e) => setJoiningDate(e.target.value)}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm focus:border-[#075532] focus:outline-none"
                />
              </div>
            </div>
          </fieldset>

          {/* Salary */}
          <fieldset className="space-y-3">
            <legend className="text-xs font-bold uppercase tracking-wider text-[#075532]">
              Salary Configuration
            </legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">Type</label>
                <select
                  value={salaryType}
                  onChange={(e) => setSalaryType(e.target.value)}
                  className="h-9 w-full rounded-lg border border-border bg-background px-2.5 text-sm focus:border-[#075532] focus:outline-none"
                >
                  <option value="monthly">Monthly</option>
                  <option value="daily">Daily</option>
                  <option value="hourly">Hourly</option>
                  <option value="piece_rate">Piece-rate</option>
                </select>
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">Base (₹)</label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={baseSalary}
                  onChange={(e) => setBaseSalary(e.target.value)}
                  placeholder="0.00"
                  className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm focus:border-[#075532] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  Allowances (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={allowances}
                  onChange={(e) => setAllowances(e.target.value)}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm focus:border-[#075532] focus:outline-none"
                />
              </div>
              <div>
                <label className="mb-1 block text-xs font-medium text-foreground">
                  OT Rate / Hr (₹)
                </label>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={overtimeRateHourly}
                  onChange={(e) => setOvertimeRateHourly(e.target.value)}
                  className="h-9 w-full rounded-lg border border-border bg-background px-3 text-sm focus:border-[#075532] focus:outline-none"
                />
              </div>
            </div>
          </fieldset>

          {/* Bank Details */}
          <fieldset className="space-y-3">
            <legend className="text-xs font-bold uppercase tracking-wider text-[#075532]">
              Bank Details (Account number stored masked)
            </legend>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <input
                value={bankAccountHolder}
                onChange={(e) => setBankAccountHolder(e.target.value)}
                placeholder="Account Holder Name"
                className="h-9 rounded-lg border border-border bg-background px-3 text-sm focus:border-[#075532] focus:outline-none"
              />
              <input
                value={bankName}
                onChange={(e) => setBankName(e.target.value)}
                placeholder="Bank Name"
                className="h-9 rounded-lg border border-border bg-background px-3 text-sm focus:border-[#075532] focus:outline-none"
              />
              <input
                value={bankAccountNumber}
                onChange={(e) => setBankAccountNumber(e.target.value)}
                placeholder="Account Number"
                className="h-9 rounded-lg border border-border bg-background px-3 text-sm focus:border-[#075532] focus:outline-none"
              />
              <div className="flex gap-2">
                <input
                  value={bankIfsc}
                  onChange={(e) => setBankIfsc(e.target.value)}
                  placeholder="IFSC Code"
                  className="h-9 flex-1 rounded-lg border border-border bg-background px-3 text-sm uppercase focus:border-[#075532] focus:outline-none"
                />
                <select
                  value={paymentPreference}
                  onChange={(e) => setPaymentPreference(e.target.value)}
                  aria-label="Payment preference"
                  className="h-9 rounded-lg border border-border bg-background px-2 text-xs focus:border-[#075532] focus:outline-none"
                >
                  <option value="bank_transfer">Bank</option>
                  <option value="upi">UPI</option>
                  <option value="cash">Cash</option>
                </select>
              </div>
            </div>
          </fieldset>

          {/* Portal Access */}
          <label className="flex items-start gap-2.5 rounded-lg border border-border bg-[#F6F8F7] p-3">
            <input
              type="checkbox"
              checked={enablePortalAccess}
              onChange={(e) => setEnablePortalAccess(e.target.checked)}
              className="mt-0.5 h-4 w-4 accent-[#075532]"
            />
            <span className="text-xs leading-relaxed text-foreground">
              <strong>Enable Factory Portal Access</strong> — keeps workers without software access
              manageable through HR only. Never grants Factory Owner privileges automatically.
            </span>
          </label>

          <div className="hidden">
            <input
              value={emergencyContactPhone}
              onChange={(e) => setEmergencyContactPhone(e.target.value)}
              tabIndex={-1}
            />
          </div>

          <div className="flex justify-end gap-2 border-t border-border pt-4">
            <Button type="button" variant="outline" onClick={onClose}>
              Cancel
            </Button>
            <Button type="submit" loading={saving}>
              Save Employee
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
