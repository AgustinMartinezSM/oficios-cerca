import { clsx } from "clsx";
import type { ButtonHTMLAttributes } from "react";
import { LoaderCircle } from "lucide-react";

export type ButtonVariant = "primary" | "secondary" | "light" | "ghost" | "danger" | "danger-ghost";
export type ButtonSize = "sm" | "md" | "lg";

/** Clases compartidas para <Button> y para <Link> con apariencia de botón. */
export function buttonStyles(
  opts: {
    variant?: ButtonVariant;
    size?: ButtonSize;
    fullWidth?: boolean;
    className?: string;
  } = {}
): string {
  const { variant = "primary", size = "md", fullWidth, className } = opts;
  return clsx(
    "inline-flex items-center justify-center gap-2 rounded-lg font-semibold transition-colors",
    "disabled:pointer-events-none disabled:opacity-60",
    {
      primary: "bg-brand-600 text-white hover:bg-brand-700 active:bg-brand-800",
      secondary: "border border-ink-300 bg-white text-ink-800 hover:bg-ink-100",
      light: "bg-cal text-ink-900 hover:bg-white",
      ghost: "text-ink-600 hover:bg-ink-100 hover:text-ink-800",
      danger: "bg-danger text-white hover:opacity-90",
      "danger-ghost": "text-danger hover:bg-danger-soft",
    }[variant],
    {
      sm: "h-9 px-3 text-sm",
      md: "h-11 px-4 text-[15px]",
      lg: "h-12 px-6 text-base",
    }[size],
    fullWidth && "w-full",
    className
  );
}

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  size?: ButtonSize;
  fullWidth?: boolean;
  loading?: boolean;
  /** Texto mientras carga, ej. "Enviando…" (BRAND.md §7) */
  loadingText?: string;
}

export function Button({
  variant,
  size,
  fullWidth,
  loading,
  loadingText,
  className,
  children,
  disabled,
  type = "button",
  ...rest
}: ButtonProps) {
  return (
    <button
      type={type}
      className={buttonStyles({ variant, size, fullWidth, className })}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading && <LoaderCircle aria-hidden className="size-4 animate-spin" />}
      {loading && loadingText ? loadingText : children}
    </button>
  );
}
