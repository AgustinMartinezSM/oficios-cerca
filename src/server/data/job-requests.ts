import "server-only";
import { db } from "@/server/db";
import { deriveQuoteStatus, toQuoteDTO } from "@/lib/dto";
import type { JobRequestCardDTO, JobRequestDetailDTO, JobRequestStatusValue, RequestReviewDTO } from "@/types/dto";
import { ACTIVE_STATES, type ListTab } from "@/lib/job-request-status";

function tabWhere(tab: ListTab) {
  switch (tab) {
    case "activas":
      return { status: { in: ACTIVE_STATES } };
    case "finalizadas":
      return { status: "FINALIZADA" as const };
    case "canceladas":
      return { status: "CANCELADA" as const };
    default:
      return {};
  }
}

const cardSelect = {
  id: true,
  title: true,
  status: true,
  urgency: true,
  estimatedBudget: true,
  createdAt: true,
  category: { select: { name: true } },
  city: { select: { name: true } },
  quotes: {
    select: { status: true, expiresAt: true },
    take: 1,
  },
  review: { select: { id: true } },
} as const;

/** Solicitudes del CLIENTE logueado (ownership en el where — anti-IDOR P2). */
export async function getClientRequests(clientId: string, tab: ListTab = "todas"): Promise<JobRequestCardDTO[]> {
  const rows = await db.jobRequest.findMany({
    where: { clientId, ...tabWhere(tab) },
    orderBy: { createdAt: "desc" },
    select: {
      ...cardSelect,
      professional: { select: { businessName: true, user: { select: { avatarUrl: true } } } },
      conversation: {
        select: {
          messages: { where: { readAt: null, senderId: { not: clientId } }, select: { id: true } },
        },
      },
    },
  });
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    status: r.status as JobRequestStatusValue,
    urgency: r.urgency,
    categoryName: r.category.name,
    cityName: r.city.name,
    createdAt: r.createdAt.toISOString(),
    counterpartName: r.professional.businessName,
    counterpartAvatarUrl: r.professional.user.avatarUrl,
    quoteStatus: r.quotes[0] ? deriveQuoteStatus(r.quotes[0].status, r.quotes[0].expiresAt) : null,
    unreadMessages: r.conversation?.messages.length ?? 0,
    hasReview: r.review !== null,
    estimatedBudget: r.estimatedBudget === null ? null : Number(r.estimatedBudget),
  }));
}

/** Leads del PROFESIONAL logueado (por profileId propio, jamás por input). */
export async function getProRequests(
  profileId: string,
  proUserId: string,
  tab: ListTab = "todas"
): Promise<JobRequestCardDTO[]> {
  const rows = await db.jobRequest.findMany({
    where: { professionalId: profileId, status: { not: "CANCELADA" }, ...tabWhere(tab) },
    orderBy: { createdAt: "desc" },
    select: {
      ...cardSelect,
      client: { select: { name: true } },
      conversation: {
        select: {
          messages: { where: { readAt: null, senderId: { not: proUserId } }, select: { id: true } },
        },
      },
    },
  });
  return rows.map((r) => ({
    id: r.id,
    title: r.title,
    status: r.status as JobRequestStatusValue,
    urgency: r.urgency,
    categoryName: r.category.name,
    cityName: r.city.name,
    createdAt: r.createdAt.toISOString(),
    counterpartName: r.client.name,
    counterpartAvatarUrl: null,
    quoteStatus: r.quotes[0] ? deriveQuoteStatus(r.quotes[0].status, r.quotes[0].expiresAt) : null,
    unreadMessages: r.conversation?.messages.length ?? 0,
    hasReview: r.review !== null,
    estimatedBudget: r.estimatedBudget === null ? null : Number(r.estimatedBudget),
  }));
}

const detailSelect = {
  id: true,
  title: true,
  description: true,
  status: true,
  urgency: true,
  timeWindow: true,
  approxAddress: true,
  estimatedBudget: true,
  cancelReason: true,
  createdAt: true,
  category: { select: { name: true } },
  city: { select: { name: true } },
  quotes: {
    select: {
      id: true,
      price: true,
      description: true,
      availability: true,
      estimatedTime: true,
      status: true,
      rejectReason: true,
      expiresAt: true,
      createdAt: true,
    },
    take: 1,
  },
  review: { select: { rating: true, comment: true, createdAt: true, status: true } },
} as const;

function toRequestReviewDTO(r: {
  rating: number;
  comment: string;
  createdAt: Date;
  status: string;
}): RequestReviewDTO {
  return {
    rating: r.rating,
    comment: r.comment,
    createdAt: r.createdAt.toISOString(),
    hidden: r.status === "OCULTA",
  };
}

/** Detalle para el CLIENTE dueño. null = no existe o no es suyo (404 uniforme). */
export async function getRequestDetailForClient(
  id: string,
  clientId: string
): Promise<JobRequestDetailDTO | null> {
  const r = await db.jobRequest.findFirst({
    where: { id, clientId },
    select: {
      ...detailSelect,
      professional: {
        select: { slug: true, businessName: true, user: { select: { avatarUrl: true } } },
      },
    },
  });
  if (!r) return null;
  return {
    id: r.id,
    title: r.title,
    description: r.description,
    status: r.status as JobRequestStatusValue,
    urgency: r.urgency,
    timeWindow: r.timeWindow,
    categoryName: r.category.name,
    cityName: r.city.name,
    estimatedBudget: r.estimatedBudget === null ? null : Number(r.estimatedBudget),
    cancelReason: r.cancelReason,
    createdAt: r.createdAt.toISOString(),
    quote: r.quotes[0] ? toQuoteDTO(r.quotes[0]) : null,
    review: r.review ? toRequestReviewDTO(r.review) : null,
    approxAddress: r.approxAddress, // el dueño ve su propia dirección
    professional: {
      slug: r.professional.slug,
      businessName: r.professional.businessName,
      avatarUrl: r.professional.user.avatarUrl,
    },
    clientName: null,
  };
}

/** Detalle para el PROFESIONAL destinatario. Incluye approxAddress (único lugar permitido). */
export async function getRequestDetailForPro(
  id: string,
  profileId: string
): Promise<JobRequestDetailDTO | null> {
  const r = await db.jobRequest.findFirst({
    where: { id, professionalId: profileId, status: { not: "CANCELADA" } },
    select: {
      ...detailSelect,
      client: { select: { name: true } }, // SOLO name: jamás email/teléfono (SPEC §7)
    },
  });
  if (!r) return null;
  return {
    id: r.id,
    title: r.title,
    description: r.description,
    status: r.status as JobRequestStatusValue,
    urgency: r.urgency,
    timeWindow: r.timeWindow,
    categoryName: r.category.name,
    cityName: r.city.name,
    estimatedBudget: r.estimatedBudget === null ? null : Number(r.estimatedBudget),
    cancelReason: r.cancelReason,
    createdAt: r.createdAt.toISOString(),
    quote: r.quotes[0] ? toQuoteDTO(r.quotes[0]) : null,
    review: r.review ? toRequestReviewDTO(r.review) : null,
    approxAddress: r.approxAddress,
    professional: null,
    clientName: r.client.name,
  };
}
