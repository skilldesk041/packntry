"use client";

import { forwardRef, type ChangeEvent, type InputHTMLAttributes } from "react";
import { cn } from "@/lib/utils";

export interface NumberInputProps extends Omit<
  InputHTMLAttributes<HTMLInputElement>,
  "type" | "value" | "onChange"
> {
  /** String representation so empty `""` is strictly distinguished from `"0"`. */
  value: string;
  onValueChange: (nextValue: string) => void;
  allowDecimal?: boolean;
  allowNegative?: boolean;
  maxDecimals?: number;
}

/**
 * Enterprise numeric input for quantities and financial amounts.
 * - Allows clearing to empty string `""` without forcing a leading zero.
 * - Preserves exact decimal strings without premature float rounding.
 */
export const NumberInput = forwardRef<HTMLInputElement, NumberInputProps>(
  (
    {
      className,
      value,
      onValueChange,
      allowDecimal = true,
      allowNegative = false,
      maxDecimals = 4,
      ...props
    },
    ref
  ) => {
    function handleChange(e: ChangeEvent<HTMLInputElement>) {
      const raw = e.target.value;
      if (raw === "") {
        onValueChange("");
        return;
      }

      const sign = allowNegative ? "-?" : "";
      const decimal = allowDecimal ? `(\\.\\d{0,${maxDecimals}})?` : "";
      const pattern = new RegExp(`^${sign}\\d*${decimal}$`);

      if (raw === "-" && allowNegative) {
        onValueChange(raw);
        return;
      }
      if (pattern.test(raw)) {
        onValueChange(raw);
      }
    }

    return (
      <input
        ref={ref}
        type="text"
        inputMode={allowDecimal ? "decimal" : "numeric"}
        value={value}
        onChange={handleChange}
        className={cn(
          "tabular-nums h-10 w-full rounded-[var(--radius-md)] border border-border bg-surface px-3 text-right text-sm text-foreground placeholder:text-muted-foreground disabled:cursor-not-allowed disabled:bg-muted-surface disabled:opacity-60",
          className
        )}
        {...props}
      />
    );
  }
);

NumberInput.displayName = "NumberInput";
