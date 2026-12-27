import "server-only";
import { db } from "@/server/db";
import {
  toProfessionalCardDTO,
  toProfessionalProfileDTO,
  toPublicReviewDTO,
  toSignDTO,
  computeRespondsFast,
} from "@/lib/dto";
import { homeSignKey, mainCategory } from "@/lib/cartel";
import { sortProfessionals, paginate, type SearchFilters } from "@/lib/search";
import { getMapProvider } from "@/providers/map";
import type { AlternativeProDTO, HomeSignsDTO, ProfessionalCardDTO, ProfessionalProfileDTO, PublicReviewDTO } from "@/types/dto";

// Select público base: lista blanca EXPLÍCITA (SPEC §7). Nunca include del User completo.
const publicCardSelect = {
  slug: true,
  businessName: true,
  bio: true,
  signPhrase: true,
  verificationStatus: true,
  acceptsUrgent: true,
  ratingAvg: true,
  ratingCount: true,
  createdAt: true,
  user: { select: { avatarUrl: true } },
  // Mismo orden siempre: el dibujo del cartel depende de cuál es el primer oficio
  categories: {
    orderBy: { category: { sortOrder: "asc" } },
    select: { category: { select: { slug: true, name: true, icon: true } } },
  },
  serviceAreas: { select: { city: { select: { slug: true, name: true } } } },
  baseCity: { select: { slug: true, lat: true, lng: true } },
} as const;

/** Regla de publicación (SPEC §2.3): onboarding completo + cuenta activa. */
const listableWhere = { onboardingCompleted: true, user: { isActive: true } } as const;

export interface SearchResult {
  items: ProfessionalCardDTO[];
  total: number;
  totalPages: number;
}

export async function searchProfessionals(filters: SearchFilters): Promise<SearchResult> {
  const rows = await db.professionalProfile.findMany({
    where: {
      ...listableWhere,
      ...(filters.categoria && { categories: { some: { category: { slug: filters.categoria } } } }),
      ...(filters.ciudad && { serviceAreas: { some: { city: { slug: filters.ciudad } } } }),
      ...(filters.rating && { ratingAvg: { gte: filters.rating }, ratingCount: { gt: 0 } }),
      ...(filters.verificado && { verificationStatus: "VERIFICADO" as const }),
      ...(filters.urgencias && { acceptsUrgent: true }),
    },
    select: publicCardSelect,
  });

  const searchCity = filters.ciudad ? await getMapProvider().getCity(filters.ciudad) : null;

  const sortable = rows.map((r) => ({
    row: r,
    slug: r.slug,
    verified: r.verificationStatus === "VERIFICADO",
    ratingAvg: r.ratingCount === 0 ? null : Number(r.ratingAvg),
    ratingCount: r.ratingCount,
    categorySlugs: r.categories.map((c) => c.category.slug),
    citySlugs: r.serviceAreas.map((a) => a.city.slug),
    baseCityCoords: r.baseCity ? { lat: r.baseCity.lat, lng: r.baseCity.lng } : null,
    createdAtMs: r.createdAt.getTime(),
  }));

  const sorted = sortProfessionals(sortable, filters, searchCity?.coords ?? null);
  const page = paginate(sorted, filters.pagina);
  return {
    items: page.items.map((s) => toProfessionalCardDTO(s.row)),
    total: page.total,
    totalPages: page.totalPages,
  };
}

/** Perfil público por slug. null si no existe o no es listable (404 uniforme). */
export async function getPublicProfile(slug: string): Promise<ProfessionalProfileDTO | null> {
  const row = await db.professionalProfile.findFirst({
    where: { slug, ...listableWhere },
    select: {
      ...publicCardSelect,
      yearsExperience: true,
      phone: true,
      phoneVisible: true,
      baseCity: { select: { name: true } },
      portfolioItems: {
        orderBy: { sortOrder: "asc" },
        select: { title: true, imageUrl: true, description: true },
      },
    },
  });
  if (!row) return null;

  // Badge "responde rápido": mediana de demora en cotizar < 24 h (últimas 10 cotizaciones)
  const recentQuotes = await db.quote.findMany({
    where: { professional: { slug } },
    orderBy: { createdAt: "desc" },
    take: 10,
    select: { createdAt: true, jobRequest: { select: { createdAt: true } } },
  });
  const respondsFast = computeRespondsFast(
    recentQuotes.map((q) => ({ quoteCreatedAt: q.createdAt, requestCreatedAt: q.jobRequest.createdAt }))
  );

  return toProfessionalProfileDTO(row, { respondsFast });
}

