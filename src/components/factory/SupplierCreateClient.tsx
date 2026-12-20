"use client";

import * as React from "react";
import { useRouter } from "next/navigation";
import {
  SUPPLIER_CATEGORIES,
  SUPPLIER_GST_TYPES,
  SUPPLIER_PAYMENT_TERMS,
} from "@/server/db/schema";

export function SupplierCreateClient() {
  const router = useRouter();
  const [submitting, setSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const [legalName, setLegalName] = React.useState("");
  const [tradeName, setTradeName] = React.useState("");
  const [supplierCategory, setSupplierCategory] = React.useState<string>("raw_material");
  const [gstType, setGstType] = React.useState<string>("registered_regular");
  const [gstin, setGstin] = React.useState("");
  const [pan, setPan] = React.useState("");
  const [msmeNumber, setMsmeNumber] = React.useState("");
  const [paymentTerm, setPaymentTerm] = React.useState<string>("net_30");
  const [defaultLeadTimeDays, setDefaultLeadTimeDays] = React.useState("7");
  const [primaryEmail, setPrimaryEmail] = React.useState("");
  const [primaryPhone, setPrimaryPhone] = React.useState("");
  const [contactName, setContactName] = React.useState("");
  const [contactPhone, setContactPhone] = React.useState("");
  const [line1, setLine1] = React.useState("");
  const [city, setCity] = React.useState("");
  const [state, setState] = React.useState("");
  const [postalCode, setPostalCode] = React.useState("");
  const [bankName, setBankName] = React.useState("");
  const [bankIfsc, setBankIfsc] = React.useState("");
  const [bankAccountLast4, setBankAccountLast4] = React.useState("");
  const [notes, setNotes] = React.useState("");

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitting(true);
    setError(null);
    try {
      const payload = {
        legalName,
        tradeName: tradeName || null,
        supplierCategory,
        gstType,
        gstin: gstin || null,
        pan: pan || null,
        msmeNumber: msmeNumber || null,
        paymentTerm,
        defaultLeadTimeDays: Number(defaultLeadTimeDays) || 7,
        primaryEmail: primaryEmail || null,
        primaryPhone: primaryPhone || null,
        bankName: bankName || null,
        bankIfsc: bankIfsc || null,
        bankAccountLast4: bankAccountLast4 || null,
        notes: notes || null,
        ...(contactName.trim()
          ? {
              primaryContact: {
                fullName: contactName.trim(),
                phone: contactPhone || primaryPhone || null,
                email: primaryEmail || null,
              },
            }
          : {}),
        ...(line1.trim() && city.trim() && state.trim() && postalCode.trim()
          ? {
              registeredAddress: {
                addressType: "registered",
                line1: line1.trim(),
                city: city.trim(),
                state: state.trim(),
                postalCode: postalCode.trim(),
              },
            }
          : {}),
      };

      const res = await fetch("/api/factory/purchase/suppliers", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = (await res.json()) as { supplier?: { id: string }; error?: string };
      if (!res.ok || !data.supplier) {
        setError(data.error || "Failed to create supplier.");
        return;
      }
      router.push(`/factory/purchase/suppliers/${data.supplier.id}`);
      router.refresh();
    } catch {
      setError("Network error while creating supplier.");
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

      <div className="grid gap-4 rounded-xl border border-border bg-surface p-5 md:grid-cols-2">
        <div className="md:col-span-2">
          <h2 className="text-base font-semibold text-foreground">Vendor Identity & Compliance</h2>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-foreground">
            Legal Name <span className="text-danger">*</span>
          </label>
          <input
            required
            value={legalName}
            onChange={(e) => setLegalName(e.target.value)}
            placeholder="e.g. Shree Kraft Paper Mills Pvt. Ltd."
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-foreground">Trade Name</label>
          <input
            value={tradeName}
            onChange={(e) => setTradeName(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-foreground">Category</label>
          <select
            value={supplierCategory}
            onChange={(e) => setSupplierCategory(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
          >
            {SUPPLIER_CATEGORIES.map((cat) => (
              <option key={cat} value={cat}>
                {cat.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-foreground">GST Registration</label>
          <select
            value={gstType}
            onChange={(e) => setGstType(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
          >
            {SUPPLIER_GST_TYPES.map((g) => (
              <option key={g} value={g}>
                {g.replace(/_/g, " ")}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-foreground">GSTIN (15-char)</label>
          <input
            value={gstin}
            onChange={(e) => setGstin(e.target.value.toUpperCase())}
            maxLength={15}
            placeholder="27AAACS1234F1Z5"
            className="h-9 w-full rounded-md border border-border bg-background px-3 font-mono text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-foreground">PAN</label>
          <input
            value={pan}
            onChange={(e) => setPan(e.target.value.toUpperCase())}
            maxLength={10}
            className="h-9 w-full rounded-md border border-border bg-background px-3 font-mono text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-foreground">MSME / Udyam No.</label>
          <input
            value={msmeNumber}
            onChange={(e) => setMsmeNumber(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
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
          <label className="mb-1 block text-sm font-medium text-foreground">
            Default Lead Time (Days)
          </label>
          <input
            type="number"
            min={0}
            value={defaultLeadTimeDays}
            onChange={(e) => setDefaultLeadTimeDays(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-foreground">Primary Email</label>
          <input
            type="email"
            value={primaryEmail}
            onChange={(e) => setPrimaryEmail(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-foreground">Primary Phone</label>
          <input
            value={primaryPhone}
            onChange={(e) => setPrimaryPhone(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
          />
        </div>
      </div>

      <div className="grid gap-4 rounded-xl border border-border bg-surface p-5 md:grid-cols-2">
        <div className="md:col-span-2">
          <h2 className="text-base font-semibold text-foreground">
            Primary Contact, Address & Bank Summary
          </h2>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-foreground">Contact Person</label>
          <input
            value={contactName}
            onChange={(e) => setContactName(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-foreground">Contact Phone</label>
          <input
            value={contactPhone}
            onChange={(e) => setContactPhone(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
          />
        </div>

        <div className="md:col-span-2">
          <label className="mb-1 block text-sm font-medium text-foreground">Address Line 1</label>
          <input
            value={line1}
            onChange={(e) => setLine1(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
          />
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-foreground">City</label>
          <input
            value={city}
            onChange={(e) => setCity(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-foreground">State</label>
            <input
              value={state}
              onChange={(e) => setState(e.target.value)}
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-foreground">PIN Code</label>
            <input
              value={postalCode}
              onChange={(e) => setPostalCode(e.target.value)}
              className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
            />
          </div>
        </div>

        <div>
          <label className="mb-1 block text-sm font-medium text-foreground">Bank Name</label>
          <input
            value={bankName}
            onChange={(e) => setBankName(e.target.value)}
            className="h-9 w-full rounded-md border border-border bg-background px-3 text-sm"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="mb-1 block text-sm font-medium text-foreground">IFSC</label>
            <input
              value={bankIfsc}
              onChange={(e) => setBankIfsc(e.target.value.toUpperCase())}
              maxLength={11}
              className="h-9 w-full rounded-md border border-border bg-background px-3 font-mono text-sm"
            />
          </div>
          <div>
            <label className="mb-1 block text-sm font-medium text-foreground">Account Last 4</label>
            <input
              value={bankAccountLast4}
              onChange={(e) => setBankAccountLast4(e.target.value)}
              maxLength={4}
              className="h-9 w-full rounded-md border border-border bg-background px-3 font-mono text-sm"
            />
          </div>
        </div>

        <div className="md:col-span-2">
          <label className="mb-1 block text-sm font-medium text-foreground">Notes</label>
          <textarea
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            rows={2}
            className="w-full rounded-md border border-border bg-background px-3 py-2 text-sm"
          />
        </div>
      </div>

      <div className="flex items-center justify-end gap-3">
        <button
          type="button"
          onClick={() => router.back()}
          className="h-9 rounded-md border border-border px-4 text-sm font-medium text-foreground hover:bg-muted"
        >
          Cancel
        </button>
        <button
          type="submit"
          disabled={submitting}
          className="h-9 rounded-md bg-primary px-5 text-sm font-medium text-white hover:bg-primary/90 disabled:opacity-60"
        >
          {submitting ? "Saving..." : "Create Supplier"}
        </button>
      </div>
    </form>
  );
}
