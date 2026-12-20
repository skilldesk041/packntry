"use client";

import * as React from "react";
import { Search } from "lucide-react";

export interface SupplierOption {
  id: string;
  supplierCode: string;
  legalName: string;
  supplierCategory: string;
  status: string;
  paymentTerm: string;
  gstin: string | null;
}

interface SupplierSelectorProps {
  value: string;
  onChange: (supplier: SupplierOption | null) => void;
  initialSuppliers?: SupplierOption[];
  label?: string;
  required?: boolean;
}

export function SupplierSelector({
  value,
  onChange,
  initialSuppliers = [],
  label = "Supplier",
  required = false,
}: SupplierSelectorProps) {
  const [query, setQuery] = React.useState("");
  const [options, setOptions] = React.useState<SupplierOption[]>(initialSuppliers);
  const [loading, setLoading] = React.useState(false);

  const handleSearch = async (searchText: string) => {
    setQuery(searchText);
    setLoading(true);
    try {
      const res = await fetch(
        `/api/factory/purchase/suppliers?q=${encodeURIComponent(searchText)}`
      );
      if (res.ok) {
        const data = (await res.json()) as { items: SupplierOption[] };
        setOptions(data.items);
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-foreground">
        {label} {required ? <span className="text-danger">*</span> : null}
      </label>
      <div className="relative">
        <Search className="pointer-events-none absolute left-3 top-2.5 h-4 w-4 text-muted-foreground" />
        <input
          type="text"
          value={query}
          onChange={(e) => void handleSearch(e.target.value)}
          placeholder="Search supplier by name, code, or GSTIN..."
          className="h-9 w-full rounded-md border border-border bg-surface pl-9 pr-3 text-sm text-foreground outline-none focus:border-primary"
        />
      </div>
      <select
        value={value}
        required={required}
        onChange={(e) => {
          const found = options.find((o) => o.id === e.target.value) ?? null;
          onChange(found);
        }}
        className="h-9 w-full rounded-md border border-border bg-surface px-3 text-sm text-foreground outline-none focus:border-primary"
      >
        <option value="">{loading ? "Loading suppliers..." : "Select a supplier"}</option>
        {options.map((sup) => (
          <option key={sup.id} value={sup.id}>
            {sup.supplierCode} — {sup.legalName} ({sup.status.replace(/_/g, " ")})
          </option>
        ))}
      </select>
    </div>
  );
}
