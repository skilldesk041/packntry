"use client";

import { useEffect, useState } from "react";
import { Input } from "@/components/forms/Input";

export interface SelectedCustomerOption {
  id: string;
  customerCode: string;
  name: string;
  businessName: string | null;
  customerType: string;
  pricingCategory: string;
  paymentTerms: string;
}

export function CustomerSelector({
  value,
  onSelect,
  placeholder = "Search customer by name, business, code, or mobile...",
}: {
  value?: string;
  onSelect: (customer: SelectedCustomerOption) => void;
  placeholder?: string;
}) {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<SelectedCustomerOption[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) return;

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const res = await fetch(
          `/api/factory/customers?mode=selector&q=${encodeURIComponent(trimmed)}`,
          { signal: controller.signal }
        );
        if (res.ok) {
          const data = (await res.json()) as { items?: SelectedCustomerOption[] };
          setItems(data.items ?? []);
        }
      } catch {
        // ignore abort
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query]);

  return (
    <div className="space-y-2">
      <Input
        type="search"
        value={query}
        onChange={(e) => {
          const next = e.target.value;
          setQuery(next);
          if (next.trim().length < 2) setItems([]);
        }}
        placeholder={placeholder}
        aria-label="Search customers"
      />
      {loading && <p className="text-xs text-muted-foreground">Searching customers...</p>}
      {items.length > 0 && (
        <ul className="max-h-56 divide-y divide-border overflow-y-auto rounded-[var(--radius-md)] border border-border bg-surface">
          {items.map((item) => (
            <li key={item.id}>
              <button
                type="button"
                onClick={() => {
                  onSelect(item);
                  setQuery(`${item.customerCode} — ${item.businessName || item.name}`);
                  setItems([]);
                }}
                className="flex w-full items-center justify-between px-3 py-2 text-left text-xs hover:bg-muted-surface"
              >
                <span>
                  <span className="font-mono font-semibold text-foreground">
                    {item.customerCode}
                  </span>
                  {" — "}
                  <span className="text-foreground">{item.businessName || item.name}</span>
                </span>
                <span className="text-muted-foreground">
                  {value === item.id ? "Selected" : item.customerType}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
