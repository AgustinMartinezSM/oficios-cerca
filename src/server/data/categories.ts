import "server-only";
import { db } from "@/server/db";
import type { CategoryCardDTO, CategoryRefDTO } from "@/types/dto";

/** Categorías activas con conteo de profesionales listables (para landing y filtros). */
export async function getActiveCategories(): Promise<CategoryCardDTO[]> {
  const categories = await db.category.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: {
      slug: true,
      name: true,
      icon: true,
      description: true,
      isFeatured: true,
      _count: {
        select: {
          professionals: {
            where: { professional: { onboardingCompleted: true, user: { isActive: true } } },
          },
        },
      },
    },
  });
  return categories.map((c) => ({
    slug: c.slug,
    name: c.name,
    icon: c.icon,
    description: c.description,
    isFeatured: c.isFeatured,
    professionalsCount: c._count.professionals,
  }));
}

export async function getFeaturedCategories(): Promise<CategoryCardDTO[]> {
  const all = await getActiveCategories();
  return all.filter((c) => c.isFeatured);
}

export async function getCategoryRefs(): Promise<CategoryRefDTO[]> {
  const categories = await db.category.findMany({
    where: { isActive: true },
    orderBy: { sortOrder: "asc" },
    select: { slug: true, name: true, icon: true },
  });
  return categories;
}
