import { describe, expect, it } from "vitest";
import {
  parseSearchParams,
  buildSearchQuery,
  sortProfessionals,
  paginate,
  PAGE_SIZE,
  type SortableProfessional,
} from "@/lib/search";

function pro(overrides: Partial<SortableProfessional>): SortableProfessional {
  return {
    slug: "x",
    verified: false,
    ratingAvg: null,
    ratingCount: 0,
    categorySlugs: [],
    citySlugs: [],
    baseCityCoords: null,
    createdAtMs: 0,
    ...overrides,
  };
}

describe("parseSearchParams", () => {
  it("aplica defaults con params vacíos", () => {
    expect(parseSearchParams({})).toEqual({
      categoria: undefined,
      ciudad: undefined,
      rating: undefined,
      verificado: undefined,
      urgencias: undefined,
      orden: "relevancia",
      pagina: 1,
    });
  });

  it("ignora valores inválidos sin romper (rating raro, página negativa, orden desconocido)", () => {
    const f = parseSearchParams({ rating: "99", pagina: "-3", orden: "hackerman" });
    expect(f.rating).toBeUndefined();
    expect(f.pagina).toBe(1);
    expect(f.orden).toBe("relevancia");
  });

  it("acepta valores válidos y toma el primero si llegan repetidos", () => {
    const f = parseSearchParams({
      categoria: ["electricidad", "gas"],
      ciudad: "rosario",
      rating: "4.5",
      verificado: "1",
      urgencias: "1",
      orden: "cercania",
      pagina: "2",
    });
    expect(f).toMatchObject({
      categoria: "electricidad",
      ciudad: "rosario",
      rating: 4.5,
      verificado: true,
      urgencias: true,
      orden: "cercania",
      pagina: 2,
    });
  });
});

describe("buildSearchQuery", () => {
  it("omite defaults y serializa solo lo activo", () => {
    const f = parseSearchParams({ categoria: "gas", orden: "puntuacion" });
    expect(buildSearchQuery(f)).toBe("?categoria=gas&orden=puntuacion");
    expect(buildSearchQuery(parseSearchParams({}))).toBe("");
  });

  it("los overrides pisan los filtros (link de paginación)", () => {
    const f = parseSearchParams({ categoria: "gas", pagina: "3" });
    expect(buildSearchQuery(f, { pagina: 1 })).toBe("?categoria=gas");
  });
});

describe("sortProfessionals — relevancia", () => {
  it("coincidencia de categoría+ciudad > verificado > rating", () => {
    const match = pro({ slug: "match", categorySlugs: ["gas"], citySlugs: ["rosario"] });
    const verified = pro({ slug: "verified", verified: true, ratingAvg: 5, ratingCount: 50 });
    const rated = pro({ slug: "rated", ratingAvg: 4.9, ratingCount: 80 });
    const sorted = sortProfessionals([rated, verified, match], { categoria: "gas", ciudad: "rosario", orden: "relevancia" }, null);
    expect(sorted.map((p) => p.slug)).toEqual(["match", "verified", "rated"]);
  });

  it("a igual score, gana mejor rating y después más reseñas", () => {
    const a = pro({ slug: "a", ratingAvg: 4.5, ratingCount: 10 });
    const b = pro({ slug: "b", ratingAvg: 4.8, ratingCount: 3 });
    const c = pro({ slug: "c", ratingAvg: 4.5, ratingCount: 30 });
    const sorted = sortProfessionals([a, b, c], { orden: "relevancia" }, null);
    expect(sorted.map((p) => p.slug)).toEqual(["b", "c", "a"]);
  });
});

describe("sortProfessionals — puntuación y cercanía", () => {
  it("puntuación: rating desc, sin rating al final", () => {
    const nuevo = pro({ slug: "nuevo" });
    const top = pro({ slug: "top", ratingAvg: 4.9, ratingCount: 12 });
    const medio = pro({ slug: "medio", ratingAvg: 3.9, ratingCount: 40 });
    const sorted = sortProfessionals([nuevo, medio, top], { orden: "puntuacion" }, null);
    expect(sorted.map((p) => p.slug)).toEqual(["top", "medio", "nuevo"]);
  });

  it("cercanía: ordena por haversine desde la ciudad buscada; sin coords al final", () => {
    const bsas = { lat: -34.6037, lng: -58.3816 };
    const cerca = pro({ slug: "la-plata", baseCityCoords: { lat: -34.9215, lng: -57.9545 } });
    const lejos = pro({ slug: "salta", baseCityCoords: { lat: -24.7821, lng: -65.4232 } });
    const sinCoords = pro({ slug: "sin-coords", ratingAvg: 5, ratingCount: 99 });
    const sorted = sortProfessionals([lejos, sinCoords, cerca], { orden: "cercania" }, bsas);
    expect(sorted.map((p) => p.slug)).toEqual(["la-plata", "salta", "sin-coords"]);
  });

  it("cercanía sin ciudad buscada cae a rating", () => {
    const top = pro({ slug: "top", ratingAvg: 5, ratingCount: 10 });
    const bajo = pro({ slug: "bajo", ratingAvg: 3, ratingCount: 10 });
    const sorted = sortProfessionals([bajo, top], { orden: "cercania" }, null);
    expect(sorted.map((p) => p.slug)).toEqual(["top", "bajo"]);
  });
});

describe("paginate", () => {
  const items = Array.from({ length: 30 }, (_, i) => i);

  it("corta por página y calcula total", () => {
    const page1 = paginate(items, 1);
    expect(page1.items).toHaveLength(PAGE_SIZE);
    expect(page1.total).toBe(30);
    expect(page1.totalPages).toBe(3);
  });

  it("página fuera de rango cae a la última", () => {
    const page = paginate(items, 99);
    expect(page.items).toHaveLength(30 - PAGE_SIZE * 2);
  });

  it("lista vacía: 1 página vacía", () => {
    expect(paginate([], 1)).toEqual({ items: [], totalPages: 1, total: 0 });
  });
});
