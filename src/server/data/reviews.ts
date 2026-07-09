import "server-only";
import { db } from "@/server/db";

export interface PendingReviewDTO {
  requestId: string;
  title: string;
  professionalName: string;
  professionalAvatarUrl: string | null;
  finishedAt: string;
}

/** Trabajos FINALIZADOS del cliente que todavía no reseñó (módulo 7). */
export async function getPendingReviews(clientId: string): Promise<PendingReviewDTO[]> {
  const rows = await db.jobRequest.findMany({
    where: { clientId, status: "FINALIZADA", review: null },
    orderBy: { updatedAt: "desc" },
    select: {
      id: true,
      title: true,
      updatedAt: true,
      professional: { select: { businessName: true, user: { select: { avatarUrl: true } } } },
    },
  });
  return rows.map((r) => ({
    requestId: r.id,
    title: r.title,
    professionalName: r.professional.businessName,
    professionalAvatarUrl: r.professional.user.avatarUrl,
    finishedAt: r.updatedAt.toISOString(),
  }));
}

export interface MyReviewDTO {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  professionalName: string;
  professionalSlug: string;
  hidden: boolean;
}

/** Reseñas escritas por el cliente (propias). */
export async function getMyReviews(clientId: string): Promise<MyReviewDTO[]> {
  const rows = await db.review.findMany({
    where: { authorId: clientId },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      rating: true,
      comment: true,
      createdAt: true,
      status: true,
      professional: { select: { businessName: true, slug: true } },
    },
  });
  return rows.map((r) => ({
    id: r.id,
    rating: r.rating,
    comment: r.comment,
    createdAt: r.createdAt.toISOString(),
    professionalName: r.professional.businessName,
    professionalSlug: r.professional.slug,
    hidden: r.status === "OCULTA",
  }));
}
