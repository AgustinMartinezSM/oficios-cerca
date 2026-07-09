// Lógica pura de búsqueda: parseo de searchParams y ordenamiento.
// El filtrado duro (categoría/ciudad/rating/etc.) ocurre en la query de Prisma;
// acá vive el ORDEN, que es lo que define "relevancia" (SPEC §2.10).
import { distanceKm, type GeoPoint } from "@/lib/haversine";
import type { SortOption } from "@/lib/constants";

export interface SearchFilters {
  categoria?: string;
  ciudad?: string;
  rating?: number; // mínimo: 3 | 4 | 4.5
  verificado?: boolean;
  urgencias?: boolean;
  orden: SortOption;
  pagina: number;
}

const VALID_RATINGS = [3, 4, 4.5];
const VALID_SORT: SortOption[] = ["relevancia", "puntuacion", "cercania"];

type RawParams = Record<string, string | string[] | undefined>;

function first(v: string | string[] | undefined): string | undefined {
  return Array.isArray(v) ? v[0] : v;
}

/** Parseo tolerante de searchParams: valores inválidos se ignoran (nunca rompen la página). */
export function parseSearchParams(params: RawParams): SearchFilters {
  const rating = Number(first(params.rating));
  const pagina = Number(first(params.pagina));
  const orden = first(params.orden) as SortOption | undefined;
  return {
    categoria: first(params.categoria) || undefined,
    ciudad: first(params.ciudad) || undefined,
    rating: VALID_RATINGS.includes(rating) ? rating : undefined,
    verificado: first(params.verificado) === "1" ? true : undefined,
    urgencias: first(params.urgencias) === "1" ? true : undefined,
    orden: orden && VALID_SORT.includes(orden) ? orden : "relevancia",
    pagina: Number.isInteger(pagina) && pagina >= 1 ? pagina : 1,
  };
}

/** Serializa filtros a query string (para links de orden/paginación que preservan estado). */
export function buildSearchQuery(filters: SearchFilters, overrides: Partial<SearchFilters> = {}): string {
  const f = { ...filters, ...overrides };
  const q = new URLSearchParams();
  if (f.categoria) q.set("categoria", f.categoria);
  if (f.ciudad) q.set("ciudad", f.ciudad);
  if (f.rating) q.set("rating", String(f.rating));
  if (f.verificado) q.set("verificado", "1");
  if (f.urgencias) q.set("urgencias", "1");
  if (f.orden !== "relevancia") q.set("orden", f.orden);
  if (f.pagina > 1) q.set("pagina", String(f.pagina));
  const s = q.toString();
  return s ? `?${s}` : "";
}

// ---------- Orden ----------
export interface SortableProfessional {
  slug: string;
  verified: boolean;
  ratingAvg: number | null;
  ratingCount: number;
  categorySlugs: string[];
  citySlugs: string[];
  baseCityCoords: GeoPoint | null;
  createdAtMs: number;
}

/**
 * Relevancia (documentada en SPEC §2.10): coincidencia exacta de categoría y ciudad primero,
 * después verificado, después rating (promedio y cantidad), después antigüedad (más nuevo antes).
 */
export function relevanceScore(p: SortableProfessional, filters: Pick<SearchFilters, "categoria" | "ciudad">): number {
  let score = 0;
  if (filters.categoria && p.categorySlugs.includes(filters.categoria)) score += 4;
  if (filters.ciudad && p.citySlugs.includes(filters.ciudad)) score += 4;
  if (p.verified) score += 2;
  return score;
}

export function sortProfessionals<T extends SortableProfessional>(
  items: T[],
  filters: Pick<SearchFilters, "categoria" | "ciudad" | "orden">,
  searchCityCoords: GeoPoint | null
): T[] {
  const byRating = (a: T, b: T) =>
    (b.ratingAvg ?? 0) - (a.ratingAvg ?? 0) || b.ratingCount - a.ratingCount || b.createdAtMs - a.createdAtMs;

  const sorted = [...items];
  switch (filters.orden) {
    case "puntuacion":
      sorted.sort(byRating);
      break;
    case "cercania": {
      if (!searchCityCoords) {
        sorted.sort(byRating);
        break;
      }
      const dist = (p: T) =>
        p.baseCityCoords ? distanceKm(searchCityCoords, p.baseCityCoords) : Number.POSITIVE_INFINITY;
      sorted.sort((a, b) => dist(a) - dist(b) || byRating(a, b));
      break;
    }
    default:
      sorted.sort(
        (a, b) => relevanceScore(b, filters) - relevanceScore(a, filters) || byRating(a, b)
      );
  }
  return sorted;
}

export const PAGE_SIZE = 12;

export function paginate<T>(items: T[], page: number): { items: T[]; totalPages: number; total: number } {
  const total = items.length;
  const totalPages = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const safePage = Math.min(page, totalPages);
  return {
    items: items.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    totalPages,
    total,
  };
}
