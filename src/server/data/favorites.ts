import "server-only";
import { db } from "@/server/db";
import { toProfessionalCardDTO } from "@/lib/dto";
import type { ProfessionalCardDTO } from "@/types/dto";

/** Favoritos del cliente logueado (solo propios — SPEC §6). */
export async function getFavorites(clientId: string): Promise<ProfessionalCardDTO[]> {
  const rows = await db.favorite.findMany({
    where: { clientId, professional: { onboardingCompleted: true, user: { isActive: true } } },
    orderBy: { createdAt: "desc" },
    select: {
      professional: {
        select: {
          slug: true,
          businessName: true,
          bio: true,
          signPhrase: true,
          verificationStatus: true,
          acceptsUrgent: true,
          ratingAvg: true,
          ratingCount: true,
          user: { select: { avatarUrl: true } },
          categories: {
            orderBy: { category: { sortOrder: "asc" } },
            select: { category: { select: { slug: true, name: true, icon: true } } },
          },
          serviceAreas: { select: { city: { select: { name: true } } } },
        },
      },
    },
  });
  return rows.map((r) => toProfessionalCardDTO(r.professional));
}

export async function isFavorite(clientId: string, proSlug: string): Promise<boolean> {
  const row = await db.favorite.findFirst({
    where: { clientId, professional: { slug: proSlug } },
    select: { clientId: true },
  });
  return row !== null;
}
