import "server-only";
import type { Prisma } from "@prisma/client";
import { computeAverage } from "@/lib/rating";

/**
 * Bloquea el perfil hasta el final de la transacción. Va ANTES de tocar la reseña: así dos
 * reseñas simultáneas del mismo profesional se cuentan una detrás de la otra y ninguna pisa
 * el promedio de la otra.
 */
export async function bloquearPuntuacion(tx: Prisma.TransactionClient, professionalId: string) {
  await tx.$queryRaw`SELECT "id" FROM "ProfessionalProfile" WHERE "id" = ${professionalId} FOR UPDATE`;
}

/** Recalcula promedio y cantidad con las reseñas VISIBLES (SPEC §5.10). */
export async function recalcularPuntuacion(tx: Prisma.TransactionClient, professionalId: string) {
  const visibles = await tx.review.findMany({
    where: { professionalId, status: "VISIBLE" },
    select: { rating: true },
  });
  await tx.professionalProfile.update({
    where: { id: professionalId },
    data: {
      ratingAvg: computeAverage(visibles.map((r) => r.rating)) ?? 0,
      ratingCount: visibles.length,
    },
  });
}
