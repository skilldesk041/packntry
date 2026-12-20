"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ATTENDANCE_STATUSES,
  BULK_IMPORT_TYPES,
  type AttendanceStatus,
  type BulkImportType,
} from "@/server/db/schema/manufacturing/operations";

interface EmployeeOption {
  id: string;
  employeeCode: string;
  fullName: string;
}

interface ShiftOption {
  id: string;
  code: string;
  name: string;
  startTime: string;
  endTime: string;
}

interface AttendanceRow {
  id: string;
  employeeId: string;
  attendanceDate: string;
  status: string;
  checkInAt: string | null;
  checkOutAt: string | null;
  overtimeMinutes: number;
  approvalStatus: string;
}

interface ImportBatchRow {
  id: string;
  importType: string;
  fileName: string;
  status: string;
  totalRows: number;
  validRows: number;
  importedRows: number;
  errorRows: number;
}

interface OpeningBatchRow {
  id: string;
  batchType: string;
  effectiveDate: string;
  recordCount: number;
  totalValue: string;
  status: string;
}

interface InventoryOption {
  id: string;
  sku: string;
  name: string;
}

interface WarehouseOption {
  id: string;
  code: string;
  name: string;
}

interface AccountOption {
  id: string;
  accountCode: string;
  name: string;
}

async function sendJson(url: string, method: "POST" | "PATCH", body: unknown) {
  const res = await fetch(url, {
    method,
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  });
  const data = (await res.json().catch(() => ({}))) as Record<string, unknown>;
  if (!res.ok) {
    throw new Error((data.error as string | undefined) ?? `Request failed (${res.status})`);
  }
  return data;
}

