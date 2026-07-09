import { Search } from "lucide-react";
import { Select } from "@/components/ui/select";
import { buttonStyles } from "@/components/ui/button";
import type { CategoryRefDTO, CityRefDTO } from "@/types/dto";

export interface SearchBarProps {
  categories: CategoryRefDTO[];
  cities: CityRefDTO[];
  defaults?: { categoria?: string; ciudad?: string; urgencias?: boolean };
  compact?: boolean;
}

/**
 * Buscador principal: form GET nativo hacia /buscar (cero JS, URLs compartibles).
 * Se usa en el hero de la landing y, en versión compacta, arriba de los resultados.
 */
export function SearchBar({ categories, cities, defaults, compact }: SearchBarProps) {
  return (
    <form
      action="/buscar"
      method="get"
      className={
        compact
          ? "grid gap-3 sm:grid-cols-[1fr_1fr_auto]"
          : "grid gap-3 rounded-xl border border-ink-200 bg-white p-4 shadow-card sm:grid-cols-2"
      }
      role="search"
      aria-label="Buscar profesionales"
    >
      <Select label="¿Qué necesitás?" name="categoria" defaultValue={defaults?.categoria ?? ""} data-testid="search-categoria">
        <option value="">Todos los oficios</option>
        {categories.map((c) => (
          <option key={c.slug} value={c.slug}>
            {c.name}
          </option>
        ))}
      </Select>
      <Select label="¿Dónde?" name="ciudad" defaultValue={defaults?.ciudad ?? ""} data-testid="search-ciudad">
        <option value="">Todas las ciudades</option>
        {cities.map((c) => (
          <option key={c.slug} value={c.slug}>
            {c.name} ({c.province})
          </option>
        ))}
      </Select>
      {!compact && (
        <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-ink-800 sm:col-span-2">
          <input
            type="checkbox"
            name="urgencias"
            value="1"
            defaultChecked={defaults?.urgencias}
            className="size-5 rounded accent-brand-600"
          />
          Lo necesito hoy (urgencia 24 h)
        </label>
      )}
      <button
        type="submit"
        className={buttonStyles({
          variant: "primary",
          size: compact ? "md" : "lg",
          fullWidth: !compact,
          className: compact ? "self-end" : "sm:col-span-2",
        })}
        data-testid="search-submit"
      >
        <Search aria-hidden className="size-5" />
        Buscar profesionales
      </button>
    </form>
  );
}
