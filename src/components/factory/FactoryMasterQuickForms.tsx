"use client";

import { Plus } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { InlineAlert } from "@/components/feedback/Feedback";
import { FormField } from "@/components/forms/FormField";
import { Input } from "@/components/forms/Input";
import { Button } from "@/components/ui/Button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/Card";

function toUpperCode(value: string): string {
  return value
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "")
    .slice(0, 32);
}

function extractApiError(data: unknown, status: number): string {
  if (data && typeof data === "object" && "error" in data) {
    const err = (data as { error?: unknown }).error;
    if (typeof err === "string") return err;
    if (err && typeof err === "object" && "message" in err) {
      const msg = (err as { message?: unknown }).message;
      if (typeof msg === "string") return msg;
    }
  }
  return `Request failed (${status})`;
}

export function DepartmentQuickForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/factory/departments", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kind: "create",
          payload: {
            code: (code.trim() || toUpperCode(name)).toUpperCase(),
            name: name.trim(),
          },
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(extractApiError(data, res.status));
      setMessage(`Department "${name}" created.`);
      setName("");
      setCode("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create department.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Add Department</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {message && <InlineAlert variant="success">{message}</InlineAlert>}
        {error && <InlineAlert variant="error">{error}</InlineAlert>}
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <FormField label="Department Name" required>
            {(props) => (
              <Input
                {...props}
                placeholder="e.g. Production"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setCode(toUpperCode(e.target.value));
                }}
                required
              />
            )}
          </FormField>
          <FormField label="Code" required>
            {(props) => (
              <Input
                {...props}
                placeholder="PRODUCTION"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                required
              />
            )}
          </FormField>
          <div className="flex items-end">
            <Button type="submit" loading={busy} leftIcon={<Plus className="h-4 w-4" />}>
              Add Department
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export function ProductCategoryQuickForm() {
  const router = useRouter();
  const [name, setName] = useState("");
  const [code, setCode] = useState("");
  const [isPublicEligible, setIsPublicEligible] = useState(true);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/factory/products/categories", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: (code.trim() || toUpperCode(name)).toUpperCase(),
          name: name.trim(),
          isPublicEligible,
          status: "active",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(extractApiError(data, res.status));
      setMessage(`Category "${name}" created.`);
      setName("");
      setCode("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create category.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle>Add Product Category</CardTitle>
      </CardHeader>
      <CardContent className="space-y-3">
        {message && <InlineAlert variant="success">{message}</InlineAlert>}
        {error && <InlineAlert variant="error">{error}</InlineAlert>}
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <FormField label="Category Name" required>
            {(props) => (
              <Input
                {...props}
                placeholder="e.g. Paper Plates"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setCode(toUpperCode(e.target.value));
                }}
                required
              />
            )}
          </FormField>
          <FormField label="Code" required>
            {(props) => (
              <Input
                {...props}
                placeholder="PAPER_PLATES"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                required
              />
            )}
          </FormField>
          <label className="flex items-end gap-2 pb-2.5 text-sm">
            <input
              type="checkbox"
              checked={isPublicEligible}
              onChange={(e) => setIsPublicEligible(e.target.checked)}
            />
            <span>Public Website Eligible</span>
          </label>
          <div className="flex items-end">
            <Button type="submit" loading={busy} leftIcon={<Plus className="h-4 w-4" />}>
              Add Category
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export function MeasurementUnitQuickForm() {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [dimension, setDimension] = useState<"count" | "weight" | "volume" | "length">("count");
  const [busy, setBusy] = useState(false);
  const [creatingDefaults, setCreatingDefaults] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/factory/products/units", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          name: name.trim(),
          dimension,
          conversionFactorToBase: "1",
          allowFractional: dimension === "weight" || dimension === "volume",
          decimalPlaces: dimension === "weight" || dimension === "volume" ? 3 : 0,
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(extractApiError(data, res.status));
      setMessage(`Unit "${code.toUpperCase()}" created.`);
      setCode("");
      setName("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create unit.");
    } finally {
      setBusy(false);
    }
  }

  async function handleDefaults() {
    setCreatingDefaults(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/factory/products", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kind: "ensure_units", payload: {} }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(extractApiError(data, res.status));
      setMessage("Default units (PCS, PACK, BOX, KG) ready.");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to create default units.");
    } finally {
      setCreatingDefaults(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle>Add Measurement Unit</CardTitle>
        <Button
          type="button"
          size="sm"
          variant="outline"
          loading={creatingDefaults}
          onClick={handleDefaults}
        >
          Create Default Units (PCS, PACK, BOX, KG)
        </Button>
      </CardHeader>
      <CardContent className="space-y-3">
        {message && <InlineAlert variant="success">{message}</InlineAlert>}
        {error && <InlineAlert variant="error">{error}</InlineAlert>}
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-4">
          <FormField label="Unit Code" required>
            {(props) => (
              <Input
                {...props}
                placeholder="e.g. DOZEN"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                required
              />
            )}
          </FormField>
          <FormField label="Unit Name" required>
            {(props) => (
              <Input
                {...props}
                placeholder="e.g. Dozen"
                value={name}
                onChange={(e) => setName(e.target.value)}
                required
              />
            )}
          </FormField>
          <FormField label="Dimension">
            {(props) => (
              <select
                {...props}
                value={dimension}
                onChange={(e) =>
                  setDimension(e.target.value as "count" | "weight" | "volume" | "length")
                }
                className="h-10 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 text-sm"
              >
                <option value="count">Count</option>
                <option value="weight">Weight</option>
                <option value="volume">Volume</option>
                <option value="length">Length</option>
              </select>
            )}
          </FormField>
          <div className="flex items-end">
            <Button type="submit" loading={busy} leftIcon={<Plus className="h-4 w-4" />}>
              Add Unit
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

export function TaxMasterQuickForm() {
  const router = useRouter();
  const [code, setCode] = useState("GST_18");
  const [name, setName] = useState("GST 18%");
  const [ratePercent, setRatePercent] = useState("18");
  const [hsnSacCode, setHsnSacCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setBusy(true);
    setError(null);
    setMessage(null);
    try {
      const res = await fetch("/api/factory/products/taxes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          code: code.trim().toUpperCase(),
          name: name.trim(),
          taxType: Number(ratePercent) === 0 ? "exempt" : "gst",
          ratePercent: ratePercent.trim(),
          hsnSacCode: hsnSacCode.trim() || "",
          status: "active",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(extractApiError(data, res.status));
      setMessage(`Tax slab "${name}" saved.`);
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to save tax slab.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <Card>
      <CardHeader className="flex flex-row flex-wrap items-center justify-between gap-2">
        <CardTitle>Add GST / Tax Rate</CardTitle>
        <div className="flex flex-wrap gap-1.5">
          {["0", "5", "12", "18", "28"].map((rate) => (
            <button
              key={rate}
              type="button"
              onClick={() => {
                setRatePercent(rate);
                setCode(`GST_${rate}`);
                setName(rate === "0" ? "GST Exempt (0%)" : `GST ${rate}%`);
              }}
              className="rounded-md border border-border px-2 py-1 text-xs font-medium hover:bg-muted-surface"
            >
              {rate}%
            </button>
          ))}
        </div>
      </CardHeader>
      <CardContent className="space-y-3">
        {message && <InlineAlert variant="success">{message}</InlineAlert>}
        {error && <InlineAlert variant="error">{error}</InlineAlert>}
        <form onSubmit={handleSubmit} className="grid grid-cols-1 gap-3 sm:grid-cols-5">
          <FormField label="Code" required>
            {(props) => (
              <Input
                {...props}
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                required
              />
            )}
          </FormField>
          <FormField label="Name" required>
            {(props) => (
              <Input {...props} value={name} onChange={(e) => setName(e.target.value)} required />
            )}
          </FormField>
          <FormField label="Rate %" required>
            {(props) => (
              <Input
                {...props}
                inputMode="decimal"
                value={ratePercent}
                onChange={(e) => setRatePercent(e.target.value)}
                required
              />
            )}
          </FormField>
          <FormField label="HSN / SAC">
            {(props) => (
              <Input
                {...props}
                placeholder="e.g. 4823"
                value={hsnSacCode}
                onChange={(e) => setHsnSacCode(e.target.value)}
              />
            )}
          </FormField>
          <div className="flex items-end">
            <Button type="submit" loading={busy} leftIcon={<Plus className="h-4 w-4" />}>
              Save Tax
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