export function AttendanceClient({
  employees,
  shifts,
  initialRecords,
}: {
  employees: EmployeeOption[];
  shifts: ShiftOption[];
  initialRecords: AttendanceRow[];
}) {
  const router = useRouter();
  const [employeeId, setEmployeeId] = useState(employees[0]?.id ?? "");
  const [shiftId, setShiftId] = useState(shifts[0]?.id ?? "");
  const [attendanceDate, setAttendanceDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [status, setStatus] = useState<AttendanceStatus>("present");
  const [checkInAt, setCheckInAt] = useState("09:00");
  const [checkOutAt, setCheckOutAt] = useState("18:00");
  const [overtimeMinutes, setOvertimeMinutes] = useState("0");
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function handleRecord(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      await sendJson("/api/factory/onboarding/attendance", "POST", {
        employeeId,
        shiftId: shiftId || null,
        attendanceDate,
        status,
        checkInAt,
        checkOutAt,
        overtimeMinutes: Number(overtimeMinutes) || 0,
      });
      setMsg("Attendance recorded.");
      router.refresh();
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Failed to record attendance.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {(msg || err) && (
        <div
          className={`rounded-lg border px-4 py-2.5 text-sm ${
            err
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {err ?? msg}
        </div>
      )}

      <form
        onSubmit={handleRecord}
        className="space-y-3 rounded-xl border border-border bg-surface p-5"
      >
        <h3 className="font-semibold text-foreground">Record Employee Attendance &amp; Overtime</h3>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <select
            required
            value={employeeId}
            onChange={(e) => setEmployeeId(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          >
            <option value="">Select Employee</option>
            {employees.map((emp) => (
              <option key={emp.id} value={emp.id}>
                {emp.employeeCode} - {emp.fullName}
              </option>
            ))}
          </select>
          <select
            value={shiftId}
            onChange={(e) => setShiftId(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          >
            <option value="">Optional Shift</option>
            {shifts.map((s) => (
              <option key={s.id} value={s.id}>
                {s.code} ({s.startTime}-{s.endTime})
              </option>
            ))}
          </select>
          <input
            type="date"
            required
            value={attendanceDate}
            onChange={(e) => setAttendanceDate(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <select
            value={status}
            onChange={(e) => setStatus(e.target.value as AttendanceStatus)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          >
            {ATTENDANCE_STATUSES.map((st) => (
              <option key={st} value={st}>
                {st.replace("_", " ")}
              </option>
            ))}
          </select>
          <input
            placeholder="Check-In (09:00)"
            value={checkInAt}
            onChange={(e) => setCheckInAt(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            placeholder="Check-Out (18:00)"
            value={checkOutAt}
            onChange={(e) => setCheckOutAt(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            type="number"
            min={0}
            placeholder="Overtime (mins)"
            value={overtimeMinutes}
            onChange={(e) => setOvertimeMinutes(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
        <button
          disabled={busy || !employeeId}
          className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
        >
          Save Attendance
        </button>
      </form>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Date</th>
              <th className="px-4 py-3">Employee ID</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Check In / Out</th>
              <th className="px-4 py-3 text-right">Overtime (m)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {initialRecords.map((r) => (
              <tr key={r.id}>
                <td className="px-4 py-2.5">{r.attendanceDate}</td>
                <td className="px-4 py-2.5 font-mono text-xs">{r.employeeId}</td>
                <td className="px-4 py-2.5 capitalize">{r.status.replace("_", " ")}</td>
                <td className="px-4 py-2.5">
                  {r.checkInAt ?? "—"} / {r.checkOutAt ?? "—"}
                </td>
                <td className="px-4 py-2.5 text-right font-mono">{r.overtimeMinutes}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function BulkImportClient({ initialBatches }: { initialBatches: ImportBatchRow[] }) {
  const router = useRouter();
  const [importType, setImportType] = useState<BulkImportType>("products");
  const [fileName, setFileName] = useState("import.csv");
  const [csvContent, setCsvContent] = useState("");
  const [idempotencyKey, setIdempotencyKey] = useState(() => `imp_${Date.now()}`);
  const [preview, setPreview] = useState<{
    totalRows?: number;
    validRows?: number;
    errorRows?: number;
    errors?: Array<{ rowNumber: number; field: string; message: string }>;
  } | null>(null);
  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function runImport(dryRun: boolean) {
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await sendJson("/api/factory/onboarding/imports", "POST", {
        importType,
        fileName,
        csvContent,
        duplicatePolicy: "skip",
        dryRun,
        idempotencyKey,
      });
      if (dryRun) {
        setPreview(res as typeof preview);
        setMsg("Dry-run validation completed.");
      } else {
        setIdempotencyKey(`imp_${Date.now()}`);
        setMsg("Bulk import batch recorded.");
        router.refresh();
      }
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Bulk import failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {(msg || err) && (
        <div
          className={`rounded-lg border px-4 py-2.5 text-sm ${
            err
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {err ?? msg}
        </div>
      )}

      <div className="space-y-4 rounded-xl border border-border bg-surface p-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="font-semibold text-foreground">Excel / CSV Bulk Import Center</h3>
          <a
            href={`/api/factory/onboarding/imports?template=${importType}`}
            className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium text-foreground hover:bg-muted/40"
          >
            Download {importType} CSV Template
          </a>
        </div>

        <div className="grid gap-3 sm:grid-cols-3">
          <select
            value={importType}
            onChange={(e) => setImportType(e.target.value as BulkImportType)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          >
            {BULK_IMPORT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t.replace("_", " ")}
              </option>
            ))}
          </select>
          <input
            placeholder="File Name"
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
          <input
            placeholder="Idempotency Key"
            value={idempotencyKey}
            onChange={(e) => setIdempotencyKey(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
          />
        </div>

        <textarea
          rows={6}
          placeholder="Paste CSV content here (formulas starting with =, +, -, @ are automatically rejected)..."
          value={csvContent}
          onChange={(e) => setCsvContent(e.target.value)}
          className="w-full rounded-lg border border-border bg-background p-3 font-mono text-xs"
        />

        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            disabled={busy || !csvContent.trim()}
            onClick={() => runImport(true)}
            className="rounded-lg border border-border px-4 py-2 text-sm font-medium disabled:opacity-50"
          >
            Dry-Run Validate &amp; Preview
          </button>
          <button
            type="button"
            disabled={busy || !csvContent.trim()}
            onClick={() => runImport(false)}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            Confirm &amp; Import
          </button>
        </div>

        {preview && (
          <div className="rounded-lg border border-border bg-muted/20 p-4 text-xs space-y-2">
            <p className="font-semibold">
              Preview: {preview.totalRows ?? 0} total · {preview.validRows ?? 0} valid ·{" "}
              {preview.errorRows ?? 0} errors
            </p>
            {(preview.errors ?? []).slice(0, 10).map((er, idx) => (
              <p key={idx} className="text-red-700">
                Row {er.rowNumber} ({er.field}): {er.message}
              </p>
            ))}
          </div>
        )}
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Type</th>
              <th className="px-4 py-3">File</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3 text-right">Total</th>
              <th className="px-4 py-3 text-right">Imported</th>
              <th className="px-4 py-3 text-right">Errors</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {initialBatches.map((b) => (
              <tr key={b.id}>
                <td className="px-4 py-2.5 capitalize">{b.importType.replace("_", " ")}</td>
                <td className="px-4 py-2.5">{b.fileName}</td>
                <td className="px-4 py-2.5 capitalize">{b.status}</td>
                <td className="px-4 py-2.5 text-right font-mono">{b.totalRows}</td>
                <td className="px-4 py-2.5 text-right font-mono">{b.importedRows}</td>
                <td className="px-4 py-2.5 text-right font-mono">{b.errorRows}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function OpeningBalancesClient({
  items,
  warehouses,
  accounts,
  initialBatches,
}: {
  items: InventoryOption[];
  warehouses: WarehouseOption[];
  accounts: AccountOption[];
  initialBatches: OpeningBatchRow[];
}) {
  const router = useRouter();
  const [effectiveDate, setEffectiveDate] = useState(() => new Date().toISOString().slice(0, 10));
  const [invItemId, setInvItemId] = useState(items[0]?.id ?? "");
  const [whId, setWhId] = useState(warehouses[0]?.id ?? "");
  const [qty, setQty] = useState("100");
  const [unitCost, setUnitCost] = useState("10.00");

  const [debitAccId, setDebitAccId] = useState(accounts[0]?.id ?? "");
  const [creditAccId, setCreditAccId] = useState(accounts[1]?.id ?? "");
  const [finAmt, setFinAmt] = useState("50000.00");

  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);
  const [err, setErr] = useState<string | null>(null);

  async function handleInv(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      await sendJson("/api/factory/onboarding/opening-balances", "POST", {
        batchType: "opening_inventory",
        effectiveDate,
        idempotencyKey: `open_inv_${effectiveDate}_${invItemId}_${whId}`,
        lines: [{ inventoryItemId: invItemId, warehouseId: whId, quantity: qty, unitCost }],
      });
      setMsg("Opening inventory posted through stock movement ledger.");
      router.refresh();
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Opening inventory failed.");
    } finally {
      setBusy(false);
    }
  }

  async function handleFin(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      await sendJson("/api/factory/onboarding/opening-balances", "POST", {
        batchType: "opening_finance",
        effectiveDate,
        idempotencyKey: `open_fin_${effectiveDate}_${debitAccId}_${creditAccId}`,
        lines: [
          { accountId: debitAccId, debitAmount: finAmt, creditAmount: "0.00" },
          { accountId: creditAccId, debitAmount: "0.00", creditAmount: finAmt },
        ],
      });
      setMsg("Balanced opening financial journal posted.");
      router.refresh();
    } catch (error) {
      setErr(error instanceof Error ? error.message : "Opening financial entry failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {(msg || err) && (
        <div
          className={`rounded-lg border px-4 py-2.5 text-sm ${
            err
              ? "border-red-200 bg-red-50 text-red-700"
              : "border-emerald-200 bg-emerald-50 text-emerald-800"
          }`}
        >
          {err ?? msg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <form
          onSubmit={handleInv}
          className="space-y-3 rounded-xl border border-border bg-surface p-5"
        >
          <h3 className="font-semibold text-foreground">Post Opening Inventory Stock</h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              required
              value={invItemId}
              onChange={(e) => setInvItemId(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
            >
              <option value="">Select Inventory Item</option>
              {items.map((it) => (
                <option key={it.id} value={it.id}>
                  {it.sku} - {it.name}
                </option>
              ))}
            </select>
            <select
              required
              value={whId}
              onChange={(e) => setWhId(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
            >
              <option value="">Select Warehouse</option>
              {warehouses.map((w) => (
                <option key={w.id} value={w.id}>
                  {w.code} - {w.name}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Quantity"
              value={qty}
              onChange={(e) => setQty(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              required
              placeholder="Unit Cost (INR)"
              value={unitCost}
              onChange={(e) => setUnitCost(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
            <input
              type="date"
              required
              value={effectiveDate}
              onChange={(e) => setEffectiveDate(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
          <button
            disabled={busy || !invItemId || !whId}
            className="rounded-lg bg-primary px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            Post Opening Inventory
          </button>
        </form>

        <form
          onSubmit={handleFin}
          className="space-y-3 rounded-xl border border-border bg-surface p-5"
        >
          <h3 className="font-semibold text-foreground">
            Post Balanced Financial Opening Balances
          </h3>
          <div className="grid gap-3 sm:grid-cols-2">
            <select
              required
              value={debitAccId}
              onChange={(e) => setDebitAccId(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  DR: {a.accountCode} - {a.name}
                </option>
              ))}
            </select>
            <select
              required
              value={creditAccId}
              onChange={(e) => setCreditAccId(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
            >
              {accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  CR: {a.accountCode} - {a.name}
                </option>
              ))}
            </select>
            <input
              required
              placeholder="Amount (INR)"
              value={finAmt}
              onChange={(e) => setFinAmt(e.target.value)}
              className="rounded-lg border border-border bg-background px-3 py-2 text-sm"
            />
          </div>
          <button
            disabled={busy || !debitAccId || !creditAccId}
            className="rounded-lg bg-secondary px-4 py-2 text-sm font-medium text-white disabled:opacity-50"
          >
            Post Opening Journal
          </button>
        </form>
      </div>

      <div className="overflow-x-auto rounded-xl border border-border bg-surface">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border bg-muted/40 text-xs uppercase text-muted-foreground">
            <tr>
              <th className="px-4 py-3">Batch Type</th>
              <th className="px-4 py-3">Effective Date</th>
              <th className="px-4 py-3 text-right">Records</th>
              <th className="px-4 py-3 text-right">Total Value</th>
              <th className="px-4 py-3">Status</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {initialBatches.map((b) => (
              <tr key={b.id}>
                <td className="px-4 py-2.5 capitalize">{b.batchType.replace("_", " ")}</td>
                <td className="px-4 py-2.5">{b.effectiveDate}</td>
                <td className="px-4 py-2.5 text-right font-mono">{b.recordCount}</td>
                <td className="px-4 py-2.5 text-right font-mono">₹{b.totalValue}</td>
                <td className="px-4 py-2.5 capitalize">{b.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

export function StaffTrainingClient({
  initialDismissed,
  initialCompletedSteps,
}: {
  initialDismissed: boolean;
  initialCompletedSteps: string[];
}) {
  const [dismissed, setDismissed] = useState(initialDismissed);
  const [completed, setCompleted] = useState<string[]>(initialCompletedSteps);
  const [busy, setBusy] = useState(false);

  const STEPS = [
    "Verify factory profile & GST settings",
    "Review assigned department & shift schedule",
    "Practice product & unit conversion (pieces/packet/carton)",
    "Complete test order-to-dispatch walkthrough",
  ];

  async function save(nextDismissed: boolean, nextCompleted: string[]) {
    setBusy(true);
    try {
      await sendJson("/api/factory/onboarding/checklist", "PATCH", {
        roleCode: "factory_staff",
        dismissed: nextDismissed,
        completedSteps: nextCompleted,
        trainingModeAcknowledged: true,
      });
    } finally {
      setBusy(false);
    }
  }

  function toggleStep(step: string) {
    const next = completed.includes(step)
      ? completed.filter((s) => s !== step)
      : [...completed, step];
    setCompleted(next);
    void save(dismissed, next);
  }

  return (
    <div className="space-y-4 rounded-xl border border-border bg-surface p-6">
      <div className="flex items-center justify-between">
        <div>
          <h3 className="font-semibold text-foreground">
            Role-Specific Staff Onboarding Checklist
          </h3>
          <p className="text-xs text-muted-foreground">
            Dismiss or reopen guidance anytime without affecting operational data.
          </p>
        </div>
        <button
          type="button"
          disabled={busy}
          onClick={() => {
            const next = !dismissed;
            setDismissed(next);
            void save(next, completed);
          }}
          className="rounded-lg border border-border px-3 py-1.5 text-xs font-medium"
        >
          {dismissed ? "Reopen Checklist" : "Dismiss Checklist"}
        </button>
      </div>

      {!dismissed && (
        <ul className="space-y-2">
          {STEPS.map((step) => (
            <li key={step} className="flex items-center gap-3 text-sm">
              <input
                type="checkbox"
                checked={completed.includes(step)}
                onChange={() => toggleStep(step)}
                className="h-4 w-4 rounded border-border"
              />
              <span>{step}</span>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
