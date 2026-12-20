"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Printer } from "lucide-react";

export function SupplierStatusActions({
  supplierId,
  currentStatus,
}: {
  supplierId: string;
  currentStatus: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  async function updateStatus(status: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/factory/purchase/suppliers", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ supplierId, status }),
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap gap-2">
      {currentStatus === "pending_approval" ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => void updateStatus("approved")}
          className="h-8 rounded-md bg-primary px-3 text-xs font-medium text-white hover:bg-primary/90 disabled:opacity-60"
        >
          Approve Supplier
        </button>
      ) : null}
      {currentStatus !== "on_hold" ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => void updateStatus("on_hold")}
          className="h-8 rounded-md border border-border px-3 text-xs font-medium text-foreground hover:bg-muted disabled:opacity-60"
        >
          Put On Hold
        </button>
      ) : (
        <button
          type="button"
          disabled={busy}
          onClick={() => void updateStatus("active")}
          className="h-8 rounded-md bg-primary px-3 text-xs font-medium text-white hover:bg-primary/90 disabled:opacity-60"
        >
          Reactivate
        </button>
      )}
    </div>
  );
}

export function PurchaseOrderActions({
  purchaseOrderId,
  status,
}: {
  purchaseOrderId: string;
  status: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  async function changeStatus(nextStatus: string) {
    setBusy(true);
    try {
      const res = await fetch("/api/factory/purchase/orders", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ purchaseOrderId, status: nextStatus }),
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-2 print:hidden">
      {status === "draft" || status === "pending_approval" ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => void changeStatus("approved")}
          className="h-8 rounded-md bg-primary px-3 text-xs font-medium text-white hover:bg-primary/90 disabled:opacity-60"
        >
          Approve PO
        </button>
      ) : null}
      {status === "approved" ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => void changeStatus("sent")}
          className="h-8 rounded-md bg-secondary px-3 text-xs font-medium text-white hover:bg-secondary/90 disabled:opacity-60"
        >
          Mark Sent to Supplier
        </button>
      ) : null}
      {status !== "cancelled" && status !== "closed" && status !== "fully_received" ? (
        <button
          type="button"
          disabled={busy}
          onClick={() => void changeStatus("cancelled")}
          className="h-8 rounded-md border border-danger/30 px-3 text-xs font-medium text-danger hover:bg-danger/10 disabled:opacity-60"
        >
          Cancel PO
        </button>
      ) : null}
      <button
        type="button"
        onClick={() => window.print()}
        className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-medium text-foreground hover:bg-muted"
      >
        <Printer className="h-3.5 w-3.5" /> Print PO
      </button>
    </div>
  );
}

export function RequisitionCreateForm({
  materials,
  units,
}: {
  materials: Array<{ id: string; productCode: string; name: string; baseUnitId: string }>;
  units: Array<{ id: string; code: string }>;
}) {
  const router = useRouter();
  const [purpose, setPurpose] = React.useState("");
  const [requiredByDate, setRequiredByDate] = React.useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 5);
    return d.toISOString().slice(0, 10);
  });
  const [priority, setPriority] = React.useState("normal");
  const [productId, setProductId] = React.useState(materials[0]?.id ?? "");
  const [unitId, setUnitId] = React.useState(materials[0]?.baseUnitId ?? units[0]?.id ?? "");
  const [qty, setQty] = React.useState("100");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/purchase/requisitions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purpose,
          requiredByDate,
          priority,
          submitImmediately: true,
          lines: [{ productId, unitId, requestedQuantity: qty }],
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to create requisition.");
        return;
      }
      setPurpose("");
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
      <div className="md:col-span-2">
        <label className="mb-1 block text-xs font-medium text-muted-foreground">Purpose</label>
        <input
          required
          value={purpose}
          onChange={(e) => setPurpose(e.target.value)}
          placeholder="Raw material replenishment..."
          className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">Material</label>
        <select
          required
          value={productId}
          onChange={(e) => {
            const mat = materials.find((m) => m.id === e.target.value);
            setProductId(e.target.value);
            if (mat) setUnitId(mat.baseUnitId);
          }}
          className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
        >
          {materials.map((m) => (
            <option key={m.id} value={m.id}>
              {m.productCode} — {m.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">Qty & Unit</label>
        <div className="flex gap-1">
          <input
            type="number"
            min="0.01"
            step="0.01"
            required
            value={qty}
            onChange={(e) => setQty(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-2 text-sm"
          />
          <select
            value={unitId}
            onChange={(e) => setUnitId(e.target.value)}
            className="h-9 rounded-md border border-border bg-background px-2 text-xs"
          >
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.code}
              </option>
            ))}
          </select>
        </div>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">Required By</label>
        <input
          type="date"
          required
          value={requiredByDate}
          onChange={(e) => setRequiredByDate(e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2 text-sm"
        />
      </div>
      <div className="flex items-end gap-2">
        <select
          value={priority}
          onChange={(e) => setPriority(e.target.value)}
          className="h-9 rounded-md border border-border bg-background px-2 text-xs"
        >
          <option value="normal">Normal</option>
          <option value="high">High</option>
          <option value="urgent">Urgent</option>
        </select>
        <button
          type="submit"
          disabled={busy || !productId}
          className="h-9 rounded-md bg-primary px-4 text-xs font-medium text-white hover:bg-primary/90 disabled:opacity-60"
        >
          {busy ? "Saving..." : "Raise PR"}
        </button>
      </div>
      {error ? <p className="text-xs text-danger md:col-span-6">{error}</p> : null}
    </form>
  );
}

export function ApprovalDecisionButtons({
  endpoint,
  payload,
  approveLabel = "Approve",
}: {
  endpoint: string;
  payload: Record<string, unknown>;
  approveLabel?: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  async function handleAction() {
    setBusy(true);
    try {
      const res = await fetch(endpoint, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      disabled={busy}
      onClick={() => void handleAction()}
      className="h-8 rounded-md bg-primary px-3 text-xs font-medium text-white hover:bg-primary/90 disabled:opacity-60"
    >
      {busy ? "Updating..." : approveLabel}
    </button>
  );
}
