import type { Metadata } from "next";
import Link from "next/link";
import { CartelLibre } from "@/components/feature/cartel/cartel";
import { ProfessionalCard } from "@/components/feature/professionals/professional-card";
import { SearchPagination } from "@/components/feature/search/pagination";
import { PedidoConjunto } from "@/components/feature/search/pedido-conjunto";
import { SearchFiltersPanel } from "@/components/feature/search/search-filters";
import { buttonStyles } from "@/components/ui/button";
import { buildSearchQuery, parseSearchParams, type SearchFilters } from "@/lib/search";
import { getSessionUser } from "@/server/auth/guards";
import { searchProfessionals } from "@/server/data/professionals";
import { getCategoryRefs } from "@/server/data/categories";
import { getCities } from "@/server/data/cities";

export const dynamic = "force-dynamic";

export const metadata: Metadata = { title: "Buscar profesionales" };

interface NoResultsProps {
  filters: SearchFilters;
  categoryName?: string;
  cityName?: string;
}

/** Nadie para mostrar: o los filtros son muy exigentes, o ese lugar todavía está libre. */
function NoResults({ filters, categoryName, cityName }: NoResultsProps) {
  const secondary = buttonStyles({ variant: "secondary", size: "lg", className: "w-full sm:w-auto" });
  const strict = Boolean(filters.rating || filters.verificado || filters.urgencias);
  const place = [categoryName, cityName && `en ${cityName}`].filter(Boolean).join(" ");
  return (
    <div className="grid items-center gap-x-14 gap-y-5 lg:grid-cols-2" data-testid="sin-resultados">
      <CartelLibre detail={strict ? "Con esos filtros" : place || "Tu oficio"} className="mx-auto block h-auto w-full max-w-lg" />
      <div className="space-y-4">
        <h2 className="font-display text-[1.7rem] leading-[1.12] text-balance sm:text-4xl">
          {strict ? "Con esos filtros no aparece nadie" : `Todavía no hay nadie de ${place || "este oficio"}`}
        </h2>
        <p className="max-w-[48ch] text-[17px] text-ink-600">
          {strict
            ? "Quizás haya alguien bueno que recién empieza o que no marcó urgencias. Probá con menos filtros."
            : "Nadie colgó su cartel ahí por ahora. Podés mirar en otra ciudad o probar con otro oficio."}
        </p>
        <div className="flex flex-wrap gap-3">
          {strict ? (
            <Link
              href={`/buscar${buildSearchQuery(filters, { rating: undefined, verificado: undefined, urgencias: undefined, pagina: 1 })}`}
              className={buttonStyles({ size: "lg", className: "w-full sm:w-auto" })}
            >
              Quitar esos filtros
            </Link>
          ) : (
            <>
              {filters.categoria && filters.ciudad && categoryName && (
                <Link
                  href={`/buscar?categoria=${filters.categoria}`}
                  className={buttonStyles({ size: "lg", className: "w-full sm:w-auto" })}
                >
                  Ver {categoryName.toLowerCase()} en otras ciudades
                </Link>
              )}
              {filters.ciudad && cityName ? (
                <Link href={`/buscar?ciudad=${filters.ciudad}`} className={secondary}>
                  Ver quién trabaja en {cityName}
                </Link>
              ) : (
                <Link href="/buscar" className={secondary}>
                  Ver todos los profesionales
                </Link>
              )}
            </>
          )}
        </div>
        {!strict && (
          <p>
            ¿Trabajás de esto?{" "}
            <Link href="/auth/registro?rol=profesional" className="font-semibold text-brand-700 underline">
              Colgá el primer cartel
            </Link>
          </p>
        )}
      </div>
    </div>
  );
}

export default async function BuscarPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const filters = parseSearchParams(params);
  const [result, categories, cities, session] = await Promise.all([
    searchProfessionals(filters),
    getCategoryRefs(),
    getCities(),
    getSessionUser(),
  ]);
  const categoryName = categories.find((c) => c.slug === filters.categoria)?.name;
  const cityName = cities.find((c) => c.slug === filters.ciudad)?.name;
  // Solo los clientes piden presupuesto; sin cuenta, se pide después de ingresar.
  const canRequest = !session || session.role === "CLIENTE";
  const canSelect = canRequest && Boolean(categoryName && cityName);

  return (
    <>
      <section className="porton sobre-color text-cal">
        <div className="mx-auto max-w-6xl space-y-4 px-4 pb-4 pt-6 sm:px-6 lg:pt-10">
          <h1 className="font-display text-3xl leading-[1.08] text-balance sm:text-[2.75rem]">
            {categoryName ?? "Profesionales"}
            {cityName ? ` en ${cityName}` : ""}
          </h1>
          <SearchFiltersPanel
            key={buildSearchQuery(filters)}
            categories={categories}
            cities={cities}
            filters={filters}
          />
        </div>
      </section>
      <div aria-hidden className="vereda" />

      <div className="mx-auto max-w-6xl px-4 pt-6 sm:px-6 lg:pt-10">
        {/* Explica el redirect desde /cliente/solicitudes/nueva sin un profesional válido */}
        {params.aviso === "elegi-profesional" && (
          <p className="mb-5 rounded-lg border border-warning/20 bg-warning-soft p-3 text-ink-800">
            Para pedir un presupuesto, elegí primero a quién: entrá a su cartel o marcalo en la lista.
          </p>
        )}

        {result.items.length === 0 ? (
          <div className="pb-12">
            <NoResults filters={filters} categoryName={categoryName} cityName={cityName} />
          </div>
        ) : (
          <>
            <p className="mb-6" data-testid="search-count">
              <strong>
                Hay {result.total} {result.total === 1 ? "profesional" : "profesionales"}.
              </strong>{" "}
              <span className="text-ink-600">
                {canSelect && result.total === 1
                  ? "Sumalo a tu pedido o entrá a su cartel para conocerlo."
                  : canSelect
                    ? "Marcá los que te gusten y pediles precio a todos juntos."
                    : canRequest
                      ? "Elegí un oficio y una ciudad para pedirles precio a varios juntos."
                      : "Tocá un cartel para ver el perfil."}
              </span>
            </p>
            {canSelect ? (
              <>
                <PedidoConjunto pros={result.items} category={filters.categoria!} city={filters.ciudad!} />
                {result.totalPages > 1 && (
                  <div className="py-6">
                    <SearchPagination filters={filters} totalPages={result.totalPages} />
                  </div>
                )}
              </>
            ) : (
              <div className="space-y-8 pb-12">
                <ul className="grid gap-x-9 gap-y-10 sm:grid-cols-2 lg:grid-cols-3" data-testid="search-results">
                  {result.items.map((pro) => (
                    <li key={pro.slug}>
                      <ProfessionalCard pro={pro} />
                    </li>
                  ))}
                </ul>
                <SearchPagination filters={filters} totalPages={result.totalPages} />
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
