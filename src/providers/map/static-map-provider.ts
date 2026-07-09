import { CITIES } from "@/lib/data/cities";
import { distanceKm } from "@/lib/haversine";
import type { CityInfo, MapProvider } from "./types";

const cityInfos: CityInfo[] = CITIES.map((c) => ({
  slug: c.slug,
  name: c.name,
  province: c.province,
  coords: { lat: c.lat, lng: c.lng },
}));

export class StaticMapProvider implements MapProvider {
  async getCities(): Promise<CityInfo[]> {
    return cityInfos;
  }

  async getCity(slug: string): Promise<CityInfo | null> {
    return cityInfos.find((c) => c.slug === slug) ?? null;
  }

  distanceKm = distanceKm;
}
