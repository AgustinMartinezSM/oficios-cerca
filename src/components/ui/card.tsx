import { clsx } from "clsx";
import type { HTMLAttributes } from "react";

/** Card base: borde para jerarquía + sombra mínima (BRAND.md §4). */
export function Card({ className, ...rest }: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={clsx("rounded-xl border border-ink-200 bg-white shadow-card", className)}
      {...rest}
    />
  );
}
