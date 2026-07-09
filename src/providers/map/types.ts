// Abstracción de geolocalización. El MVP usa StaticMapProvider (dataset local, sin API keys).
// Cambiar de proveedor = nueva implementación + MAP_PROVIDER en .env; nada más se toca.
import type { GeoPoint } from "@/lib/haversine";

export interface CityInfo {
  slug: string;
  name: string;
  province: string;
  coords: GeoPoint;
}

export interface MapProvider {
  getCities(): Promise<CityInfo[]>;
  getCity(slug: string): Promise<CityInfo | null>;
  distanceKm(a: GeoPoint, b: GeoPoint): number;
}
