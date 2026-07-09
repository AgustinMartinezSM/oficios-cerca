import { SlidersHorizontal } from "lucide-react";
import Link from "next/link";
import { Select } from "@/components/ui/select";
import { buttonStyles } from "@/components/ui/button";
import type { SearchFilters as Filters } from "@/lib/search";
import type { CategoryRefDTO, CityRefDTO } from "@/types/dto";

export interface SearchFiltersProps {
  categories: CategoryRefDTO[];
  cities: CityRefDTO[];
  filters: Filters;
}

/**
 * Panel de filtros: form GET (cero JS). En mobile vive dentro de un <details>
 * colapsable accesible; en desktop se muestra siempre como sidebar.
 */
function FiltersForm({ categories, cities, filters }: SearchFiltersProps) {
  return (
    <form action="/buscar" method="get" className="space-y-4" aria-label="Filtrar resultados">
      <Select label="Oficio" name="categoria" defaultValue={filters.categoria ?? ""}>
        <option value="">Todos los oficios</option>
        {categories.map((c) => (
          <option key={c.slug} value={c.slug}>
            {c.name}
          </option>
        ))}
      </Select>
      <Select label="Ciudad" name="ciudad" defaultValue={filters.ciudad ?? ""}>
        <option value="">Todas las ciudades</option>
        {cities.map((c) => (
          <option key={c.slug} value={c.slug}>
            {c.name}
          </option>
        ))}
      </Select>
      <Select label="Puntuación mínima" name="rating" defaultValue={filters.rating ? String(filters.rating) : ""}>
        <option value="">Cualquiera</option>
        <option value="3">3 estrellas o más</option>
        <option value="4">4 estrellas o más</option>
        <option value="4.5">4.5 estrellas o más</option>
      </Select>
      <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-ink-800">
        <input
          type="checkbox"
          name="verificado"
          value="1"
          defaultChecked={filters.verificado}
          className="size-5 rounded accent-brand-600"
        />
        Solo verificados
      </label>
      <label className="flex min-h-11 cursor-pointer items-center gap-2 text-sm text-ink-800">
        <input
          type="checkbox"
          name="urgencias"
          value="1"
          defaultChecked={filters.urgencias}
          className="size-5 rounded accent-brand-600"
        />
        Atiende urgencias 24 h
      </label>
      {/* preservar orden elegido al re-filtrar */}
      {filters.orden !== "relevancia" && <input type="hidden" name="orden" value={filters.orden} />}
      <div className="flex gap-2">
        <button type="submit" className={buttonStyles({ variant: "primary", fullWidth: true })}>
          Aplicar filtros
        </button>
        <Link href="/buscar" className={buttonStyles({ variant: "ghost" })}>
          Limpiar
        </Link>
      </div>
    </form>
  );
}

export function SearchFiltersPanel(props: SearchFiltersProps) {
  return (
    <>
      {/* Mobile: colapsable nativo */}
      <details className="group rounded-xl border border-ink-200 bg-white shadow-card lg:hidden">
        <summary className="flex min-h-11 cursor-pointer list-none items-center gap-2 px-4 py-2.5 font-medium text-ink-800 [&::-webkit-details-marker]:hidden">
          <SlidersHorizontal aria-hidden className="size-4 text-ink-500" />
          Filtros
          <span className="ml-auto text-sm text-ink-500 group-open:hidden">Tocá para abrir</span>
        </summary>
        <div className="border-t border-ink-200 p-4">
          <FiltersForm {...props} />
        </div>
      </details>
      {/* Desktop: sidebar fija */}
      <aside aria-label="Filtros" className="hidden lg:block">
        <div className="sticky top-20 rounded-xl border border-ink-200 bg-white p-4 shadow-card">
          <h2 className="mb-3 flex items-center gap-2 font-semibold text-ink-900">
            <SlidersHorizontal aria-hidden className="size-4 text-ink-500" /> Filtros
          </h2>
          <FiltersForm {...props} />
        </div>
      </aside>
    </>
  );
}
