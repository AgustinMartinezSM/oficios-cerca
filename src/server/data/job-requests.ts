import "server-only";
import { db } from "@/server/db";
import { deriveQuoteStatus, toQuoteDTO, toSignDTO } from "@/lib/dto";
import type { ComparisonDTO, JobRequestCardDTO, JobRequestDetailDTO, JobRequestStatusValue, RequestReviewDTO } from "@/types/dto";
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

/** Lo que hace falta para pintar el cartel. Mismo orden de oficios que en el resto del sitio. */
const signSelect = {
  slug: true,
  businessName: true,
  signPhrase: true,
  verificationStatus: true,
  categories: {
    orderBy: { category: { sortOrder: "asc" } },
    select: { category: { select: { slug: true, name: true } } },
  },
} as const;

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
    select: { status: true, expiresAt: true, price: true },
    take: 1,
  },
  review: { select: { id: true } },
  groupId: true,
  notChosen: true,
} as const;

/** Solicitudes del CLIENTE logueado (ownership en el where — anti-IDOR P2). */
export async function getClientRequests(clientId: string, tab: ListTab = "todas"): Promise<JobRequestCardDTO[]> {
  const rows = await db.jobRequest.findMany({
    where: { clientId, ...tabWhere(tab) },
    orderBy: { createdAt: "desc" },
    select: {
      ...cardSelect,
      professional: { select: signSelect },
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
    counterpartAvatarUrl: null,
    sign: toSignDTO(r.professional),
    quotePrice: r.quotes[0] ? Number(r.quotes[0].price) : null,
    quoteStatus: r.quotes[0] ? deriveQuoteStatus(r.quotes[0].status, r.quotes[0].expiresAt) : null,
    unreadMessages: r.conversation?.messages.length ?? 0,
    hasReview: r.review !== null,
    estimatedBudget: r.estimatedBudget === null ? null : Number(r.estimatedBudget),
    groupId: r.groupId,
    notChosen: r.notChosen,
  }));
}

/**
 * Lo que un profesional puede ver: lo que canceló el cliente desaparece, pero si eligió a otro
 * se lo mostramos cerrado, para que no se quede esperando.
 */
const visibleForPro = { OR: [{ status: { not: "CANCELADA" as const } }, { notChosen: true }] };

/** Leads del PROFESIONAL logueado (por profileId propio, jamás por input). */
export async function getProRequests(
  profileId: string,
  proUserId: string,
  tab: ListTab = "todas"
): Promise<JobRequestCardDTO[]> {
  const rows = await db.jobRequest.findMany({
    where: { professionalId: profileId, ...visibleForPro, ...tabWhere(tab) },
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
    sign: null,
    quotePrice: null,
    quoteStatus: r.quotes[0] ? deriveQuoteStatus(r.quotes[0].status, r.quotes[0].expiresAt) : null,
    unreadMessages: r.conversation?.messages.length ?? 0,
    hasReview: r.review !== null,
    estimatedBudget: r.estimatedBudget === null ? null : Number(r.estimatedBudget),
    groupId: r.groupId,
    notChosen: r.notChosen,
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
  groupId: true,
  notChosen: true,
} as const;

/** Los otros que todavía pueden quedarse con este mismo pedido. */
async function countOtherPros(id: string, groupId: string | null): Promise<number> {
  if (!groupId) return 0;
  return db.jobRequest.count({
    where: { groupId, id: { not: id }, status: { in: ["ABIERTA", "COTIZADA"] } },
  });
}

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
      professional: { select: signSelect },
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
    groupId: r.groupId,
    notChosen: r.notChosen,
    otherPros: await countOtherPros(r.id, r.groupId),
    review: r.review ? toRequestReviewDTO(r.review) : null,
    approxAddress: r.approxAddress, // el dueño ve su propia dirección
    professional: {
      slug: r.professional.slug,
      businessName: r.professional.businessName,
      sign: toSignDTO(r.professional),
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
    where: { id, professionalId: profileId, ...visibleForPro },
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
    groupId: r.groupId,
    notChosen: r.notChosen,
    otherPros: await countOtherPros(r.id, r.groupId),
    review: r.review ? toRequestReviewDTO(r.review) : null,
    approxAddress: r.notChosen ? null : r.approxAddress, // si eligió a otro, ya no la necesita
    professional: null,
    clientName: r.client.name,
  };
}

/** El pedido a varios profesionales, con todas las respuestas. null = no existe o no es suyo. */
export async function getComparison(groupId: string, clientId: string): Promise<ComparisonDTO | null> {
  const rows = await db.jobRequest.findMany({
    where: { groupId, clientId },
    orderBy: { createdAt: "asc" },
    select: {
      ...detailSelect,
      professional: {
        select: {
          ...signSelect,
          ratingAvg: true,
          ratingCount: true,
        },
      },
      conversation: {
        select: {
          messages: { where: { readAt: null, senderId: { not: clientId } }, select: { id: true } },
        },
      },
    },
  });
  const first = rows[0];
  if (!first) return null;
  return {
    groupId,
    title: first.title,
    description: first.description,
    categoryName: first.category.name,
    cityName: first.city.name,
    createdAt: first.createdAt.toISOString(),
    options: rows.map((r) => ({
      requestId: r.id,
      status: r.status as JobRequestStatusValue,
      notChosen: r.notChosen,
      professional: {
        slug: r.professional.slug,
        businessName: r.professional.businessName,
        sign: toSignDTO(r.professional),
        ratingAvg: r.professional.ratingCount === 0 ? null : Number(r.professional.ratingAvg),
        ratingCount: r.professional.ratingCount,
      },
      quote: r.quotes[0] ? toQuoteDTO(r.quotes[0]) : null,
      unreadMessages: r.conversation?.messages.length ?? 0,
    })),
  };
}
