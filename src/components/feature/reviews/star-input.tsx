"use client";

// Elegir estrellas: cinco radios nativos (flechas del teclado y lector de pantalla gratis).
import { useState } from "react";
import { Star } from "lucide-react";
import { clsx } from "clsx";
import { RATING_LABELS } from "@/lib/constants";

export function StarInput({ name, legend, error }: { name: string; legend: string; error?: string }) {
  const [value, setValue] = useState(0);
  const errorId = `${name}-error`;
  const showError = error && value === 0;

  return (
    <fieldset aria-describedby={showError ? errorId : undefined}>
      <legend className="text-sm font-medium text-ink-800">{legend}</legend>
      <div className="mt-1 flex flex-wrap items-center gap-x-3">
        <div className="-ml-1.5 flex">
          {[1, 2, 3, 4, 5].map((i) => (
            <label key={i} className="cursor-pointer rounded-lg p-1.5 has-focus-visible:outline-2 has-focus-visible:outline-brand-600">
              <input
                type="radio"
                name={name}
                value={i}
                checked={value === i}
                onChange={() => setValue(i)}
                className="sr-only"
                data-testid={`estrella-${i}`}
              />
              <span className="sr-only">
                {i} {i === 1 ? "estrella" : "estrellas"}: {RATING_LABELS[i]}
              </span>
              <Star
                aria-hidden
                className={clsx(
                  "size-8 transition-colors",
                  i <= value ? "fill-warning text-warning" : "text-ink-400"
                )}
              />
            </label>
          ))}
        </div>
        <span aria-hidden className="text-sm font-semibold text-ink-800">
          {RATING_LABELS[value] ?? ""}
        </span>
      </div>
      {showError && (
        <p id={errorId} className="mt-1 text-xs font-medium text-danger" role="alert" data-field-error tabIndex={-1}>
          {error}
        </p>
      )}
    </fieldset>
  );
}
