"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { Plus, Trash2 } from "lucide-react";
import { SupplierSelector, type SupplierOption } from "@/components/factory/SupplierSelector";
import type { MaterialOption } from "@/components/factory/MaterialSelector";
import { SUPPLIER_PAYMENT_TERMS } from "@/server/db/schema";

interface UnitOption {
  id: string;
  code: string;
  name: string;
}

interface PoDraftLine {
  productId: string;
  unitId: string;
  orderedQuantity: string;
  unitPrice: string;
  discountPercent: string;
  taxRatePercent: string;
  remarks: string;
}

export function PurchaseOrderCreateClient({
  suppliers,
  materials,
  units,
}: {
  suppliers: SupplierOption[];
  materials: MaterialOption[];
  units: UnitOption[];
}) {
  const router = useRouter();
  const [supplierId, setSupplierId] = React.useState("");
  const [orderDate, setOrderDate] = React.useState(() => new Date().toISOString().slice(0, 10));
  const [expectedDeliveryDate, setExpectedDeliveryDate] = React.useState(() => {
    const d = new Date();
    d.setDate(d.getDate() + 7);
    return d.toISOString().slice(0, 10);
  });
  const [paymentTerm, setPaymentTerm] = React.useState("net_30");
  const [freightCharges, setFreightCharges] = React.useState("0");
  const [otherCharges, setOtherCharges] = React.useState("0");
  const [deliveryAddress, setDeliveryAddress] = React.useState("");
  const [termsAndConditions, setTermsAndConditions] = React.useState("");
  const [submitForApproval, setSubmitForApproval] = React.useState(true);
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [lines, setLines] = React.useState<PoDraftLine[]>([
    {
      productId: materials[0]?.id ?? "",
      unitId: materials[0]?.baseUnitId ?? units[0]?.id ?? "",
      orderedQuantity: "1",
      unitPrice: "0",
      discountPercent: "0",
      taxRatePercent: materials[0]?.taxRatePercent ?? "18",
      remarks: "",
    },
  ]);

  function updateLine(index: number, patch: Partial<PoDraftLine>) {
    setLines((prev) => prev.map((line, idx) => (idx === index ? { ...line, ...patch } : line)));
  }

  function addLine() {
    setLines((prev) => [
      ...prev,
      {
        productId: materials[0]?.id ?? "",
        unitId: materials[0]?.baseUnitId ?? units[0]?.id ?? "",
        orderedQuantity: "1",
        unitPrice: "0",
        discountPercent: "0",
        taxRatePercent: materials[0]?.taxRatePercent ?? "18",
        remarks: "",
      },
    ]);
  }

  function removeLine(index: number) {
    if (lines.length <= 1) return;
    setLines((prev) => prev.filter((_, idx) => idx !== index));
  }

  const previewTotal = React.useMemo(() => {
    let total = 0;
    for (const l of lines) {
      const qty = Number(l.orderedQuantity) || 0;
      const price = Number(l.unitPrice) || 0;
      const disc = Number(l.discountPercent) || 0;
      const tax = Number(l.taxRatePercent) || 0;
      const gross = qty * price;
      const net = gross * (1 - disc / 100);
      total += net * (1 + tax / 100);
    }
    total += (Number(freightCharges) || 0) + (Number(otherCharges) || 0);
    return total.toFixed(2);
  }, [lines, freightCharges, otherCharges]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/purchase/orders", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          supplierId,
          orderDate,
          expectedDeliveryDate,
          paymentTerm,
          freightCharges,
          otherCharges,
          deliveryAddress: deliveryAddress || null,
          termsAndConditions: termsAndConditions || null,
          submitForApproval,
          lines,
        }),
      });
      const data = (await res.json()) as { order?: { id: string }; error?: string };
      if (!res.ok || !data.order) {
        setError(data.error || "Failed to create Purchase Order.");
        return;
      }
      router.push(`/factory/purchase/orders/${data.order.id}`);
      router.refresh();
    } catch {
      setError("Network error while creating Purchase Order.");
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-6">
      {error ? (
        <div className="rounded-lg border border-danger/30 bg-danger/10 px-4 py-3 text-sm text-danger">
          {error}
        </div>
      ) : null}

      <div className="grid gap-4 rounded-xl border border-border bg-surface p-5 md:grid-cols-3">
        <div className="md:col-span-2">
          <SupplierSelector
            value={supplierId}
            initialSuppliers={suppliers}
            required
            onChange={(sup) => {
              setSupplierId(sup?.id ?? "");
              if (sup?.paymentTerm) {
                setPaymentTerm(sup.paymentTerm);
              }
            }}
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-foreground">Payment Terms</label>
          <select
            value={paymentTerm}
            onChange={(e) => setPaymentTerm(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
          >
            {SUPPLIER_PAYMENT_TERMS.map((p) => (
              <option key={p} value={p}>
                {p.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-foreground">Order Date</label>
          <input
            type="date"
            required
            value={orderDate}
            onChange={(e) => setOrderDate(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-foreground">
            Expected Delivery Date
          </label>
          <input
            type="date"
            required
            value={expectedDeliveryDate}
            onChange={(e) => setExpectedDeliveryDate(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-foreground">
            Freight Charges (INR)
          </label>
          <input
            type="number"
            step="0.01"
            min="0"
            value={freightCharges}
            onChange={(e) => setFreightCharges(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
          />
        </div>
      </div>

      <div className="space-y-4 rounded-xl border border-border bg-surface p-5">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-semibold text-foreground">Order Line Items</h2>
          <button
            type="button"
            onClick={addLine}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-border px-3 text-xs font-medium text-foreground hover:bg-muted"
          >
            <Plus className="h-3.5 w-3.5" /> Add Line
          </button>
        </div>

        <div className="space-y-3">
          {lines.map((line, index) => (
            <div
              key={index}
              className="grid gap-3 rounded-lg border border-border bg-background p-3 md:grid-cols-7"
            >
              <div className="md:col-span-2">
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Material
                </label>
                <select
                  required
                  value={line.productId}
                  onChange={(e) => {
                    const mat = materials.find((m) => m.id === e.target.value);
                    updateLine(index, {
                      productId: e.target.value,
                      unitId: mat?.baseUnitId ?? line.unitId,
                      taxRatePercent: mat?.taxRatePercent ?? line.taxRatePercent,
                    });
                  }}
                  className="h-8 w-full rounded border border-border bg-surface px-2 text-xs"
                >
                  <option value="">Select material</option>
                  {materials.map((m) => (
                    <option key={m.id} value={m.id}>
                      {m.productCode} — {m.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">Unit</label>
                <select
                  required
                  value={line.unitId}
                  onChange={(e) => updateLine(index, { unitId: e.target.value })}
                  className="h-8 w-full rounded border border-border bg-surface px-2 text-xs"
                >
                  {units.map((u) => (
                    <option key={u.id} value={u.id}>
                      {u.code}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">Qty</label>
                <input
                  type="number"
                  step="0.0001"
                  min="0.0001"
                  required
                  value={line.orderedQuantity}
                  onChange={(e) => updateLine(index, { orderedQuantity: e.target.value })}
                  className="h-8 w-full rounded border border-border bg-surface px-2 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Unit Price
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  required
                  value={line.unitPrice}
                  onChange={(e) => updateLine(index, { unitPrice: e.target.value })}
                  className="h-8 w-full rounded border border-border bg-surface px-2 text-xs"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-medium text-muted-foreground">
                  Tax %
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0"
                  value={line.taxRatePercent}
                  onChange={(e) => updateLine(index, { taxRatePercent: e.target.value })}
                  className="h-8 w-full rounded border border-border bg-surface px-2 text-xs"
                />
              </div>

              <div className="flex items-end justify-end">
                <button
                  type="button"
                  onClick={() => removeLine(index)}
                  disabled={lines.length <= 1}
                  className="inline-flex h-8 w-8 items-center justify-center rounded border border-border text-muted-foreground hover:text-danger disabled:opacity-40"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="grid gap-4 pt-2 md:grid-cols-2">
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              Delivery Address
            </label>
            <input
              value={deliveryAddress}
              onChange={(e) => setDeliveryAddress(e.target.value)}
              placeholder="Factory Warehouse / Receiving Bay"
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-xs font-medium text-muted-foreground">
              Other Charges (INR)
            </label>
            <input
              type="number"
              step="0.01"
              min="0"
              value={otherCharges}
              onChange={(e) => setOtherCharges(e.target.value)}
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-xs font-medium text-muted-foreground">
            Terms & Conditions
          </label>
          <textarea
            rows={2}
            value={termsAndConditions}
            onChange={(e) => setTermsAndConditions(e.target.value)}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-border bg-surface p-4">
        <label className="flex items-center gap-2 text-sm text-foreground">
          <input
            type="checkbox"
            checked={submitForApproval}
            onChange={(e) => setSubmitForApproval(e.target.checked)}
          />
          Submit immediately for PO approval
        </label>

        <div className="flex items-center gap-4">
          <div className="text-right">
            <p className="text-xs text-muted-foreground">Estimated Grand Total</p>
            <p className="text-lg font-bold text-foreground">INR {previewTotal}</p>
          </div>
          <button
            type="submit"
            disabled={submitting || !supplierId}
            className="h-9 rounded-md bg-primary px-5 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-60"
          >
            {submitting ? "Creating..." : "Create Purchase Order"}
          </button>
        </div>
      </div>
    </form>
  );
}
