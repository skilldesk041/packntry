"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  BOM_COMPONENT_TYPES,
  MACHINE_STATUSES,
  MANUFACTURING_WASTAGE_TYPES,
  PLANNING_MODES,
  PRODUCTION_PLAN_TYPES,
  PRODUCTION_PRIORITIES,
  QUALITY_INSPECTION_STATUSES,
} from "@/server/db/schema";

interface OptionItem {
  id: string;
  label: string;
}

interface BomOption {
  id: string;
  productId: string;
  label: string;
}

export function BomCreateForm({
  products,
  units,
  inventoryItems,
}: {
  products: OptionItem[];
  units: OptionItem[];
  inventoryItems: OptionItem[];
}) {
  const router = useRouter();
  const [bomCode, setBomCode] = React.useState("");
  const [bomName, setBomName] = React.useState("");
  const [productId, setProductId] = React.useState(products[0]?.id ?? "");
  const [outputQuantity, setOutputQuantity] = React.useState("100");
  const [outputUnitId, setOutputUnitId] = React.useState(units[0]?.id ?? "");
  const [effectiveDate, setEffectiveDate] = React.useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [componentProductId, setComponentProductId] = React.useState(products[0]?.id ?? "");
  const [inventoryItemId, setInventoryItemId] = React.useState(inventoryItems[0]?.id ?? "");
  const [componentType, setComponentType] = React.useState<string>(BOM_COMPONENT_TYPES[0]);
  const [quantityPerOutput, setQuantityPerOutput] = React.useState("1");
  const [unitId, setUnitId] = React.useState(units[0]?.id ?? "");
  const [scrapPercent, setScrapPercent] = React.useState("2");
  const [approveImmediately, setApproveImmediately] = React.useState(true);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/manufacturing/boms", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          bomCode,
          bomName,
          productId,
          outputQuantity,
          outputUnitId,
          effectiveDate,
          approveImmediately,
          components: [
            {
              componentProductId,
              inventoryItemId: inventoryItemId || null,
              componentType,
              quantityPerOutput,
              unitId,
              conversionToBase: "1",
              scrapPercent,
            },
          ],
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to create BOM.");
        return;
      }
      setBomCode("");
      setBomName("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-4"
    >
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">BOM Code</label>
        <input
          required
          value={bomCode}
          onChange={(e) => setBomCode(e.target.value.toUpperCase())}
          placeholder="BOM-CUP-250"
          className="h-9 w-full rounded-md border border-border bg-background px-3 font-mono text-sm"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">BOM Name</label>
        <input
          required
          value={bomName}
          onChange={(e) => setBomName(e.target.value)}
          placeholder="250ml Paper Cup Standard"
          className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">
          Finished Product
        </label>
        <select
          required
          value={productId}
          onChange={(e) => setProductId(e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
        >
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">
          Output Qty &amp; Unit
        </label>
        <div className="flex gap-2">
          <input
            required
            value={outputQuantity}
            onChange={(e) => setOutputQuantity(e.target.value)}
            className="h-9 w-24 rounded-md border border-border bg-background px-2 text-sm"
          />
          <select
            required
            value={outputUnitId}
            onChange={(e) => setOutputUnitId(e.target.value)}
            className="h-9 flex-1 rounded-md border border-border bg-background px-2 text-xs"
          >
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">
          Component Product
        </label>
        <select
          required
          value={componentProductId}
          onChange={(e) => setComponentProductId(e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
        >
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">
          Inventory Material
        </label>
        <select
          value={inventoryItemId}
          onChange={(e) => setInventoryItemId(e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
        >
          <option value="">Optional inventory link</option>
          {inventoryItems.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">
          Comp. Type / Qty / Unit
        </label>
        <div className="flex gap-1.5">
          <select
            value={componentType}
            onChange={(e) => setComponentType(e.target.value)}
            className="h-9 rounded-md border border-border bg-background px-2 text-xs"
          >
            {BOM_COMPONENT_TYPES.map((t) => (
              <option key={t} value={t}>
                {t.replace(/_/g, " ")}
              </option>
            ))}
          </select>
          <input
            required
            value={quantityPerOutput}
            onChange={(e) => setQuantityPerOutput(e.target.value)}
            placeholder="Qty"
            className="h-9 w-20 rounded-md border border-border bg-background px-2 text-sm"
          />
          <select
            required
            value={unitId}
            onChange={(e) => setUnitId(e.target.value)}
            className="h-9 flex-1 rounded-md border border-border bg-background px-2 text-xs"
          >
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.label}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div className="flex items-end justify-between gap-2">
        <div className="flex-1">
          <label className="mb-1 block text-xs font-medium text-muted-foreground">
            Scrap % / Effective
          </label>
          <div className="flex gap-1.5">
            <input
              value={scrapPercent}
              onChange={(e) => setScrapPercent(e.target.value)}
              className="h-9 w-16 rounded-md border border-border bg-background px-2 text-sm"
            />
            <input
              type="date"
              value={effectiveDate}
              onChange={(e) => setEffectiveDate(e.target.value)}
              className="h-9 flex-1 rounded-md border border-border bg-background px-2 text-xs"
            />
          </div>
        </div>
        <label className="flex items-center gap-1.5 text-xs">
          <input
            type="checkbox"
            checked={approveImmediately}
            onChange={(e) => setApproveImmediately(e.target.checked)}
          />
          Approve
        </label>
        <button
          disabled={busy || products.length === 0 || units.length === 0}
          type="submit"
          className="h-9 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
        >
          {busy ? "Saving..." : "Create BOM"}
        </button>
      </div>
      {error && <p className="text-xs text-red-600 md:col-span-4">{error}</p>}
    </form>
  );
}

export function MachineCreateForm() {
  const router = useRouter();
  const [machineCode, setMachineCode] = React.useState("");
  const [name, setName] = React.useState("");
  const [category, setCategory] = React.useState("Cup Forming");
  const [ratedCapacity, setRatedCapacity] = React.useState("120");
  const [status, setStatus] = React.useState<string>("available");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/manufacturing/machines", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          machineCode,
          name,
          category,
          ratedCapacity,
          capacityUnit: "units/min",
          status,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to add machine.");
        return;
      }
      setMachineCode("");
      setName("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-5"
    >
      <input
        required
        value={machineCode}
        onChange={(e) => setMachineCode(e.target.value.toUpperCase())}
        placeholder="MC-CUP-01"
        className="h-9 rounded-md border border-border bg-background px-3 font-mono text-sm"
      />
      <input
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="High-Speed Cup Former #1"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <input
        required
        value={category}
        onChange={(e) => setCategory(e.target.value)}
        placeholder="Category"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <div className="flex gap-2">
        <input
          value={ratedCapacity}
          onChange={(e) => setRatedCapacity(e.target.value)}
          placeholder="Capacity"
          className="h-9 w-24 rounded-md border border-border bg-background px-2 text-sm"
        />
        <select
          value={status}
          onChange={(e) => setStatus(e.target.value)}
          className="h-9 flex-1 rounded-md border border-border bg-background px-2 text-xs"
        >
          {MACHINE_STATUSES.map((s) => (
            <option key={s} value={s}>
              {s.replace(/_/g, " ")}
            </option>
          ))}
        </select>
      </div>
      <button
        disabled={busy}
        type="submit"
        className="h-9 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
      >
        {busy ? "Saving..." : "Add Machine"}
      </button>
      {error && <p className="text-xs text-red-600 md:col-span-5">{error}</p>}
    </form>
  );
}

export function ShiftCreateForm({ employees }: { employees: OptionItem[] }) {
  const router = useRouter();
  const [code, setCode] = React.useState("");
  const [name, setName] = React.useState("");
  const [startTime, setStartTime] = React.useState("06:00");
  const [endTime, setEndTime] = React.useState("14:00");
  const [supervisorEmployeeId, setSupervisorEmployeeId] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/manufacturing/shifts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code,
          name,
          startTime,
          endTime,
          supervisorEmployeeId: supervisorEmployeeId || null,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to create shift.");
        return;
      }
      setCode("");
      setName("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-6"
    >
      <input
        required
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        placeholder="SHIFT-A"
        className="h-9 rounded-md border border-border bg-background px-3 font-mono text-sm"
      />
      <input
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Morning Shift"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <input
        required
        value={startTime}
        onChange={(e) => setStartTime(e.target.value)}
        placeholder="06:00"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <input
        required
        value={endTime}
        onChange={(e) => setEndTime(e.target.value)}
        placeholder="14:00"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <select
        value={supervisorEmployeeId}
        onChange={(e) => setSupervisorEmployeeId(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        <option value="">No supervisor</option>
        {employees.map((emp) => (
          <option key={emp.id} value={emp.id}>
            {emp.label}
          </option>
        ))}
      </select>
      <button
        disabled={busy}
        type="submit"
        className="h-9 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
      >
        {busy ? "Saving..." : "Add Shift"}
      </button>
      {error && <p className="text-xs text-red-600 md:col-span-6">{error}</p>}
    </form>
  );
}

export function ProductionPlanCreateForm({
  products,
  boms,
  machines,
  shifts,
}: {
  products: OptionItem[];
  boms: BomOption[];
  machines: OptionItem[];
  shifts: OptionItem[];
}) {
  const router = useRouter();
  const [planType, setPlanType] = React.useState<string>(PRODUCTION_PLAN_TYPES[0]);
  const [planningMode, setPlanningMode] = React.useState<string>(PLANNING_MODES[0]);
  const [productId, setProductId] = React.useState(products[0]?.id ?? "");
  const [bomId, setBomId] = React.useState(boms[0]?.id ?? "");
  const [machineId, setMachineId] = React.useState("");
  const [shiftId, setShiftId] = React.useState("");
  const [plannedQuantity, setPlannedQuantity] = React.useState("1000");
  const [plannedStartDate, setPlannedStartDate] = React.useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [plannedEndDate, setPlannedEndDate] = React.useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [priority, setPriority] = React.useState<string>("normal");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/manufacturing/plans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          planType,
          planningMode,
          productId,
          bomId: bomId || null,
          machineId: machineId || null,
          shiftId: shiftId || null,
          plannedQuantity,
          plannedStartDate,
          plannedEndDate,
          priority,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to create production plan.");
        return;
      }
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-5"
    >
      <select
        value={planType}
        onChange={(e) => setPlanType(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        {PRODUCTION_PLAN_TYPES.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>
      <select
        value={planningMode}
        onChange={(e) => setPlanningMode(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        {PLANNING_MODES.map((m) => (
          <option key={m} value={m}>
            {m.replace(/_/g, " ")}
          </option>
        ))}
      </select>
      <select
        required
        value={productId}
        onChange={(e) => setProductId(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        {products.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
      </select>
      <select
        value={bomId}
        onChange={(e) => setBomId(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        <option value="">Optional BOM</option>
        {boms.map((b) => (
          <option key={b.id} value={b.id}>
            {b.label}
          </option>
        ))}
      </select>
      <input
        required
        value={plannedQuantity}
        onChange={(e) => setPlannedQuantity(e.target.value)}
        placeholder="Planned Qty"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <select
        value={machineId}
        onChange={(e) => setMachineId(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        <option value="">Machine (optional)</option>
        {machines.map((m) => (
          <option key={m.id} value={m.id}>
            {m.label}
          </option>
        ))}
      </select>
      <select
        value={shiftId}
        onChange={(e) => setShiftId(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        <option value="">Shift (optional)</option>
        {shifts.map((s) => (
          <option key={s.id} value={s.id}>
            {s.label}
          </option>
        ))}
      </select>
      <input
        type="date"
        value={plannedStartDate}
        onChange={(e) => setPlannedStartDate(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      />
      <input
        type="date"
        value={plannedEndDate}
        onChange={(e) => setPlannedEndDate(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      />
      <div className="flex gap-2">
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="h-9 flex-1 rounded-md border border-border bg-background px-2 text-xs"
        >
          {PRODUCTION_PRIORITIES.map((p) => (
            <option key={p} value={p}>
              {p}
            </option>
          ))}
        </select>
        <button
          disabled={busy || products.length === 0}
          type="submit"
          className="h-9 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
        >
          {busy ? "Saving..." : "Create Plan"}
        </button>
      </div>
      {error && <p className="text-xs text-red-600 md:col-span-5">{error}</p>}
    </form>
  );
}

export function ManufacturingOrderCreateForm({
  products,
  boms,
  machines,
  shifts,
  employees,
}: {
  products: OptionItem[];
  boms: BomOption[];
  machines: OptionItem[];
  shifts: OptionItem[];
  employees: OptionItem[];
}) {
  const router = useRouter();
  const [productId, setProductId] = React.useState(products[0]?.id ?? "");
  const [bomId, setBomId] = React.useState(boms[0]?.id ?? "");
  const [machineId, setMachineId] = React.useState("");
  const [shiftId, setShiftId] = React.useState("");
  const [assignedOperatorId, setAssignedOperatorId] = React.useState("");
  const [plannedQuantity, setPlannedQuantity] = React.useState("500");
  const [priority, setPriority] = React.useState<string>("normal");
  const [plannedStartDate, setPlannedStartDate] = React.useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [expectedCompletionDate, setExpectedCompletionDate] = React.useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/manufacturing/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId,
          bomId,
          machineId: machineId || null,
          shiftId: shiftId || null,
          assignedOperatorId: assignedOperatorId || null,
          plannedQuantity,
          priority,
          plannedStartDate,
          expectedCompletionDate,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to create Manufacturing Order.");
        return;
      }
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-5"
    >
      <select
        required
        value={productId}
        onChange={(e) => setProductId(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        {products.map((p) => (
          <option key={p.id} value={p.id}>
            {p.label}
          </option>
        ))}
      </select>
      <select
        required
        value={bomId}
        onChange={(e) => setBomId(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        {boms.map((b) => (
          <option key={b.id} value={b.id}>
            {b.label}
          </option>
        ))}
      </select>
      <input
        required
        value={plannedQuantity}
        onChange={(e) => setPlannedQuantity(e.target.value)}
        placeholder="Planned Qty"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <select
        value={machineId}
        onChange={(e) => setMachineId(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        <option value="">Machine (optional)</option>
        {machines.map((m) => (
          <option key={m.id} value={m.id}>
            {m.label}
          </option>
        ))}
      </select>
      <select
        value={shiftId}
        onChange={(e) => setShiftId(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        <option value="">Shift (optional)</option>
        {shifts.map((s) => (
          <option key={s.id} value={s.id}>
            {s.label}
          </option>
        ))}
      </select>
      <select
        value={assignedOperatorId}
        onChange={(e) => setAssignedOperatorId(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        <option value="">Operator (optional)</option>
        {employees.map((emp) => (
          <option key={emp.id} value={emp.id}>
            {emp.label}
          </option>
        ))}
      </select>
      <select
        value={priority}
        onChange={(e) => setPriority(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        {PRODUCTION_PRIORITIES.map((p) => (
          <option key={p} value={p}>
            {p}
          </option>
        ))}
      </select>
      <input
        type="date"
        value={plannedStartDate}
        onChange={(e) => setPlannedStartDate(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      />
      <input
        type="date"
        value={expectedCompletionDate}
        onChange={(e) => setExpectedCompletionDate(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      />
      <button
        disabled={busy || products.length === 0 || boms.length === 0}
        type="submit"
        className="h-9 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
      >
        {busy ? "Creating..." : "Create MO"}
      </button>
      {error && <p className="text-xs text-red-600 md:col-span-5">{error}</p>}
    </form>
  );
}

export function MoLifecycleActions({
  manufacturingOrderId,
  status,
  warehouses,
}: {
  manufacturingOrderId: string;
  status: string;
  warehouses: OptionItem[];
}) {
  const router = useRouter();
  const [warehouseId, setWarehouseId] = React.useState(warehouses[0]?.id ?? "");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function runAction(action: "approve" | "cancel") {
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/manufacturing/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action,
          manufacturingOrderId,
          warehouseId: action === "approve" ? warehouseId : undefined,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || `Failed to ${action} MO.`);
        return;
      }
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2">
      {(status === "draft" || status === "planned") && warehouses.length > 0 && (
        <>
          <select
            value={warehouseId}
            onChange={(e) => setWarehouseId(e.target.value)}
            className="h-9 rounded-md border border-border bg-background px-2 text-xs"
          >
            {warehouses.map((w) => (
              <option key={w.id} value={w.id}>
                {w.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            disabled={busy || !warehouseId}
            onClick={() => void runAction("approve")}
            className="h-9 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:opacity-50"
          >
            Approve &amp; Reserve
          </button>
        </>
      )}
      {status !== "completed" && status !== "cancelled" && (
        <button
          type="button"
          disabled={busy}
          onClick={() => void runAction("cancel")}
          className="h-9 rounded-md border border-red-300 bg-red-50 px-3 text-xs font-semibold text-red-700 disabled:opacity-50"
        >
          Cancel MO
        </button>
      )}
      {error && <span className="text-xs text-red-600">{error}</span>}
    </div>
  );
}

export function ProductionBatchForm({
  manufacturingOrderId,
  warehouses,
}: {
  manufacturingOrderId: string;
  warehouses: OptionItem[];
}) {
  const router = useRouter();
  const [plannedQuantity, setPlannedQuantity] = React.useState("100");
  const [actualOutputQuantity, setActualOutputQuantity] = React.useState("98");
  const [wastageQuantity, setWastageQuantity] = React.useState("2");
  const [durationMinutes, setDurationMinutes] = React.useState("60");
  const [warehouseId, setWarehouseId] = React.useState(warehouses[0]?.id ?? "");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/manufacturing/batches", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          manufacturingOrderId,
          plannedQuantity,
          actualOutputQuantity,
          wastageQuantity,
          durationMinutes: Number(durationMinutes),
          warehouseId: warehouseId || null,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to record production batch.");
        return;
      }
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-6"
    >
      <input
        required
        value={plannedQuantity}
        onChange={(e) => setPlannedQuantity(e.target.value)}
        placeholder="Planned Qty"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <input
        required
        value={actualOutputQuantity}
        onChange={(e) => setActualOutputQuantity(e.target.value)}
        placeholder="Actual Output"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <input
        value={wastageQuantity}
        onChange={(e) => setWastageQuantity(e.target.value)}
        placeholder="Wastage Qty"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <input
        value={durationMinutes}
        onChange={(e) => setDurationMinutes(e.target.value)}
        placeholder="Duration (min)"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <select
        value={warehouseId}
        onChange={(e) => setWarehouseId(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        <option value="">Warehouse</option>
        {warehouses.map((w) => (
          <option key={w.id} value={w.id}>
            {w.label}
          </option>
        ))}
      </select>
      <button
        disabled={busy}
        type="submit"
        className="h-9 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
      >
        {busy ? "Recording..." : "Record Batch"}
      </button>
      {error && <p className="text-xs text-red-600 md:col-span-6">{error}</p>}
    </form>
  );
}

export function QualityInspectionForm({
  manufacturingOrderId,
  batches,
}: {
  manufacturingOrderId: string;
  batches: OptionItem[];
}) {
  const router = useRouter();
  const [productionBatchId, setProductionBatchId] = React.useState(batches[0]?.id ?? "");
  const [inspectedQuantity, setInspectedQuantity] = React.useState("98");
  const [acceptedQuantity, setAcceptedQuantity] = React.useState("95");
  const [rejectedQuantity, setRejectedQuantity] = React.useState("1");
  const [reworkQuantity, setReworkQuantity] = React.useState("2");
  const [decision, setDecision] = React.useState<string>("passed");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/manufacturing/quality", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          manufacturingOrderId,
          productionBatchId,
          inspectedQuantity,
          acceptedQuantity,
          rejectedQuantity,
          reworkQuantity,
          decision,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to record quality inspection.");
        return;
      }
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-7"
    >
      <select
        required
        value={productionBatchId}
        onChange={(e) => setProductionBatchId(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        {batches.map((b) => (
          <option key={b.id} value={b.id}>
            {b.label}
          </option>
        ))}
      </select>
      <input
        required
        value={inspectedQuantity}
        onChange={(e) => setInspectedQuantity(e.target.value)}
        placeholder="Inspected"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <input
        required
        value={acceptedQuantity}
        onChange={(e) => setAcceptedQuantity(e.target.value)}
        placeholder="Accepted"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <input
        value={rejectedQuantity}
        onChange={(e) => setRejectedQuantity(e.target.value)}
        placeholder="Rejected"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <input
        value={reworkQuantity}
        onChange={(e) => setReworkQuantity(e.target.value)}
        placeholder="Rework"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <select
        value={decision}
        onChange={(e) => setDecision(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        {QUALITY_INSPECTION_STATUSES.map((d) => (
          <option key={d} value={d}>
            {d.replace(/_/g, " ")}
          </option>
        ))}
      </select>
      <button
        disabled={busy || batches.length === 0}
        type="submit"
        className="h-9 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
      >
        {busy ? "Saving..." : "Record QC"}
      </button>
      {error && <p className="text-xs text-red-600 md:col-span-7">{error}</p>}
    </form>
  );
}

export function FinishedGoodsReceiptForm({
  manufacturingOrderId,
  batches,
  inspections,
  warehouses,
}: {
  manufacturingOrderId: string;
  batches: OptionItem[];
  inspections: OptionItem[];
  warehouses: OptionItem[];
}) {
  const router = useRouter();
  const [productionBatchId, setProductionBatchId] = React.useState(batches[0]?.id ?? "");
  const [qualityInspectionId, setQualityInspectionId] = React.useState(inspections[0]?.id ?? "");
  const [warehouseId, setWarehouseId] = React.useState(warehouses[0]?.id ?? "");
  const [laborCost, setLaborCost] = React.useState("250");
  const [machineCost, setMachineCost] = React.useState("150");
  const [overheadCost, setOverheadCost] = React.useState("100");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/manufacturing/batches", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          manufacturingOrderId,
          productionBatchId,
          qualityInspectionId,
          warehouseId,
          laborCost,
          machineCost,
          electricityCost: "0",
          overheadCost,
          idempotencyKey: `fg-${productionBatchId}-${qualityInspectionId}`,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to receive finished goods.");
        return;
      }
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-7"
    >
      <select
        required
        value={productionBatchId}
        onChange={(e) => setProductionBatchId(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        {batches.map((b) => (
          <option key={b.id} value={b.id}>
            {b.label}
          </option>
        ))}
      </select>
      <select
        required
        value={qualityInspectionId}
        onChange={(e) => setQualityInspectionId(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        {inspections.map((q) => (
          <option key={q.id} value={q.id}>
            {q.label}
          </option>
        ))}
      </select>
      <select
        required
        value={warehouseId}
        onChange={(e) => setWarehouseId(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        {warehouses.map((w) => (
          <option key={w.id} value={w.id}>
            {w.label}
          </option>
        ))}
      </select>
      <input
        value={laborCost}
        onChange={(e) => setLaborCost(e.target.value)}
        placeholder="Labor Cost"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <input
        value={machineCost}
        onChange={(e) => setMachineCost(e.target.value)}
        placeholder="Machine Cost"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <input
        value={overheadCost}
        onChange={(e) => setOverheadCost(e.target.value)}
        placeholder="Overhead"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <button
        disabled={
          busy || batches.length === 0 || inspections.length === 0 || warehouses.length === 0
        }
        type="submit"
        className="h-9 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
      >
        {busy ? "Posting..." : "Post FG Receipt"}
      </button>
      {error && <p className="text-xs text-red-600 md:col-span-7">{error}</p>}
    </form>
  );
}

export function WastageRecordForm({
  orders,
  inventoryItems,
  units,
}: {
  orders: OptionItem[];
  inventoryItems: OptionItem[];
  units: OptionItem[];
}) {
  const router = useRouter();
  const [manufacturingOrderId, setManufacturingOrderId] = React.useState(orders[0]?.id ?? "");
  const [inventoryItemId, setInventoryItemId] = React.useState(inventoryItems[0]?.id ?? "");
  const [wastageType, setWastageType] = React.useState<string>(MANUFACTURING_WASTAGE_TYPES[0]);
  const [quantity, setQuantity] = React.useState("5");
  const [unitId, setUnitId] = React.useState(units[0]?.id ?? "");
  const [reason, setReason] = React.useState("Trimming scrap during machine setup");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/manufacturing/wastage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          manufacturingOrderId,
          inventoryItemId,
          wastageType,
          quantity,
          unitId,
          reason,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to record wastage.");
        return;
      }
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-6"
    >
      <select
        required
        value={manufacturingOrderId}
        onChange={(e) => setManufacturingOrderId(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        {orders.map((o) => (
          <option key={o.id} value={o.id}>
            {o.label}
          </option>
        ))}
      </select>
      <select
        required
        value={inventoryItemId}
        onChange={(e) => setInventoryItemId(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        {inventoryItems.map((i) => (
          <option key={i.id} value={i.id}>
            {i.label}
          </option>
        ))}
      </select>
      <select
        value={wastageType}
        onChange={(e) => setWastageType(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        {MANUFACTURING_WASTAGE_TYPES.map((w) => (
          <option key={w} value={w}>
            {w.replace(/_/g, " ")}
          </option>
        ))}
      </select>
      <div className="flex gap-1.5">
        <input
          required
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          className="h-9 w-20 rounded-md border border-border bg-background px-2 text-sm"
        />
        <select
          required
          value={unitId}
          onChange={(e) => setUnitId(e.target.value)}
          className="h-9 flex-1 rounded-md border border-border bg-background px-2 text-xs"
        >
          {units.map((u) => (
            <option key={u.id} value={u.id}>
              {u.label}
            </option>
          ))}
        </select>
      </div>
      <input
        required
        value={reason}
        onChange={(e) => setReason(e.target.value)}
        placeholder="Reason"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <button
        disabled={busy || orders.length === 0 || inventoryItems.length === 0}
        type="submit"
        className="h-9 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
      >
        {busy ? "Recording..." : "Record Wastage"}
      </button>
      {error && <p className="text-xs text-red-600 md:col-span-6">{error}</p>}
    </form>
  );
}
