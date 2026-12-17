"use client";

import { useEffect, useState } from "react";
import { SearchInput } from "@/components/forms/Input";

export interface SelectableProductItem {
  productId: string;
  variantId: string;
  name: string;
  sku: string;
  barcode: string | null;
  productType: string;
  baseUnitCode: string;
}

export interface ProductSelectorProps {
  capability?: "purchasable" | "sellable" | "manufacturable";
  onSelect: (item: SelectableProductItem) => void;
  placeholder?: string;
}

/**
 * Reusable debounced remote-search product selector for future Purchase, Manufacturing, and Sales modules.
 * Never loads the full product catalogue on mount.
 */
export function ProductSelector({
  capability,
  onSelect,
  placeholder = "Search product by name, SKU, or barcode...",
}: ProductSelectorProps) {
  const [query, setQuery] = useState("");
  const [items, setItems] = useState<SelectableProductItem[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    const trimmed = query.trim();
    if (trimmed.length < 2) {
      return;
    }

    const controller = new AbortController();
    const timer = setTimeout(async () => {
      setLoading(true);
      try {
        const params = new URLSearchParams({ q: trimmed });
        if (capability) params.set("capability", capability);
        const res = await fetch(`/api/factory/products?${params.toString()}`, {
          signal: controller.signal,
        });
        if (res.ok) {
          const data = (await res.json()) as { items?: SelectableProductItem[] };
          setItems(data.items ?? []);
        }
      } catch {
        // Aborted or network error
      } finally {
        setLoading(false);
      }
    }, 250);

    return () => {
      clearTimeout(timer);
      controller.abort();
    };
  }, [query, capability]);

  return (
    <div className="relative">
      <SearchInput
        value={query}
        onChange={(e) => {
          const next = e.target.value;
          setQuery(next);
          if (next.trim().length < 2) {
            setItems([]);
          }
        }}
        onClear={() => {
          setQuery("");
          setItems([]);
        }}
        placeholder={placeholder}
      />
      {loading && <p className="mt-1 text-xs text-muted-foreground">Searching...</p>}
      {items.length > 0 && (
        <ul
          role="listbox"
          className="mt-1 max-h-60 overflow-y-auto rounded-[var(--radius-md)] border border-border bg-surface shadow-md divide-y divide-border"
        >
          {items.map((item) => (
            <li key={item.variantId}>
              <button
                type="button"
                onClick={() => {
                  onSelect(item);
                  setItems([]);
                  setQuery("");
                }}
                className="flex w-full items-center justify-between px-3 py-2 text-left text-sm hover:bg-muted-surface"
              >
                <span className="font-medium text-foreground">{item.name}</span>
                <span className="font-mono text-xs text-muted-foreground">
                  {item.sku} • {item.baseUnitCode}
                </span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
