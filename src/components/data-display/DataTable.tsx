"use client";

import { ArrowUpDown, ChevronDown, ChevronRight } from "lucide-react";
import { Fragment, useState, type ReactNode } from "react";
import { EmptyState, ErrorState, Skeleton } from "@/components/feedback/Feedback";
import { cn } from "@/lib/utils";

export interface DataTableColumn<T> {
  id: string;
  header: string;
  align?: "left" | "right" | "center";
  sortable?: boolean;
  cell: (row: T) => ReactNode;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  data: T[];
  getRowId: (row: T) => string;
  loading?: boolean;
  error?: string | null;
  emptyTitle?: string;
  emptyDescription?: string;
  sortBy?: string;
  sortDirection?: "asc" | "desc";
  onSortChange?: (columnId: string) => void;
  selectedIds?: Set<string>;
  onToggleRow?: (rowId: string) => void;
  renderExpandedRow?: (row: T) => ReactNode;
  footer?: ReactNode;
}

export function DataTable<T>({
  columns,
  data,
  getRowId,
  loading = false,
  error = null,
  emptyTitle = "No records found",
  emptyDescription = "There are no matching records to display.",
  onSortChange,
  selectedIds,
  onToggleRow,
  renderExpandedRow,
  footer,
}: DataTableProps<T>) {
  const [expandedIds, setExpandedIds] = useState<Set<string>>(new Set());

  function toggleExpand(id: string) {
    setExpandedIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  if (loading) {
    return (
      <div className="space-y-2 rounded-[var(--radius-lg)] border border-border bg-surface p-4">
        <Skeleton className="h-9 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
        <Skeleton className="h-10 w-full" />
      </div>
    );
  }

  if (error) {
    return <ErrorState description={error} />;
  }

  if (data.length === 0) {
    return <EmptyState title={emptyTitle} description={emptyDescription} />;
  }

  const colSpan = columns.length + (onToggleRow ? 1 : 0) + (renderExpandedRow ? 1 : 0);

  return (
    <div className="overflow-hidden rounded-[var(--radius-lg)] border border-border bg-surface shadow-sm">
      <div className="overflow-x-auto">
        <table className="w-full border-collapse text-left text-sm">
          <thead className="border-b border-border bg-muted-surface text-xs font-semibold uppercase tracking-wide text-muted-foreground">
            <tr>
              {renderExpandedRow && <th className="w-10 px-3 py-3" aria-label="Expand" />}
              {onToggleRow && <th className="w-10 px-3 py-3" aria-label="Select" />}
              {columns.map((col) => (
                <th
                  key={col.id}
                  className={cn(
                    "px-4 py-3 whitespace-nowrap",
                    col.align === "right" && "text-right",
                    col.align === "center" && "text-center"
                  )}
                >
                  {col.sortable && onSortChange ? (
                    <button
                      type="button"
                      onClick={() => onSortChange(col.id)}
                      className="inline-flex items-center gap-1 hover:text-foreground"
                    >
                      <span>{col.header}</span>
                      <ArrowUpDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : (
                    col.header
                  )}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.map((row) => {
              const id = getRowId(row);
              const isSelected = selectedIds?.has(id) ?? false;
              const isExpanded = expandedIds.has(id);

              return (
                <Fragment key={id}>
                  <tr
                    className={cn(
                      "transition-colors hover:bg-muted-surface/60",
                      isSelected && "bg-[var(--selected-row)]"
                    )}
                  >
                    {renderExpandedRow && (
                      <td className="px-3 py-3">
                        <button
                          type="button"
                          onClick={() => toggleExpand(id)}
                          aria-expanded={isExpanded}
                          aria-label={isExpanded ? "Collapse row" : "Expand row"}
                          className="rounded p-1 text-muted-foreground hover:text-foreground"
                        >
                          {isExpanded ? (
                            <ChevronDown className="h-4 w-4" aria-hidden="true" />
                          ) : (
                            <ChevronRight className="h-4 w-4" aria-hidden="true" />
                          )}
                        </button>
                      </td>
                    )}
                    {onToggleRow && (
                      <td className="px-3 py-3">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => onToggleRow(id)}
                          aria-label={`Select row ${id}`}
                          className="h-4 w-4 rounded border-border accent-brand-primary"
                        />
                      </td>
                    )}
                    {columns.map((col) => (
                      <td
                        key={col.id}
                        className={cn(
                          "px-4 py-3 text-foreground",
                          col.align === "right" && "tabular-nums text-right",
                          col.align === "center" && "text-center"
                        )}
                      >
                        {col.cell(row)}
                      </td>
                    ))}
                  </tr>
                  {renderExpandedRow && isExpanded && (
                    <tr className="bg-background">
                      <td colSpan={colSpan} className="px-4 py-3 text-sm text-muted-foreground">
                        {renderExpandedRow(row)}
                      </td>
                    </tr>
                  )}
                </Fragment>
              );
            })}
          </tbody>
        </table>
      </div>
      {footer}
    </div>
  );
}
