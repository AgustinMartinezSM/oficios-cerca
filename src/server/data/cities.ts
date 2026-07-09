import "server-only";
import { db } from "@/server/db";
import type { CityRefDTO } from "@/types/dto";

export async function getCities(): Promise<CityRefDTO[]> {
  return db.city.findMany({
    orderBy: { name: "asc" },
    select: { slug: true, name: true, province: true },
  });
}
