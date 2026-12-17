"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { Button } from "@/components/ui/Button";

export const DEFAULT_PAGE_SIZES = [10, 25, 50, 100] as const;

export interface PaginationProps {
  page: number;
  pageSize: number;
  hasNextPage: boolean;
  totalItems?: number;
  onPageChange: (nextPage: number) => void;
  onPageSizeChange?: (nextPageSize: number) => void;
}

export function Pagination({
  page,
  pageSize,
  hasNextPage,
  totalItems,
  onPageChange,
  onPageSizeChange,
}: PaginationProps) {
  const start = totalItems === 0 ? 0 : (page - 1) * pageSize + 1;
  const end = totalItems !== undefined ? Math.min(page * pageSize, totalItems) : page * pageSize;

  return (
    <div className="flex flex-wrap items-center justify-between gap-4 border-t border-border bg-surface px-4 py-3 text-xs text-muted-foreground">
      <div className="flex items-center gap-3">
        {onPageSizeChange && (
          <label className="flex items-center gap-2">
            <span>Rows</span>
            <select
              aria-label="Rows per page"
              value={pageSize}
              onChange={(e) => onPageSizeChange(Number(e.target.value))}
              className="h-8 rounded-[var(--radius-md)] border border-border bg-surface px-2 text-xs text-foreground"
            >
              {DEFAULT_PAGE_SIZES.map((size) => (
                <option key={size} value={size}>
                  {size}
                </option>
              ))}
            </select>
          </label>
        )}
        <span className="tabular-nums">
          {totalItems !== undefined ? `Showing ${start}–${end} of ${totalItems}` : `Page ${page}`}
        </span>
      </div>

      <div className="flex items-center gap-2">
        <Button
          variant="outline"
          size="sm"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          leftIcon={<ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Previous
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={!hasNextPage}
          onClick={() => onPageChange(page + 1)}
          rightIcon={<ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
