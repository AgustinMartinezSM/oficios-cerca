import type { Metadata } from "next";
import { SearchX } from "lucide-react";
import Link from "next/link";
import { SearchFiltersPanel } from "@/components/feature/search/search-filters";
import { SortChips } from "@/components/feature/search/sort-chips";
import { SearchPagination } from "@/components/feature/search/pagination";
import { ProfessionalCard } from "@/components/feature/professionals/professional-card";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonStyles } from "@/components/ui/button";
import { parseSearchParams } from "@/lib/search";
import { searchProfessionals } from "@/server/data/professionals";
import { getCategoryRefs } from "@/server/data/categories";
import { getCities } from "@/server/data/cities";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Buscar profesionales" };

export default async function BuscarPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filters = parseSearchParams(params);
  const avisoElegirPro = params.aviso === "elegi-profesional";
  const [result, categories, cities] = await Promise.all([
    searchProfessionals(filters),
    getCategoryRefs(),
    getCities(),
  ]);

  const categoryName = filters.categoria
    ? categories.find((c) => c.slug === filters.categoria)?.name
    : null;
  const cityName = filters.ciudad ? cities.find((c) => c.slug === filters.ciudad)?.name : null;

  return (
    <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6">
      <h1 className="text-2xl font-bold text-ink-900">
        {categoryName ?? "Profesionales"}
        {cityName ? ` en ${cityName}` : ""}
      </h1>
      <p className="mt-1 text-sm text-ink-500">
        Compará perfiles, mirá reseñas y pedí presupuesto gratis al que más te convenza.
      </p>

      {/* Explica el redirect desde /cliente/solicitudes/nueva sin un profesional válido */}
      {avisoElegirPro && (
        <p className="mt-3 rounded-lg border border-warning/20 bg-warning-soft p-3 text-sm text-ink-800">
          Para pedir un presupuesto, elegí primero un profesional de la lista y entrá a su perfil.
        </p>
      )}

      <div className="mt-5 grid gap-5 lg:grid-cols-[260px_1fr]">
        <SearchFiltersPanel categories={categories} cities={cities} filters={filters} />

        <div className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-ink-600" data-testid="search-count">
              <strong className="text-ink-900">{result.total}</strong>{" "}
              {result.total === 1 ? "profesional encontrado" : "profesionales encontrados"}
            </p>
            <SortChips filters={filters} />
          </div>

          {result.items.length === 0 ? (
            <EmptyState
              icon={SearchX}
              title="No encontramos profesionales con esos filtros."
              description="Probá quitar algún filtro o buscar en todas las ciudades: puede haber profesionales que atienden tu zona desde una ciudad vecina."
              action={
                <Link href="/buscar" className={buttonStyles({ variant: "secondary" })}>
                  Quitar filtros
                </Link>
              }
            />
          ) : (
            <>
              <ul className="grid gap-3 md:grid-cols-2" data-testid="search-results">
                {result.items.map((pro) => (
                  <li key={pro.slug}>
                    <ProfessionalCard pro={pro} />
                  </li>
                ))}
              </ul>
              <SearchPagination filters={filters} totalPages={result.totalPages} />
            </>
          )}
        </div>
      </div>
    </div>
  );
}
