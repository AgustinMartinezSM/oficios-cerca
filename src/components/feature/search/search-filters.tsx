import { ChevronDown } from "lucide-react";
import { Select } from "@/components/ui/select";
import { buttonStyles } from "@/components/ui/button";
import { SORT_OPTIONS } from "@/lib/constants";
import type { SearchFilters as Filters } from "@/lib/search";
import type { CategoryRefDTO, CityRefDTO } from "@/types/dto";

export interface SearchFiltersProps {
  categories: CategoryRefDTO[];
  cities: CityRefDTO[];
  filters: Filters;
}

const CHECK = "flex min-h-11 cursor-pointer items-center gap-2.5";

/** Filtros sobre el portón: un form GET (cero JS, la dirección se puede compartir). */
export function SearchFiltersPanel({ categories, cities, filters }: SearchFiltersProps) {
  const hasExtras = Boolean(filters.rating || filters.verificado || filters.urgencias);
  return (
    <form
      action="/buscar"
      method="get"
      role="search"
      aria-label="Filtrar resultados"
      className="campos-sobre-color grid grid-cols-2 items-end gap-3 lg:grid-cols-[1fr_1fr_1fr_auto]"
    >
      <Select label="Oficio" name="categoria" defaultValue={filters.categoria ?? ""} data-testid="search-categoria">
        <option value="">Todos los oficios</option>
        {categories.map((c) => (
          <option key={c.slug} value={c.slug}>
            {c.name}
          </option>
        ))}
      </Select>
      <Select label="Ciudad" name="ciudad" defaultValue={filters.ciudad ?? ""} data-testid="search-ciudad">
        <option value="">Todas las ciudades</option>
        {cities.map((c) => (
          <option key={c.slug} value={c.slug}>
            {c.name}
          </option>
        ))}
      </Select>
      <Select label="Ordenar por" name="orden" defaultValue={filters.orden}>
        {SORT_OPTIONS.map((o) => (
          <option key={o.value} value={o.value}>
            {o.label}
          </option>
        ))}
      </Select>
      <button type="submit" className={buttonStyles({ className: "lg:px-8" })} data-testid="search-submit">
        Buscar
      </button>
      <details open={hasExtras} className="group col-span-full">
        <summary className="inline-flex min-h-11 cursor-pointer list-none items-center gap-1.5 rounded font-semibold [&::-webkit-details-marker]:hidden">
          Más filtros
          <ChevronDown aria-hidden className="size-4 transition-transform group-open:rotate-180" />
        </summary>
        <div className="grid gap-x-8 gap-y-1 sm:flex sm:flex-wrap sm:items-end">
          <Select
            label="Puntuación mínima"
            name="rating"
            defaultValue={filters.rating ? String(filters.rating) : ""}
            className="mb-1 sm:mb-0 sm:w-56"
          >
            <option value="">Cualquiera</option>
            <option value="3">3 estrellas o más</option>
            <option value="4">4 estrellas o más</option>
            <option value="4.5">4,5 estrellas o más</option>
          </Select>
          <label className={CHECK}>
            <input
              type="checkbox"
              name="verificado"
              value="1"
              defaultChecked={filters.verificado}
              className="size-5 accent-brand-600"
            />
            Solo verificados
          </label>
          <label className={CHECK}>
            <input
              type="checkbox"
              name="urgencias"
              value="1"
              defaultChecked={filters.urgencias}
              className="size-5 accent-brand-600"
            />
            Atiende urgencias 24 h
          </label>
        </div>
      </details>
    </form>
  );
}
