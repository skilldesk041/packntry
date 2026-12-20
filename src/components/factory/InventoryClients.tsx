"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import { DAMAGE_WASTAGE_TYPES, WAREHOUSE_TYPES } from "@/server/db/schema";

export function WarehouseCreateForm() {
  const router = useRouter();
  const [code, setCode] = React.useState("");
  const [name, setName] = React.useState("");
  const [warehouseType, setWarehouseType] = React.useState("factory_storage");
  const [isDefault, setIsDefault] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/inventory/warehouses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ code, name, warehouseType, isDefault }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to create warehouse.");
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
      className="grid gap-3 rounded-xl border border-border bg-surface p-4 md:grid-cols-5"
    >
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">Code</label>
        <input
          required
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          placeholder="WH-MAIN"
          className="h-9 w-full rounded-md border border-border bg-background px-3 font-mono text-sm"
        />
      </div>
      <div className="md:col-span-2">
        <label className="mb-1 block text-xs font-medium text-muted-foreground">
          Warehouse Name
        </label>
        <input
          required
          value={name}
          onChange={(e) => setName(e.target.value)}
          placeholder="Main Factory Store"
          className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
        />
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">Type</label>
        <select
          value={warehouseType}
          onChange={(e) => setWarehouseType(e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
        >
          {WAREHOUSE_TYPES.map((t) => (
            <option key={t} value={t}>
              {t.replace(/_/g, " ")}
            </option>
          ))}
        </select>
      </div>
      <div className="flex items-end justify-between gap-2">
        <label className="flex items-center gap-1.5 text-xs">
          <input
            type="checkbox"
            checked={isDefault}
            onChange={(e) => setIsDefault(e.target.checked)}
          />
          Default
        </label>
        <button
          type="submit"
          disabled={busy}
          className="h-9 rounded-md bg-primary px-4 text-xs font-medium text-white hover:bg-primary/90 disabled:opacity-60"
        >
          {busy ? "Saving..." : "Add Warehouse"}
        </button>
      </div>
      {error ? <p className="text-xs text-danger md:col-span-5">{error}</p> : null}
    </form>
  );
}

