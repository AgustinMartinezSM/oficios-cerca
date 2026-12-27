"use client";

import { BadgeCheck } from "lucide-react";
import { clsx } from "clsx";
import { Avatar } from "@/components/ui/avatar";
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
      <legend className="text-sm font-medium text-ink-800">¿Querés comparar? Pedile también a (opcional)</legend>
      <p className="mt-0.5 text-xs text-ink-600">
        Elegí hasta {MAX_OTHERS}. Escribís el pedido una sola vez y cada uno te pasa su precio.
      </p>
      <div className="mt-2 grid gap-2">
        {options.map((p) => {
          const checked = selected.includes(p.slug);
          const disabled = full && !checked;
          return (
            <label
              key={p.slug}
              className={clsx(
                "flex items-center gap-3 rounded-xl border border-ink-300 bg-white p-3",
                "has-checked:border-brand-600 has-checked:bg-brand-50",
                disabled ? "opacity-60" : "cursor-pointer"
              )}
            >
              <input
                type="checkbox"
                name="otherProSlugs"
                value={p.slug}
                checked={checked}
                disabled={disabled}
                onChange={() =>
                  onChange(checked ? selected.filter((s) => s !== p.slug) : [...selected, p.slug])
                }
                className="size-4 shrink-0 accent-brand-600"
              />
              <Avatar name={p.businessName} imageUrl={p.avatarUrl} size="sm" />
              <span className="min-w-0 flex-1">
                <span className="flex items-center gap-1 text-sm font-semibold text-ink-900">
                  <span className="truncate">{p.businessName}</span>
                  {p.verified && (
                    <BadgeCheck role="img" aria-label="Verificado" className="size-4 shrink-0 text-trust-600" />
                  )}
                </span>
                <RatingStars avg={p.ratingAvg} count={p.ratingCount} />
              </span>
            </label>
          );
        })}
      </div>
      {error && (
        <p className="mt-1.5 text-xs font-medium text-danger" role="alert" data-field-error tabIndex={-1}>
          {error}
        </p>
      )}
    </fieldset>
  );
}
