"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  FULFILLMENT_ORDER_TYPES,
  INBOUND_SOURCE_TYPES,
  PACKAGE_TYPES,
  PICKING_MODES,
  STORAGE_LOCATION_TYPES,
  WAREHOUSE_STAFF_ROLES,
} from "@/server/db/schema";

interface OptionItem {
  id: string;
  label: string;
}

export function LocationCreateForm({
  warehouses,
  locations,
}: {
  warehouses: OptionItem[];
  locations: OptionItem[];
}) {
  const router = useRouter();
  const [warehouseId, setWarehouseId] = React.useState(warehouses[0]?.id ?? "");
  const [parentLocationId, setParentLocationId] = React.useState("");
  const [locationType, setLocationType] = React.useState<string>("bin");
  const [code, setCode] = React.useState("");
  const [name, setName] = React.useState("");
  const [barcode, setBarcode] = React.useState("");
  const [storageCapacity, setStorageCapacity] = React.useState("1000");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/warehouse/locations", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          warehouseId,
          parentLocationId: parentLocationId || null,
          locationType,
          code,
          name,
          barcode: barcode || null,
          storageCapacity: storageCapacity || null,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to create storage location.");
        return;
      }
      setCode("");
      setName("");
      setBarcode("");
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
      <select
        value={parentLocationId}
        onChange={(e) => setParentLocationId(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        <option value="">Root (No Parent)</option>
        {locations.map((l) => (
          <option key={l.id} value={l.id}>
            {l.label}
          </option>
        ))}
      </select>
      <select
        value={locationType}
        onChange={(e) => setLocationType(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        {STORAGE_LOCATION_TYPES.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>
      <input
        required
        value={code}
        onChange={(e) => setCode(e.target.value.toUpperCase())}
        placeholder="LOC-Z1-R1-B1"
        className="h-9 rounded-md border border-border bg-background px-3 font-mono text-sm"
      />
      <input
        required
        value={name}
        onChange={(e) => setName(e.target.value)}
        placeholder="Rack A Shelf 2 Bin 1"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <input
        value={barcode}
        onChange={(e) => setBarcode(e.target.value)}
        placeholder="Internal Barcode / QR"
        className="h-9 rounded-md border border-border bg-background px-3 font-mono text-sm"
      />
      <input
        value={storageCapacity}
        onChange={(e) => setStorageCapacity(e.target.value)}
        placeholder="Capacity"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <button
        disabled={busy || warehouses.length === 0}
        type="submit"
        className="h-9 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
      >
        {busy ? "Adding..." : "Add Location"}
      </button>
      {error && <p className="text-xs text-red-600 md:col-span-4">{error}</p>}
    </form>
  );
}

export function InboundReceiptForm({
  warehouses,
  inventoryItems,
}: {
  warehouses: OptionItem[];
  inventoryItems: OptionItem[];
}) {
  const router = useRouter();
  const [warehouseId, setWarehouseId] = React.useState(warehouses[0]?.id ?? "");
  const [sourceType, setSourceType] = React.useState<string>("manufacturing_fg");
  const [sourceDocumentRef, setSourceDocumentRef] = React.useState("");
  const [alreadyPostedUpstream, setAlreadyPostedUpstream] = React.useState(true);
  const [receivingDate, setReceivingDate] = React.useState(() =>
    new Date().toISOString().slice(0, 10)
  );
  const [inventoryItemId, setInventoryItemId] = React.useState(inventoryItems[0]?.id ?? "");
  const [expectedQuantity, setExpectedQuantity] = React.useState("100");
  const [acceptedQuantity, setAcceptedQuantity] = React.useState("100");
  const [rejectedQuantity, setRejectedQuantity] = React.useState("0");
  const [idempotencyKey, setIdempotencyKey] = React.useState(
    () => `inb-${Math.random().toString(36).slice(2, 10)}`
  );
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const receivedNum = Number(acceptedQuantity) + Number(rejectedQuantity);
      const res = await fetch("/api/factory/warehouse/receiving", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          warehouseId,
          sourceType,
          sourceDocumentRef: sourceDocumentRef || null,
          alreadyPostedUpstream,
          receivingDate,
          idempotencyKey,
          lines: [
            {
              inventoryItemId,
              expectedQuantity,
              receivedQuantity: String(receivedNum),
              acceptedQuantity,
              rejectedQuantity,
              damagedQuantity: "0",
            },
          ],
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to record inbound receipt.");
        return;
      }
      setIdempotencyKey(`inb-${Math.random().toString(36).slice(2, 10)}`);
      setSourceDocumentRef("");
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
      <select
        value={sourceType}
        onChange={(e) => setSourceType(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        {INBOUND_SOURCE_TYPES.map((t) => (
          <option key={t} value={t}>
            {t.replace(/_/g, " ")}
          </option>
        ))}
      </select>
      <input
        value={sourceDocumentRef}
        onChange={(e) => setSourceDocumentRef(e.target.value)}
        placeholder="PO / FG / Transfer Ref"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <input
        type="date"
        value={receivingDate}
        onChange={(e) => setReceivingDate(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      />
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
      <div className="flex gap-1.5">
        <input
          required
          value={expectedQuantity}
          onChange={(e) => setExpectedQuantity(e.target.value)}
          placeholder="Exp"
          className="h-9 w-1/3 rounded-md border border-border bg-background px-2 text-sm"
        />
        <input
          required
          value={acceptedQuantity}
          onChange={(e) => setAcceptedQuantity(e.target.value)}
          placeholder="Acc"
          className="h-9 w-1/3 rounded-md border border-border bg-background px-2 text-sm"
        />
        <input
          value={rejectedQuantity}
          onChange={(e) => setRejectedQuantity(e.target.value)}
          placeholder="Rej"
          className="h-9 w-1/3 rounded-md border border-border bg-background px-2 text-sm"
        />
      </div>
      <label className="flex items-center gap-2 text-xs">
        <input
          type="checkbox"
          checked={alreadyPostedUpstream}
          onChange={(e) => setAlreadyPostedUpstream(e.target.checked)}
        />
        Already posted upstream
      </label>
      <button
        disabled={busy || warehouses.length === 0 || inventoryItems.length === 0}
        type="submit"
        className="h-9 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
      >
        {busy ? "Recording..." : "Receive Goods"}
      </button>
      {error && <p className="text-xs text-red-600 md:col-span-4">{error}</p>}
    </form>
  );
}

export function PutawayCompleteForm({
  tasks,
  locations,
}: {
  tasks: OptionItem[];
  locations: OptionItem[];
}) {
  const router = useRouter();
  const [putawayTaskId, setPutawayTaskId] = React.useState(tasks[0]?.id ?? "");
  const [targetLocationId, setTargetLocationId] = React.useState(locations[0]?.id ?? "");
  const [putawayQuantity, setPutawayQuantity] = React.useState("100");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/warehouse/putaway", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          putawayTaskId,
          targetLocationId,
          putawayQuantity,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to complete putaway.");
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
      className="grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-4"
    >
      <select
        required
        value={putawayTaskId}
        onChange={(e) => setPutawayTaskId(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        {tasks.map((t) => (
          <option key={t.id} value={t.id}>
            {t.label}
          </option>
        ))}
      </select>
      <select
        required
        value={targetLocationId}
        onChange={(e) => setTargetLocationId(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        {locations.map((l) => (
          <option key={l.id} value={l.id}>
            {l.label}
          </option>
        ))}
      </select>
      <input
        required
        value={putawayQuantity}
        onChange={(e) => setPutawayQuantity(e.target.value)}
        placeholder="Putaway Qty"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <button
        disabled={busy || tasks.length === 0 || locations.length === 0}
        type="submit"
        className="h-9 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
      >
        {busy ? "Confirming..." : "Confirm Putaway"}
      </button>
      {error && <p className="text-xs text-red-600 md:col-span-4">{error}</p>}
    </form>
  );
}

export function FulfillmentCreateForm({
  warehouses,
  inventoryItems,
}: {
  warehouses: OptionItem[];
  inventoryItems: OptionItem[];
}) {
  const router = useRouter();
  const [warehouseId, setWarehouseId] = React.useState(warehouses[0]?.id ?? "");
  const [sourceOrderNumber, setSourceOrderNumber] = React.useState("");
  const [orderType, setOrderType] = React.useState<string>("wholesale");
  const [inventoryItemId, setInventoryItemId] = React.useState(inventoryItems[0]?.id ?? "");
  const [orderedQuantity, setOrderedQuantity] = React.useState("100");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/warehouse/fulfillments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          warehouseId: warehouseId || null,
          sourceOrderNumber,
          orderType,
          lines: [{ inventoryItemId, orderedQuantity }],
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to create fulfillment order.");
        return;
      }
      setSourceOrderNumber("");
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
        value={sourceOrderNumber}
        onChange={(e) => setSourceOrderNumber(e.target.value.toUpperCase())}
        placeholder="ORD-2026-1001"
        className="h-9 rounded-md border border-border bg-background px-3 font-mono text-sm"
      />
      <select
        value={orderType}
        onChange={(e) => setOrderType(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        {FULFILLMENT_ORDER_TYPES.map((t) => (
          <option key={t} value={t}>
            {t}
          </option>
        ))}
      </select>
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
      <input
        required
        value={orderedQuantity}
        onChange={(e) => setOrderedQuantity(e.target.value)}
        placeholder="Ordered Qty"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <button
        disabled={busy || inventoryItems.length === 0}
        type="submit"
        className="h-9 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
      >
        {busy ? "Creating..." : "Create Fulfillment"}
      </button>
      {error && <p className="text-xs text-red-600 md:col-span-6">{error}</p>}
    </form>
  );
}

export function FulfillmentWorkflowPanel({
  fulfillmentOrderId,
  status,
  warehouses,
  lines,
  pickLines,
}: {
  fulfillmentOrderId: string;
  status: string;
  warehouses: OptionItem[];
  lines: Array<{ id: string; label: string }>;
  pickLines: Array<{ id: string; label: string }>;
}) {
  const router = useRouter();
  const [warehouseId, setWarehouseId] = React.useState(warehouses[0]?.id ?? "");
  const [pickingMode, setPickingMode] = React.useState<string>("fifo");
  const [pickingTaskLineId, setPickingTaskLineId] = React.useState(pickLines[0]?.id ?? "");
  const [scannedSku, setScannedSku] = React.useState("");
  const [pickQuantity, setPickQuantity] = React.useState("100");
  const [packageType, setPackageType] = React.useState<string>("carton");
  const [actualWeightKg, setActualWeightKg] = React.useState("5.5");
  const [packedQuantity, setPackedQuantity] = React.useState("100");
  const [carrierName, setCarrierName] = React.useState("PacknTry Fleet Dispatch");
  const [busy, setBusy] = React.useState(false);
  const [msg, setMsg] = React.useState<string | null>(null);
  const [err, setErr] = React.useState<string | null>(null);

  async function callApi(url: string, method: string, body: unknown, successText: string) {
    setBusy(true);
    setMsg(null);
    setErr(null);
    try {
      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(body),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErr(data.error || "Operation failed.");
        return;
      }
      setMsg(successText);
      router.refresh();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-border bg-surface p-4">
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
          onClick={() =>
            void callApi(
              "/api/factory/warehouse/fulfillments",
              "PATCH",
              { action: "allocate", fulfillmentOrderId, warehouseId },
              "Stock allocated."
            )
          }
          className="h-9 rounded-md bg-primary px-3 text-xs font-semibold text-primary-foreground disabled:opacity-50"
        >
          1. Allocate Stock
        </button>

        <select
          value={pickingMode}
          onChange={(e) => setPickingMode(e.target.value)}
          className="h-9 rounded-md border border-border bg-background px-2 text-xs"
        >
          {PICKING_MODES.map((m) => (
            <option key={m} value={m}>
              {m.replace(/_/g, " ")}
            </option>
          ))}
        </select>
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void callApi(
              "/api/factory/warehouse/picking",
              "POST",
              { fulfillmentOrderId, pickingMode },
              "Picking task created."
            )
          }
          className="h-9 rounded-md border border-border bg-background px-3 text-xs font-semibold disabled:opacity-50"
        >
          2. Create Pick Task
        </button>

        {status !== "handed_over" && status !== "cancelled" && (
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void callApi(
                "/api/factory/warehouse/fulfillments",
                "PATCH",
                {
                  action: "cancel",
                  fulfillmentOrderId,
                  reason: "Cancelled by warehouse supervisor",
                },
                "Fulfillment cancelled and stock released."
              )
            }
            className="h-9 rounded-md border border-red-300 bg-red-50 px-3 text-xs font-semibold text-red-700 disabled:opacity-50"
          >
            Cancel Fulfillment
          </button>
        )}
      </div>

      {pickLines.length > 0 && (
        <div className="grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-4">
          <select
            value={pickingTaskLineId}
            onChange={(e) => setPickingTaskLineId(e.target.value)}
            className="h-10 rounded-md border border-border bg-background px-2 text-xs"
          >
            {pickLines.map((p) => (
              <option key={p.id} value={p.id}>
                {p.label}
              </option>
            ))}
          </select>
          <input
            value={scannedSku}
            onChange={(e) => setScannedSku(e.target.value)}
            placeholder="Scan SKU Barcode..."
            className="h-10 rounded-md border border-border bg-background px-3 font-mono text-sm"
          />
          <input
            value={pickQuantity}
            onChange={(e) => setPickQuantity(e.target.value)}
            placeholder="Pick Qty"
            className="h-10 rounded-md border border-border bg-background px-3 text-sm"
          />
          <button
            type="button"
            disabled={busy || !scannedSku}
            onClick={() =>
              void callApi(
                "/api/factory/warehouse/picking",
                "PATCH",
                { pickingTaskLineId, scannedSku, pickQuantity },
                "Barcode verified & picked."
              )
            }
            className="h-10 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
          >
            3. Scan &amp; Pick
          </button>
        </div>
      )}

      {lines.length > 0 && (
        <div className="grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-4">
          <select
            value={packageType}
            onChange={(e) => setPackageType(e.target.value)}
            className="h-9 rounded-md border border-border bg-background px-2 text-xs"
          >
            {PACKAGE_TYPES.map((p) => (
              <option key={p} value={p}>
                {p}
              </option>
            ))}
          </select>
          <input
            value={packedQuantity}
            onChange={(e) => setPackedQuantity(e.target.value)}
            placeholder="Pack Qty (Line 1)"
            className="h-9 rounded-md border border-border bg-background px-3 text-sm"
          />
          <input
            value={actualWeightKg}
            onChange={(e) => setActualWeightKg(e.target.value)}
            placeholder="Weight (kg)"
            className="h-9 rounded-md border border-border bg-background px-3 text-sm"
          />
          <button
            type="button"
            disabled={busy}
            onClick={() =>
              void callApi(
                "/api/factory/warehouse/packing",
                "POST",
                {
                  fulfillmentOrderId,
                  packageType,
                  actualWeightKg,
                  items: [{ fulfillmentLineId: lines[0].id, packedQuantity }],
                  idempotencyKey: `pack-${fulfillmentOrderId}-${Date.now()}`,
                },
                "Package created."
              )
            }
            className="h-9 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
          >
            4. Pack Package
          </button>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-surface p-4">
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void callApi(
              "/api/factory/warehouse/verification",
              "POST",
              {
                fulfillmentOrderId,
                decision: "approved",
                checklistResults: { sku_verified: true, weight_verified: true, label_ok: true },
              },
              "Verification passed. Ready for dispatch."
            )
          }
          className="h-9 rounded-md bg-emerald-700 px-4 text-xs font-semibold text-white disabled:opacity-50"
        >
          5. Approve Final Verification
        </button>

        <input
          value={carrierName}
          onChange={(e) => setCarrierName(e.target.value)}
          placeholder="Receiver / Carrier"
          className="h-9 rounded-md border border-border bg-background px-3 text-sm"
        />
        <button
          type="button"
          disabled={busy}
          onClick={() =>
            void callApi(
              "/api/factory/warehouse/dispatch",
              "POST",
              {
                fulfillmentOrderId,
                carrierOrReceiverName: carrierName,
                idempotencyKey: `handover-${fulfillmentOrderId}`,
              },
              "Dispatched & handed over."
            )
          }
          className="h-9 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
        >
          6. Confirm Dispatch Handover
        </button>
      </div>

      {msg && <p className="text-xs font-medium text-emerald-700">{msg}</p>}
      {err && <p className="text-xs font-medium text-red-600">{err}</p>}
    </div>
  );
}

export function ReturnReceiveForm({
  warehouses,
  inventoryItems,
}: {
  warehouses: OptionItem[];
  inventoryItems: OptionItem[];
}) {
  const router = useRouter();
  const [warehouseId, setWarehouseId] = React.useState(warehouses[0]?.id ?? "");
  const [inventoryItemId, setInventoryItemId] = React.useState(inventoryItems[0]?.id ?? "");
  const [returnedQuantity, setReturnedQuantity] = React.useState("10");
  const [returnReason, setReturnReason] = React.useState("Transit carton damage");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/warehouse/returns", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          warehouseId,
          inventoryItemId,
          returnedQuantity,
          returnReason,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to log return.");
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
      <input
        required
        value={returnedQuantity}
        onChange={(e) => setReturnedQuantity(e.target.value)}
        placeholder="Return Qty"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <input
        required
        value={returnReason}
        onChange={(e) => setReturnReason(e.target.value)}
        placeholder="Return Reason"
        className="h-9 rounded-md border border-border bg-background px-3 text-sm"
      />
      <button
        disabled={busy || warehouses.length === 0 || inventoryItems.length === 0}
        type="submit"
        className="h-9 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
      >
        {busy ? "Logging..." : "Receive Return"}
      </button>
      {error && <p className="text-xs text-red-600 md:col-span-5">{error}</p>}
    </form>
  );
}

export function WarehouseStaffAssignForm({
  warehouses,
  users,
}: {
  warehouses: OptionItem[];
  users: OptionItem[];
}) {
  const router = useRouter();
  const [warehouseId, setWarehouseId] = React.useState(warehouses[0]?.id ?? "");
  const [userId, setUserId] = React.useState(users[0]?.id ?? "");
  const [staffRole, setStaffRole] = React.useState<string>("picker");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/warehouse/staff", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ warehouseId, userId, staffRole }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to assign warehouse staff.");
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
      className="grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-4"
    >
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
      <select
        required
        value={userId}
        onChange={(e) => setUserId(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        {users.map((u) => (
          <option key={u.id} value={u.id}>
            {u.label}
          </option>
        ))}
      </select>
      <select
        value={staffRole}
        onChange={(e) => setStaffRole(e.target.value)}
        className="h-9 rounded-md border border-border bg-background px-2 text-xs"
      >
        {WAREHOUSE_STAFF_ROLES.map((r) => (
          <option key={r} value={r}>
            {r.replace(/_/g, " ")}
          </option>
        ))}
      </select>
      <button
        disabled={busy || warehouses.length === 0 || users.length === 0}
        type="submit"
        className="h-9 rounded-md bg-primary px-4 text-xs font-semibold text-primary-foreground disabled:opacity-50"
      >
        {busy ? "Assigning..." : "Assign Staff"}
      </button>
      {error && <p className="text-xs text-red-600 md:col-span-4">{error}</p>}
    </form>
  );
}