export function InventoryItemCreateForm({
  products,
  warehouses,
}: {
  products: Array<{ id: string; productCode: string; name: string; baseUnitId: string }>;
  warehouses: Array<{ id: string; code: string; name: string }>;
}) {
  const router = useRouter();
  const [productId, setProductId] = React.useState(products[0]?.id ?? "");
  const [sku, setSku] = React.useState(products[0]?.productCode ?? "");
  const [defaultWarehouseId, setDefaultWarehouseId] = React.useState(warehouses[0]?.id ?? "");
  const [reorderLevel, setReorderLevel] = React.useState("100");
  const [batchTracked, setBatchTracked] = React.useState(false);
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const prod = products.find((p) => p.id === productId);
    if (!prod) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/inventory/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          productId: prod.id,
          sku: sku || prod.productCode,
          baseUnitId: prod.baseUnitId,
          defaultWarehouseId: defaultWarehouseId || null,
          reorderLevel,
          batchTracked,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to register inventory item.");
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
      <div className="md:col-span-2">
        <label className="mb-1 block text-xs font-medium text-muted-foreground">
          Product Master Item
        </label>
        <select
          required
          value={productId}
          onChange={(e) => {
            const p = products.find((item) => item.id === e.target.value);
            setProductId(e.target.value);
            if (p) setSku(p.productCode);
          }}
          className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
        >
          {products.map((p) => (
            <option key={p.id} value={p.id}>
              {p.productCode} — {p.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">
          Default Warehouse
        </label>
        <select
          value={defaultWarehouseId}
          onChange={(e) => setDefaultWarehouseId(e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
        >
          <option value="">None</option>
          {warehouses.map((w) => (
            <option key={w.id} value={w.id}>
              {w.code} — {w.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">
          Reorder Level
        </label>
        <input
          type="number"
          min="0"
          step="0.01"
          value={reorderLevel}
          onChange={(e) => setReorderLevel(e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2 text-sm"
        />
      </div>
      <div className="flex items-end justify-between gap-2">
        <label className="flex items-center gap-1.5 text-xs">
          <input
            type="checkbox"
            checked={batchTracked}
            onChange={(e) => setBatchTracked(e.target.checked)}
          />
          Batch
        </label>
        <button
          type="submit"
          disabled={busy || !productId}
          className="h-9 rounded-md bg-primary px-4 text-xs font-medium text-white hover:bg-primary/90 disabled:opacity-60"
        >
          {busy ? "Adding..." : "Enable Stock"}
        </button>
      </div>
      {error ? <p className="text-xs text-danger md:col-span-5">{error}</p> : null}
    </form>
  );
}

export function StockMovementForm({
  items,
  warehouses,
}: {
  items: Array<{ id: string; sku: string; productName: string; baseUnitId: string }>;
  warehouses: Array<{ id: string; code: string; name: string }>;
}) {
  const router = useRouter();
  const [inventoryItemId, setInventoryItemId] = React.useState(items[0]?.id ?? "");
  const [warehouseId, setWarehouseId] = React.useState(warehouses[0]?.id ?? "");
  const [movementType, setMovementType] = React.useState("opening_stock");
  const [quantity, setQuantity] = React.useState("100");
  const [unitCost, setUnitCost] = React.useState("10");
  const [reason, setReason] = React.useState("Initial stock posting");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    const item = items.find((i) => i.id === inventoryItemId);
    if (!item || !warehouseId) return;
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/inventory/movements", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inventoryItemId,
          warehouseId,
          movementType,
          quantity,
          unitId: item.baseUnitId,
          unitCost,
          reason,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to post stock movement.");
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
        <label className="mb-1 block text-xs font-medium text-muted-foreground">Item</label>
        <select
          value={inventoryItemId}
          onChange={(e) => setInventoryItemId(e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
        >
          {items.map((i) => (
            <option key={i.id} value={i.id}>
              {i.sku} — {i.productName}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">Warehouse</label>
        <select
          value={warehouseId}
          onChange={(e) => setWarehouseId(e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
        >
          {warehouses.map((w) => (
            <option key={w.id} value={w.id}>
              {w.code} — {w.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">Movement</label>
        <select
          value={movementType}
          onChange={(e) => setMovementType(e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
        >
          <option value="opening_stock">Opening Stock</option>
          <option value="stock_inward">Stock Inward</option>
          <option value="stock_outward">Stock Outward</option>
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">
          Qty & Unit Cost
        </label>
        <div className="flex gap-1">
          <input
            type="number"
            min="0.0001"
            step="0.0001"
            value={quantity}
            onChange={(e) => setQuantity(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
          />
          <input
            type="number"
            min="0"
            step="0.01"
            value={unitCost}
            onChange={(e) => setUnitCost(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
          />
        </div>
      </div>
      <div className="flex items-end gap-2">
        <input
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Reason"
          className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
        />
        <button
          type="submit"
          disabled={busy || !inventoryItemId || !warehouseId}
          className="h-9 shrink-0 rounded-md bg-primary px-3 text-xs font-medium text-white hover:bg-primary/90 disabled:opacity-60"
        >
          {busy ? "Posting..." : "Post"}
        </button>
      </div>
      {error ? <p className="text-xs text-danger md:col-span-6">{error}</p> : null}
    </form>
  );
}

export function PostGrnButton({
  goodsReceiptId,
  warehouses,
}: {
  goodsReceiptId: string;
  warehouses: Array<{ id: string; code: string; name: string }>;
}) {
  const router = useRouter();
  const [warehouseId, setWarehouseId] = React.useState(warehouses[0]?.id ?? "");
  const [busy, setBusy] = React.useState(false);

  async function postGrn() {
    if (!warehouseId) return;
    setBusy(true);
    try {
      const res = await fetch("/api/factory/inventory/purchase-sync", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ goodsReceiptId, warehouseId }),
      });
      if (res.ok) {
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex items-center gap-2">
      <select
        value={warehouseId}
        onChange={(e) => setWarehouseId(e.target.value)}
        className="h-8 rounded border border-border bg-background px-2 text-xs"
      >
        {warehouses.map((w) => (
          <option key={w.id} value={w.id}>
            {w.code}
          </option>
        ))}
      </select>
      <button
        type="button"
        disabled={busy || !warehouseId}
        onClick={() => void postGrn()}
        className="h-8 rounded bg-primary px-3 text-xs font-medium text-white hover:bg-primary/90 disabled:opacity-60"
      >
        {busy ? "Posting..." : "Post to Stock"}
      </button>
    </div>
  );
}

export function InventoryActionButton({
  endpoint,
  method = "PATCH",
  payload,
  label,
}: {
  endpoint: string;
  method?: "POST" | "PATCH";
  payload: Record<string, unknown>;
  label: string;
}) {
  const router = useRouter();
  const [busy, setBusy] = React.useState(false);

  async function run() {
    setBusy(true);
    try {
      const res = await fetch(endpoint, {
        method,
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
      onClick={() => void run()}
      className="h-7 rounded border border-primary/40 bg-primary/10 px-2.5 text-xs font-medium text-primary hover:bg-primary/20 disabled:opacity-60"
    >
      {busy ? "Updating..." : label}
    </button>
  );
}

export function DamageRecordForm({
  items,
  warehouses,
}: {
  items: Array<{ id: string; sku: string; productName: string }>;
  warehouses: Array<{ id: string; code: string; name: string }>;
}) {
  const router = useRouter();
  const [inventoryItemId, setInventoryItemId] = React.useState(items[0]?.id ?? "");
  const [warehouseId, setWarehouseId] = React.useState(warehouses[0]?.id ?? "");
  const [recordType, setRecordType] = React.useState("damaged_inventory");
  const [quantity, setQuantity] = React.useState("1");
  const [reason, setReason] = React.useState("");
  const [busy, setBusy] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    try {
      const res = await fetch("/api/factory/inventory/damage", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          inventoryItemId,
          warehouseId,
          recordType,
          quantity,
          reason,
        }),
      });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setError(data.error || "Failed to record damage/quarantine.");
        return;
      }
      setReason("");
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
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">Item</label>
        <select
          value={inventoryItemId}
          onChange={(e) => setInventoryItemId(e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
        >
          {items.map((i) => (
            <option key={i.id} value={i.id}>
              {i.sku} — {i.productName}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">Warehouse</label>
        <select
          value={warehouseId}
          onChange={(e) => setWarehouseId(e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
        >
          {warehouses.map((w) => (
            <option key={w.id} value={w.id}>
              {w.code} — {w.name}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">Type</label>
        <select
          value={recordType}
          onChange={(e) => setRecordType(e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
        >
          {DAMAGE_WASTAGE_TYPES.map((t) => (
            <option key={t} value={t}>
              {t.replace(/_/g, " ")}
            </option>
          ))}
        </select>
      </div>
      <div>
        <label className="mb-1 block text-xs font-medium text-muted-foreground">Quantity</label>
        <input
          type="number"
          min="0.0001"
          step="0.0001"
          value={quantity}
          onChange={(e) => setQuantity(e.target.value)}
          className="h-9 w-full rounded-md border border-border bg-background px-2 text-sm"
        />
      </div>
      <div className="flex items-end gap-2">
        <input
          required
          value={reason}
          onChange={(e) => setReason(e.target.value)}
          placeholder="Reason..."
          className="h-9 w-full rounded-md border border-border bg-background px-2 text-xs"
        />
        <button
          type="submit"
          disabled={busy || !inventoryItemId || !warehouseId}
          className="h-9 shrink-0 rounded-md bg-primary px-3 text-xs font-medium text-white hover:bg-primary/90 disabled:opacity-60"
        >
          {busy ? "Saving..." : "Record"}
        </button>
      </div>
      {error ? <p className="text-xs text-danger md:col-span-5">{error}</p> : null}
    </form>
  );
}
