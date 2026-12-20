"use client";

import * as React from "react";
import { useRouter } from "next/navigation";

export function MaterialLinkForm({
  suppliers,
  materials,
  units,
}: {
  suppliers: Array<{ id: string; supplierCode: string; legalName: string }>;
  materials: Array<{ id: string; productCode: string; name: string; baseUnitId: string }>;
  units: Array<{ id: string; code: string }>;
}) {
  const router = useRouter();
  const [supplierId, setSupplierId] = React.useState(suppliers[0]?.id ?? "");
  const [productId, setProductId] = React.useState(materials[0]?.id ?? "");
  const [purchaseUnitId, setPurchaseUnitId] = React.useState(
    materials[0]?.baseUnitId ?? units[0]?.id ?? ""
  );
  const [conversionToBase, setConversionToBase] = React.useState("1");
  const [minOrderQuantity, setMinOrderQuantity] = React.useState("1");
  const [lastQuotedPrice, setLastQuotedPrice] = React.useState("");
  const [isPreferred, setIsPreferred] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/purchase/materials", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          supplierId,
          productId,
          purchaseUnitId,
          conversionToBase,
          minOrderQuantity,
          lastQuotedPrice: lastQuotedPrice || null,
          isPreferred,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to link material to supplier.");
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
      <div className="md:col-span-2">
        <label className="mb-1 block text-xs font-medium text-muted-foreground">Supplier</label>
        <select
          required
          value={supplierId}
          onChange={(e) => setSupplierId(e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
        >
          {suppliers.map((s) => (
            <option key={s.id} value={s.id}>
              {s.supplierCode} — {s.legalName}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">Material</label>
        <select
          required
          value={productId}
          onChange={(e) => setProductId(e.target.value)}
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
        <label className="mb-1 block text-xs font-medium text-muted-foreground">
          Purchase Unit & Conv
        </label>
        <div className="flex gap-1">
          <select
            value={purchaseUnitId}
            onChange={(e) => setPurchaseUnitId(e.target.value)}
            className="h-9 rounded-md border border-border bg-background px-2 text-xs"
          >
            {units.map((u) => (
              <option key={u.id} value={u.id}>
                {u.code}
              </option>
            ))}
          </select>
          <input
            type="number"
            step="0.0001"
            min="0.0001"
            value={conversionToBase}
            onChange={(e) => setConversionToBase(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
          />
        </div>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">
          MOQ & Quote (INR)
        </label>
        <div className="flex gap-1">
          <input
            type="number"
            step="0.01"
            min="0.01"
            value={minOrderQuantity}
            onChange={(e) => setMinOrderQuantity(e.target.value)}
            placeholder="MOQ"
            className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
          />
          <input
            type="number"
            step="0.01"
            min="0"
            value={lastQuotedPrice}
            onChange={(e) => setLastQuotedPrice(e.target.value)}
            placeholder="Price"
            className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
          />
        </div>
      </div>
      <div className="flex items-end justify-between gap-2">
        <label className="flex items-center gap-1.5 text-xs">
          <input
            type="checkbox"
            checked={isPreferred}
            onChange={(e) => setIsPreferred(e.target.checked)}
          />
          Preferred
        </label>
        <button
          type="submit"
          disabled={busy || !supplierId || !productId}
          className="h-9 rounded-md bg-primary px-3 text-xs font-medium text-white hover:bg-primary/90 disabled:opacity-60"
        >
          {busy ? "Linking..." : "Link Material"}
        </button>
      </div>
      {error ? <p className="text-xs text-danger md:col-span-6">{error}</p> : null}
    </form>
  );
}

export function RfqCreateForm({
  suppliers,
}: {
  suppliers: Array<{ id: string; supplierCode: string; legalName: string }>;
}) {
  const router = useRouter();
  const [title, setTitle] = React.useState("");
  const [selectedSupplierId, setSelectedSupplierId] = React.useState(suppliers[0]?.id ?? "");
  const [issueDate, setIssueDate] = React.useState(() => new Date().toISOString().slice(0, 10));
  const [responseDeadline, setResponseDeadline] = React.useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  });
  const [busy, setBusy] = React.useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedSupplierId) return;
    setBusy(true);
    try {
      const res = await fetch("/api/factory/purchase/rfq", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title,
          issueDate,
          responseDeadline,
          supplierIds: [selectedSupplierId],
          status: "sent",
        }),
      });
      if (res.ok) {
        setTitle("");
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-5"
    >
      <div className="md:col-span-2">
        <label className="mb-1 block text-xs font-medium text-muted-foreground">RFQ Title</label>
        <input
          required
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Q1 Kraft Paper Reel Procurement"
          className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">
          Invite Supplier
        </label>
        <select
          value={selectedSupplierId}
          onChange={(e) => setSelectedSupplierId(e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
        >
          {suppliers.map((s) => (
            <option key={s.id} value={s.id}>
              {s.supplierCode} — {s.legalName}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">
          Issue / Deadline
        </label>
        <div className="flex gap-1">
          <input
            type="date"
            value={issueDate}
            onChange={(e) => setIssueDate(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-1.5 text-xs"
          />
          <input
            type="date"
            value={responseDeadline}
            onChange={(e) => setResponseDeadline(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-1.5 text-xs"
          />
        </div>
      </div>
      <div className="flex items-end">
        <button
          type="submit"
          disabled={busy || !selectedSupplierId}
          className="h-9 w-full rounded-md bg-primary px-4 text-xs font-medium text-white hover:bg-primary/90 disabled:opacity-60"
        >
          {busy ? "Creating..." : "Create & Send RFQ"}
        </button>
      </div>
    </form>
  );
}

export function QuotationSelectButton({ quotationId }: { quotationId: string }) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  async function selectQuote() {
    setBusy(true);
    try {
      const res = await fetch("/api/factory/purchase/quotations", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          quotationId,
          status: "selected",
          selectionJustification: "Best normalized landed cost and acceptable delivery lead time.",
        }),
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
      onClick={() => void selectQuote()}
      className="h-7 rounded border border-primary/40 bg-primary/10 px-2.5 text-xs font-medium text-primary hover:bg-primary/20 disabled:opacity-60"
    >
      {busy ? "Selecting..." : "Select Quote"}
    </button>
  );
}

export function GrnCreateClient({
  openOrders,
}: {
  openOrders: Array<{
    id: string;
    poNumber: string;
    supplierName: string;
  }>;
}) {
  const router = useRouter();
  const [poId, setPoId] = React.useState(openOrders[0]?.id ?? "");
  const [lines, setLines] = React.useState<
    Array<{
      id: string;
      productName: string;
      unitCode: string;
      orderedQuantity: string;
      receivedQuantity: string;
    }>
  >([]);
  const [acceptedMap, setAcceptedMap] = React.useState<Record<string, string>>({});
  const [rejectedMap, setRejectedMap] = React.useState<Record<string, string>>({});
  const [challanNumber, setChallanNumber] = React.useState("");
  const [receiptDate, setReceiptDate] = React.useState(new Date().toISOString().slice(0, 10));
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function loadPoLines(selectedPoId: string) {
    setPoId(selectedPoId);
    if (!selectedPoId) {
      setLines([]);
      return;
    }
    const res = await fetch(`/api/factory/purchase/orders?id=${encodeURIComponent(selectedPoId)}`);
    if (res.ok) {
      const data = (await res.json()) as {
        lines: Array<{
          id: string;
          productName: string;
          unitCode: string;
          orderedQuantity: string;
          receivedQuantity: string;
        }>;
      };
      setLines(data.lines);
      const nextAcc: Record<string, string> = {};
      const nextRej: Record<string, string> = {};
      for (const l of data.lines) {
        const rem = Math.max(0, Number(l.orderedQuantity) - Number(l.receivedQuantity));
        nextAcc[l.id] = rem > 0 ? String(rem) : "0";
        nextRej[l.id] = "0";
      }
      setAcceptedMap(nextAcc);
      setRejectedMap(nextRej);
    }
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const payloadLines = lines
      .map((l) => {
        const acc = Number(acceptedMap[l.id] || "0");
        const rej = Number(rejectedMap[l.id] || "0");
        return {
          purchaseOrderLineId: l.id,
          receivedQuantity: String(acc + rej),
          acceptedQuantity: String(acc),
          rejectedQuantity: String(rej),
        };
      })
      .filter((l) => Number(l.receivedQuantity) > 0);

    if (payloadLines.length === 0) {
      setError("Enter at least one positive received quantity.");
      return;
    }

    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/purchase/receipts", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          purchaseOrderId: poId,
          receiptDate,
          supplierChallanNumber: challanNumber || null,
          lines: payloadLines,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to record GRN.");
        return;
      }
      setLines([]);
      setChallanNumber("");
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <form
      onSubmit={(e) => void handleSubmit(e)}
      className="space-y-4 rounded-xl border border-border bg-surface p-4"
    >
      <div className="grid gap-3 md:grid-cols-4">
        <div className="md:col-span-2">
          <label className="mb-1 block text-xs font-medium text-muted-foreground">
            Approved / Open Purchase Order
          </label>
          <div className="flex gap-2">
            <select
              value={poId}
              onChange={(e) => void loadPoLines(e.target.value)}
              className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
            >
              <option value="">Select PO to receive</option>
              {openOrders.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.poNumber} — {o.supplierName}
                </option>
              ))}
            </select>
            <button
              type="button"
              onClick={() => void loadPoLines(poId)}
              className="h-9 shrink-0 rounded-md border border-border px-3 text-xs font-medium hover:bg-muted"
            >
              Load Lines
            </button>
          </div>
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-muted-foreground">
            Receipt Date
          </label>
          <input
            type="date"
            value={receiptDate}
            onChange={(e) => setReceiptDate(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-2 text-sm"
          />
        </div>
        <div>
          <label className="mb-1 block text-xs font-medium text-muted-foreground">
            Supplier Challan #
          </label>
          <input
            value={challanNumber}
            onChange={(e) => setChallanNumber(e.target.value)}
            placeholder="CH-2026-001"
            className="h-9 w-full rounded-md border border-border bg-background px-2 text-sm"
          />
        </div>
      </div>

      {lines.length > 0 ? (
        <div className="space-y-2">
          {lines.map((l) => (
            <div
              key={l.id}
              className="grid items-center gap-3 rounded-lg border border-border bg-background p-3 md:grid-cols-5"
            >
              <div className="md:col-span-2">
                <p className="text-sm font-medium text-foreground">{l.productName}</p>
                <p className="text-xs text-muted-foreground">
                  Ordered: {l.orderedQuantity} {l.unitCode} | Already Accepted: {l.receivedQuantity}
                </p>
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-muted-foreground">Accepted Qty</label>
                <input
                  type="number"
                  step="0.0001"
                  min="0"
                  value={acceptedMap[l.id] ?? "0"}
                  onChange={(e) => setAcceptedMap((prev) => ({ ...prev, [l.id]: e.target.value }))}
                  className="h-8 w-full rounded border border-border bg-surface px-2 text-xs"
                />
              </div>
              <div>
                <label className="mb-1 block text-[11px] text-muted-foreground">Rejected Qty</label>
                <input
                  type="number"
                  step="0.0001"
                  min="0"
                  value={rejectedMap[l.id] ?? "0"}
                  onChange={(e) => setRejectedMap((prev) => ({ ...prev, [l.id]: e.target.value }))}
                  className="h-8 w-full rounded border border-border bg-surface px-2 text-xs"
                />
              </div>
              <div className="flex justify-end">
                <button
                  type="submit"
                  disabled={busy}
                  className="h-8 rounded-md bg-primary px-4 text-xs font-medium text-white hover:bg-primary/90 disabled:opacity-60"
                >
                  {busy ? "Recording..." : "Record GRN"}
                </button>
              </div>
            </div>
          ))}
        </div>
      ) : null}

      {error ? <p className="text-xs text-danger">{error}</p> : null}
    </form>
  );
}
