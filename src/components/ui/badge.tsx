import { clsx } from "clsx";
import type { ReactNode } from "react";

export interface BadgeProps {
  children: ReactNode;
  /** Clases de color (texto + fondo), típicamente desde lib/constants (mapa de estados). */
  colorClasses?: string;
  className?: string;
}

/** Pill de estado/etiqueta. El estado nunca depende solo del color: siempre lleva texto. */
export function Badge({ children, colorClasses = "bg-ink-100 text-ink-600", className }: BadgeProps) {
  return (
    <span
      className={clsx(
        "inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-medium",
        colorClasses,
        className
      )}
    >
      {children}
    </span>
  );
}
