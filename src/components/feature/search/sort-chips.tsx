import Link from "next/link";
import { clsx } from "clsx";
import { SORT_OPTIONS } from "@/lib/constants";
import { buildSearchQuery, type SearchFilters } from "@/lib/search";

/** Orden como chips-link (preservan los filtros en la URL; cero JS). */
export function SortChips({ filters }: { filters: SearchFilters }) {
  return (
    <nav aria-label="Ordenar resultados" className="flex flex-wrap gap-1.5">
      {SORT_OPTIONS.map((opt) => {
        const active = filters.orden === opt.value;
        return (
          <Link
            key={opt.value}
            href={`/buscar${buildSearchQuery(filters, { orden: opt.value, pagina: 1 })}`}
            aria-current={active ? "true" : undefined}
            className={clsx(
              "rounded-full border px-3 py-1.5 text-sm font-medium transition-colors",
              active
                ? "border-brand-600 bg-brand-600 text-white"
                : "border-ink-300 bg-white text-ink-600 hover:border-brand-600 hover:text-brand-600"
            )}
          >
            {opt.label}
          </Link>
        );
      })}
    </nav>
  );
}
