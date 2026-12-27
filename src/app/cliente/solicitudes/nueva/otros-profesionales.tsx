"use client";

import { clsx } from "clsx";
import { Cartel } from "@/components/feature/cartel/cartel";
import { RatingStars } from "@/components/ui/rating-stars";
import { MAX_PROS_PER_REQUEST } from "@/lib/job-request-group";
import type { AlternativeProDTO } from "@/types/dto";

const MAX_OTHERS = MAX_PROS_PER_REQUEST - 1;

/** Sumar otros profesionales del mismo oficio y ciudad, para comparar presupuestos. */
export function OtrosProfesionales({
  options,
  selected,
  onChange,
  error,
}: {
  options: AlternativeProDTO[];
  selected: string[];
  onChange: (slugs: string[]) => void;
  error?: string;
}) {
  const full = selected.length >= MAX_OTHERS;
  return (
    <fieldset data-testid="otros-profesionales">
      <legend className="font-semibold text-ink-900">¿Querés comparar? Pedile también a (opcional)</legend>
      <p className="mt-0.5 text-[15px] text-ink-600">
        Elegí hasta {MAX_OTHERS}. Escribís el pedido una sola vez y cada uno te pasa su precio.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-3">
        {options.map((p) => {
          const checked = selected.includes(p.slug);
          const disabled = full && !checked;
          return (
            <label
              key={p.slug}
              className={clsx(
                "flex flex-col rounded-lg border-2 border-ink-300 bg-white p-2.5",
                "has-checked:border-brand-600 has-checked:bg-brand-50",
                "has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-brand-600",
                disabled ? "opacity-50" : "cursor-pointer"
              )}
            >
              <Cartel pro={p.sign} className="block h-auto w-full" />
              <span className="mt-1 flex items-center justify-between gap-2">
                <RatingStars avg={p.ratingAvg} count={p.ratingCount} />
                <input
                  type="checkbox"
                  name="otherProSlugs"
                  value={p.slug}
                  checked={checked}
                  disabled={disabled}
                  onChange={() =>
                    onChange(checked ? selected.filter((s) => s !== p.slug) : [...selected, p.slug])
                  }
                  className="size-5 shrink-0 accent-brand-600"
                />
              </span>
            </label>
          );
        })}
      </div>
      {error && (
        <p className="mt-1.5 text-sm font-medium text-danger" role="alert" data-field-error tabIndex={-1}>
          {error}
        </p>
      )}
    </fieldset>
  );
}