/** Otros profesionales que comparten oficio y ciudad con este, los mejor puntuados primero. */
export async function getAlternatives(
  slug: string,
  categorySlugs: string[],
  citySlugs: string[]
): Promise<AlternativeProDTO[]> {
  const rows = await db.professionalProfile.findMany({
    where: {
      ...listableWhere,
      slug: { not: slug },
      categories: { some: { category: { slug: { in: categorySlugs } } } },
      serviceAreas: { some: { city: { slug: { in: citySlugs } } } },
    },
    orderBy: [{ ratingAvg: "desc" }, { ratingCount: "desc" }, { createdAt: "asc" }],
    select: publicCardSelect,
  });
  return rows.map((r) => ({
    slug: r.slug,
    businessName: r.businessName,
    avatarUrl: r.user.avatarUrl,
    verified: r.verificationStatus === "VERIFICADO",
    ratingAvg: r.ratingCount === 0 ? null : Number(r.ratingAvg),
    ratingCount: r.ratingCount,
    categorySlugs: r.categories.map((c) => c.category.slug),
    citySlugs: r.serviceAreas.map((a) => a.city.slug),
  }));
}

/** ¿Es el perfil de quien está mirando? (nadie se reporta a sí mismo) */
export async function isOwnProfile(userId: string, slug: string): Promise<boolean> {
  return (await db.professionalProfile.count({ where: { userId, slug } })) > 0;
}

/** Reseñas públicas de un perfil (solo VISIBLES, autor semianonimizado). */
export async function getPublicReviews(slug: string, limit = 20): Promise<PublicReviewDTO[]> {
  const rows = await db.review.findMany({
    where: { professional: { slug }, status: "VISIBLE" },
    orderBy: { createdAt: "desc" },
    take: limit,
    select: {
      id: true,
      rating: true,
      comment: true,
      createdAt: true,
      author: { select: { name: true } },
    },
  });
  return rows.map(toPublicReviewDTO);
}

/** Ratings crudos para la distribución de barras del perfil. */
export async function getRatingValues(slug: string): Promise<number[]> {
  const rows = await db.review.findMany({
    where: { professional: { slug }, status: "VISIBLE" },
    select: { rating: true },
  });
  return rows.map((r) => r.rating);
}

/** Los carteles de la portada: el mejor profesional para cada combinación de oficio y ciudad. */
export async function getHomeSigns(): Promise<HomeSignsDTO> {
  const rows = await db.professionalProfile.findMany({
    where: listableWhere,
    select: publicCardSelect,
  });
  const signs: HomeSignsDTO = { pros: [], best: {} };
  const ranked = rows.sort(
    (a, b) =>
      Number(b.verificationStatus === "VERIFICADO") - Number(a.verificationStatus === "VERIFICADO") ||
      Number(b.ratingAvg) - Number(a.ratingAvg) ||
      b.ratingCount - a.ratingCount ||
      a.slug.localeCompare(b.slug)
  );
  for (const row of ranked) {
    const main = mainCategory(row.businessName, row.categories.map((c) => c.category));
    // Primero quien se dedica a eso: a "Gas y Agua Farías" se la encuentra por gas antes que por plomería
    for (const onlyMain of [true, false]) {
      for (const { category } of row.categories) {
        if (onlyMain !== (category.slug === main?.slug)) continue;
        for (const city of ["", ...row.serviceAreas.map((a) => a.city.slug)]) {
          const key = homeSignKey(category.slug, city);
          const current = signs.best[key];
          if (current && (current.isMain || !onlyMain)) continue;
          signs.best[key] = { slug: row.slug, isMain: onlyMain };
        }
      }
    }
    for (const city of ["", ...row.serviceAreas.map((a) => a.city.slug)]) {
      signs.best[homeSignKey("", city)] ??= { slug: row.slug, isMain: true };
    }
  }
  const used = new Set(Object.values(signs.best).map((b) => b.slug));
  signs.pros = ranked.filter((r) => used.has(r.slug)).map(toSignDTO);
  return signs;
}

/** Quiénes trabajan en una ciudad, con oficios variados: uno de cada oficio antes de repetir. */
export async function getCityShowcase(citySlug: string, limit = 6): Promise<ProfessionalCardDTO[]> {
  const rows = await db.professionalProfile.findMany({
    where: {
      ...listableWhere,
      verificationStatus: "VERIFICADO",
      serviceAreas: { some: { city: { slug: citySlug } } },
    },
    orderBy: [{ ratingAvg: "desc" }, { ratingCount: "desc" }, { createdAt: "asc" }],
    select: publicCardSelect,
  });
  const seen = new Set<string>();
  const first: typeof rows = [];
  const rest: typeof rows = [];
  for (const row of rows) {
    const trade = mainCategory(row.businessName, row.categories.map((c) => c.category))?.slug ?? "";
    (seen.has(trade) ? rest : first).push(row);
    seen.add(trade);
  }
  return [...first, ...rest].slice(0, limit).map(toProfessionalCardDTO);
}
