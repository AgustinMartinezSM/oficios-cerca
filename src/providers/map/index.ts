import { StaticMapProvider } from "./static-map-provider";
import type { MapProvider } from "./types";

let instance: MapProvider | null = null;

/** Factory según env (MAP_PROVIDER). MVP: solo "static". */
export function getMapProvider(): MapProvider {
  if (!instance) {
    // Cuando exista otro proveedor: switch sobre process.env.MAP_PROVIDER
    instance = new StaticMapProvider();
  }
  return instance;
}

export type { CityInfo, MapProvider } from "./types";
