import "server-only";
import { db } from "@/server/db";
import type { CategoryRefDTO } from "@/types/dto";

export async function getCategoryRefs(): Promise<CategoryRefDTO[]> {
  const categories = await db.category.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: { slug: true, name: true, icon: true },
  });
  return categories;
}
