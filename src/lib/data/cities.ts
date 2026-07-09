// Dataset de ciudades del MVP — fuente única compartida por el seed y el MapProvider estático.
// Coordenadas aproximadas del centro de cada ciudad (para orden por cercanía via haversine).
export interface CityData {
  name: string;
  province: string;
  slug: string;
  lat: number;
  lng: number;
}

export const CITIES: readonly CityData[] = [
  { name: "Buenos Aires", province: "Ciudad Autónoma de Buenos Aires", slug: "buenos-aires", lat: -34.6037, lng: -58.3816 },
  { name: "La Plata", province: "Buenos Aires", slug: "la-plata", lat: -34.9215, lng: -57.9545 },
  { name: "Mar del Plata", province: "Buenos Aires", slug: "mar-del-plata", lat: -38.0055, lng: -57.5426 },
  { name: "Rosario", province: "Santa Fe", slug: "rosario", lat: -32.9468, lng: -60.6393 },
  { name: "Santa Fe", province: "Santa Fe", slug: "santa-fe", lat: -31.6333, lng: -60.7 },
  { name: "Córdoba", province: "Córdoba", slug: "cordoba", lat: -31.4201, lng: -64.1888 },
  { name: "Mendoza", province: "Mendoza", slug: "mendoza", lat: -32.8895, lng: -68.8458 },
  { name: "San Miguel de Tucumán", province: "Tucumán", slug: "tucuman", lat: -26.8083, lng: -65.2176 },
  { name: "Salta", province: "Salta", slug: "salta", lat: -24.7821, lng: -65.4232 },
  { name: "Neuquén", province: "Neuquén", slug: "neuquen", lat: -38.9516, lng: -68.0591 },
] as const;
