import { clsx } from "clsx";
import { ChevronDown } from "lucide-react";
import type { Ref, SelectHTMLAttributes } from "react";

export interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  /** Label SIEMPRE visible (nunca placeholder-como-label, BRAND.md §11). */
  label: string;
  hideLabel?: boolean;
  error?: string;
  ref?: Ref<HTMLSelectElement>;
}

/**
 * <select> nativo estilizado: en mobile abre el picker del sistema (mejor UX táctil),
 * cero JS y accesible de fábrica. Decisión BRAND/PLAN: sin dropdowns custom en el MVP.
 */
export function Select({ label, hideLabel, error, id, className, children, ...rest }: SelectProps) {
  const selectId = id ?? `select-${label.toLowerCase().replace(/\s+/g, "-")}`;
  return (
    <div className={clsx("flex flex-col gap-1.5", className)}>
      <label htmlFor={selectId} className={clsx("text-sm font-medium text-ink-800", hideLabel && "sr-only")}>
        {label}
      </label>
      <div className="relative">
        <select
          id={selectId}
          aria-invalid={error ? true : undefined}
          aria-describedby={error ? `${selectId}-error` : undefined}
          className={clsx(
            "h-11 w-full appearance-none rounded-lg border bg-white pl-3 pr-9 text-[15px] text-ink-800",
            error ? "border-danger" : "border-ink-300"
          )}
          {...rest}
        >
          {children}
        </select>
        <ChevronDown
          aria-hidden
          className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-ink-500"
        />
      </div>
      {error && (
        <p id={`${selectId}-error`} className="text-xs font-medium text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
