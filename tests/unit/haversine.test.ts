import { describe, expect, it } from "vitest";
import { distanceKm } from "@/lib/haversine";
import { CITIES } from "@/lib/data/cities";

const city = (slug: string) => {
  const c = CITIES.find((c) => c.slug === slug)!;
  return { lat: c.lat, lng: c.lng };
};

describe("distanceKm (haversine)", () => {
  it("Buenos Aires ↔ Córdoba ≈ 646 km", () => {
    const d = distanceKm(city("buenos-aires"), city("cordoba"));
    expect(d).toBeGreaterThan(620);
    expect(d).toBeLessThan(670);
  });

  it("es simétrica", () => {
    const ab = distanceKm(city("rosario"), city("mendoza"));
    const ba = distanceKm(city("mendoza"), city("rosario"));
    expect(ab).toBeCloseTo(ba, 8);
  });

  it("distancia a sí mismo = 0", () => {
    expect(distanceKm(city("salta"), city("salta"))).toBe(0);
  });

  it("La Plata está más cerca de Buenos Aires que Mar del Plata", () => {
    const laPlata = distanceKm(city("buenos-aires"), city("la-plata"));
    const mdq = distanceKm(city("buenos-aires"), city("mar-del-plata"));
    expect(laPlata).toBeLessThan(mdq);
  });
});
