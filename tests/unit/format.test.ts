import { describe, expect, it } from "vitest";
import {
  formatMoney,
  formatRating,
  formatRelativeDate,
  getInitials,
  semiAnonymousName,
  avatarColor,
} from "@/lib/format";
import { computeAverage, ratingDistribution } from "@/lib/rating";

describe("formatMoney", () => {
  it("pesos argentinos con separador de miles y sin decimales", () => {
    expect(formatMoney(85000)).toBe("$ 85.000");
    expect(formatMoney(1250000)).toBe("$ 1.250.000");
  });
});

describe("formatRating", () => {
  it("muestra 1 decimal (contrato de display)", () => {
    expect(formatRating(4.75)).toBe("4.8");
    expect(formatRating(4)).toBe("4.0");
  });
});

describe("formatRelativeDate", () => {
  const now = new Date("2026-07-09T12:00:00");
  it.each([
    ["2026-07-09T08:00:00", "hoy"],
    ["2026-07-08T08:00:00", "ayer"],
    ["2026-07-04T08:00:00", "hace 5 días"],
    ["2026-07-01T08:00:00", "hace 1 semana"],
    ["2026-06-11T08:00:00", "hace 4 semanas"],
    ["2026-05-01T08:00:00", "hace 2 meses"],
    ["2024-07-01T08:00:00", "hace 2 años"],
  ])("%s → %s", (date, expected) => {
    expect(formatRelativeDate(new Date(date), now)).toBe(expected);
  });
});

describe("getInitials / semiAnonymousName / avatarColor", () => {
  it("iniciales de nombre y apellido", () => {
    expect(getInitials("Carla Gómez")).toBe("CG");
    expect(getInitials("Madonna")).toBe("M");
  });

  it("semianonimiza: nombre de pila + inicial del apellido", () => {
    expect(semiAnonymousName("María del Carmen González")).toBe("María G.");
    expect(semiAnonymousName("Juan")).toBe("Juan");
  });

  it("color de avatar determinístico (mismo nombre = mismo color)", () => {
    expect(avatarColor("Carla Gómez")).toBe(avatarColor("Carla Gómez"));
  });
});

describe("computeAverage (contrato SPEC §2.8)", () => {
  it("lista vacía → null (nunca 0 ni NaN)", () => {
    expect(computeAverage([])).toBeNull();
  });

  it("promedio con 2 decimales de almacenamiento", () => {
    expect(computeAverage([5, 4, 4])).toBe(4.33);
    expect(computeAverage([5, 5, 4, 5, 4, 5, 5, 5])).toBe(4.75);
  });
});

describe("ratingDistribution", () => {
  it("cuenta por estrella y calcula porcentaje", () => {
    const dist = ratingDistribution([5, 5, 4, 1]);
    expect(dist.find((d) => d.stars === 5)).toEqual({ stars: 5, count: 2, pct: 50 });
    expect(dist.find((d) => d.stars === 3)).toEqual({ stars: 3, count: 0, pct: 0 });
  });
});
