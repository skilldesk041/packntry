"use client";

import * as React from "react";

export interface MaterialOption {
  id: string;
  productCode: string;
  name: string;
  productType: string;
  baseUnitId: string;
  baseUnitCode: string;
  taxId: string | null;
  taxRatePercent: string | null;
}

interface MaterialSelectorProps {
  value: string;
  materials: MaterialOption[];
  onChange: (material: MaterialOption | null) => void;
  label?: string;
  required?: boolean;
}

export function MaterialSelector({
  value,
  materials,
  onChange,
  label = "Material / Product",
  required = false,
}: MaterialSelectorProps) {
  const [filterText, setFilterText] = React.useState("");
  const filtered = React.useMemo(() => {
    const q = filterText.trim().toLowerCase();
    if (!q) return materials;
    return materials.filter(
      (m) =>
        m.name.toLowerCase().includes(q) ||
        m.productCode.toLowerCase().includes(q) ||
        m.productType.toLowerCase().includes(q)
    );
  }, [filterText, materials]);

  return (
    <div className="space-y-1.5">
      <label className="block text-sm font-medium text-foreground">
        {label} {required ? <span className="text-danger">*</span> : null}
      </label>
      <input
        type="text"
        value={filterText}
        onChange={(e) => setFilterText(e.target.value)}
        placeholder="Filter purchasable items..."
        className="h-8 w-full rounded-md border border-border bg-surface px-2.5 text-xs text-foreground outline-none focus:border-primary"
      />
      <select
        value={value}
        required={required}
        onChange={(e) => {
          const found = materials.find((m) => m.id === e.target.value) ?? null;
          onChange(found);
        }}
        className="h-9 w-full rounded-md border border-border bg-surface px-3 text-sm text-foreground outline-none focus:border-primary"
      >
        <option value="">Select purchasable material</option>
        {filtered.map((m) => (
          <option key={m.id} value={m.id}>
            {m.productCode} — {m.name} ({m.baseUnitCode})
          </option>
        ))}
      </select>
    </div>
  );
}
