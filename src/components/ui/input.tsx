import { clsx } from "clsx";
import type { InputHTMLAttributes, TextareaHTMLAttributes } from "react";

interface FieldChromeProps {
  label: string;
  hint?: string;
  error?: string;
  id: string;
  children: React.ReactNode;
}

/** Label SIEMPRE visible + hint + error asociado por aria (BRAND.md §9). */
function FieldChrome({ label, hint, error, id, children }: FieldChromeProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-sm font-medium text-ink-800">
        {label}
      </label>
      {children}
      {hint && !error && (
        <p id={`${id}-hint`} className="text-xs text-ink-500">
          {hint}
        </p>
      )}
      {error && (
        <p id={`${id}-error`} className="text-xs font-medium text-danger" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}

export interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  hint?: string;
  error?: string;
  id: string;
}

export function Input({ label, hint, error, id, className, ...rest }: InputProps) {
  return (
    <FieldChrome label={label} hint={hint} error={error} id={id}>
      <input
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={clsx(
          "h-11 w-full rounded-lg border bg-white px-3 text-[15px] text-ink-800 placeholder:text-ink-400",
          error ? "border-danger" : "border-ink-300",
          className
        )}
        {...rest}
      />
    </FieldChrome>
  );
}

export interface TextareaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label: string;
  hint?: string;
  error?: string;
  id: string;
}

export function Textarea({ label, hint, error, id, className, ...rest }: TextareaProps) {
  return (
    <FieldChrome label={label} hint={hint} error={error} id={id}>
      <textarea
        id={id}
        aria-invalid={error ? true : undefined}
        aria-describedby={error ? `${id}-error` : hint ? `${id}-hint` : undefined}
        className={clsx(
          "min-h-24 w-full rounded-lg border bg-white px-3 py-2.5 text-[15px] text-ink-800 placeholder:text-ink-400",
          error ? "border-danger" : "border-ink-300",
          className
        )}
        {...rest}
      />
    </FieldChrome>
  );
}
