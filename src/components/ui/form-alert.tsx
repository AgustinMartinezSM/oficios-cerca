import { AlertCircle, CheckCircle2 } from "lucide-react";

/** Bloque de error/éxito de formulario (BRAND.md §9): qué pasó + qué hacer. */
export function FormAlert({ kind = "error", children }: { kind?: "error" | "success"; children: React.ReactNode }) {
  if (kind === "success") {
    return (
      <p
        role="status"
        className="flex items-start gap-2 rounded-lg border border-trust-100 bg-trust-50 p-3 text-sm text-ink-800"
      >
        <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-trust-600" />
        <span>{children}</span>
      </p>
    );
  }
  return (
    <p
      role="alert"
      className="flex items-start gap-2 rounded-lg border border-danger-border bg-danger-soft p-3 text-sm text-ink-800"
    >
      <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-danger" />
      <span>{children}</span>
    </p>
  );
}
