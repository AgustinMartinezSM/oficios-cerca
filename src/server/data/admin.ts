import "server-only";
import { db } from "@/server/db";
import type { SignInput } from "@/lib/cartel";
import { toSignDTO } from "@/lib/dto";
import type { REPORT_REASON, REPORT_STATUS, VerificationStatus } from "@/lib/constants";

// Vistas del equipo: el rol ADMIN sí ve email y motivos internos (SPEC §7).
// Quien llama ya pasó por requireRoleOrRedirect("ADMIN").

export const ADMIN_PAGE_SIZE = 50;
const HOY_MAX = 5;
const SIN_RESPUESTA_HORAS = 48;

export interface AdminCounts {
  verificaciones: number;
  reportes: number;
}

/** Pendientes del equipo (menú y pantalla de hoy). */
export async function getAdminCounts(): Promise<AdminCounts> {
  const [verificaciones, reportes] = await Promise.all([
    db.verificationRequest.count({ where: { status: "PENDIENTE" } }),
    db.report.count({ where: { status: "ABIERTO" } }),
  ]);
  return { verificaciones, reportes };
}

/** Pedidos abiertos a los que el profesional nunca les mandó un presupuesto. */
export async function getUnansweredRequests(now: Date = new Date()) {
  const where = {
    status: "ABIERTA" as const,
    quotes: { none: {} },
    createdAt: { lt: new Date(now.getTime() - SIN_RESPUESTA_HORAS * 3_600_000) },
  };
  const [total, rows] = await Promise.all([
    db.jobRequest.count({ where }),
    db.jobRequest.findMany({
      where,
      orderBy: { createdAt: "asc" },
      take: HOY_MAX,
      select: {
        id: true,
        title: true,
        createdAt: true,
        city: { select: { name: true } },
        professional: { select: { businessName: true, slug: true } },
      },
    }),
  ]);
  return {
    total,
    items: rows.map((r) => ({
      id: r.id,
      title: r.title,
      cityName: r.city.name,
      createdAt: r.createdAt.toISOString(),
      professionalName: r.professional.businessName,
      professionalSlug: r.professional.slug,
    })),
  };
}

/** Movimiento de los últimos 7 días. */
export async function getWeekActivity(now: Date = new Date()) {
  const desde = { gte: new Date(now.getTime() - 7 * 86_400_000) };
  const [pedidos, presupuestos, terminados, resenas] = await Promise.all([
    db.jobRequest.count({ where: { createdAt: desde } }),
    db.quote.count({ where: { createdAt: desde } }),
    db.jobRequest.count({ where: { status: "FINALIZADA", updatedAt: desde } }),
    db.review.count({ where: { createdAt: desde } }),
  ]);
  return { pedidos, presupuestos, terminados, resenas };
}

export interface VerificationItem {
  id: string;
  status: VerificationStatus;
  message: string | null;
  reviewNotes: string | null;
  createdAt: string;
  reviewedAt: string | null;
  slug: string;
  businessName: string;
  ownerName: string;
  email: string;
  phone: string | null;
  bio: string | null;
  yearsExperience: number;
  categories: string[];
  cities: string[];
  openReports: number;
  sign: SignInput;
}

/** Pendientes: primero quien más espera. Historial: lo último que se revisó. */
export async function getVerifications(ver: "pendientes" | "historial", take = ADMIN_PAGE_SIZE): Promise<VerificationItem[]> {
  const rows = await db.verificationRequest.findMany({
    where: { status: ver === "pendientes" ? "PENDIENTE" : { not: "PENDIENTE" } },
    orderBy: ver === "pendientes" ? { createdAt: "asc" } : { reviewedAt: "desc" },
    take,
    select: {
      id: true,
      status: true,
      message: true,
      reviewNotes: true,
      createdAt: true,
      reviewedAt: true,
      professional: {
        select: {
          slug: true,
          businessName: true,
          signPhrase: true,
          verificationStatus: true,
          phone: true,
          bio: true,
          yearsExperience: true,
          user: { select: { name: true, email: true } },
          categories: {
            orderBy: { category: { sortOrder: "asc" } },
            select: { category: { select: { slug: true, name: true } } },
          },
          serviceAreas: { select: { city: { select: { name: true } } } },
          _count: { select: { reports: { where: { status: "ABIERTO" } } } },
        },
      },
    },
  });
  return rows.map(({ professional: p, ...r }) => ({
    id: r.id,
    status: r.status,
    message: r.message,
    reviewNotes: r.reviewNotes,
    createdAt: r.createdAt.toISOString(),
    reviewedAt: r.reviewedAt?.toISOString() ?? null,
    slug: p.slug,
    businessName: p.businessName,
    ownerName: p.user.name,
    email: p.user.email,
    phone: p.phone,
    bio: p.bio,
    yearsExperience: p.yearsExperience,
    categories: p.categories.map((c) => c.category.name),
    cities: p.serviceAreas.map((a) => a.city.name),
    openReports: p._count.reports,
    sign: toSignDTO(p),
  }));
}

export interface ReportItem {
  id: string;
  reason: keyof typeof REPORT_REASON;
  detail: string | null;
  status: keyof typeof REPORT_STATUS;
  createdAt: string;
  resolvedAt: string | null;
  resolutionNote: string | null;
  reporterName: string;
  reporterRole: "CLIENTE" | "PROFESIONAL" | "ADMIN";
  professional: { businessName: string; slug: string; verified: boolean };
  review: { rating: number; comment: string; authorName: string; jobTitle: string; hidden: boolean } | null;
}

const reportedProfessionalSelect = { businessName: true, slug: true, verificationStatus: true } as const;

/** Abiertos: primero el que más espera. Cerrados: el último resuelto arriba. */
export async function getReports(ver: "abiertos" | "cerrados", take = ADMIN_PAGE_SIZE): Promise<ReportItem[]> {
  const rows = await db.report.findMany({
    where: { status: ver === "abiertos" ? "ABIERTO" : { not: "ABIERTO" } },
    orderBy: ver === "abiertos" ? { createdAt: "asc" } : { resolvedAt: "desc" },
    take,
    select: {
      id: true,
      reason: true,
      detail: true,
      status: true,
      createdAt: true,
      resolvedAt: true,
      resolutionNote: true,
      reporter: { select: { name: true, role: true } },
      professional: { select: reportedProfessionalSelect },
      review: {
        select: {
          rating: true,
          comment: true,
          status: true,
          author: { select: { name: true } },
          jobRequest: { select: { title: true } },
          professional: { select: reportedProfessionalSelect },
        },
      },
    },
  });
  return rows.flatMap((r) => {
    const pro = r.professional ?? r.review?.professional;
    if (!pro) return []; // imposible por el CHECK de la tabla; contenta al tipo
    return {
      id: r.id,
      reason: r.reason,
      detail: r.detail,
      status: r.status,
      createdAt: r.createdAt.toISOString(),
      resolvedAt: r.resolvedAt?.toISOString() ?? null,
      resolutionNote: r.resolutionNote,
      reporterName: r.reporter.name,
      reporterRole: r.reporter.role,
      professional: {
        businessName: pro.businessName,
        slug: pro.slug,
        verified: pro.verificationStatus === "VERIFICADO",
      },
      review: r.review && {
        rating: r.review.rating,
        comment: r.review.comment,
        authorName: r.review.author.name,
        jobTitle: r.review.jobRequest.title,
        hidden: r.review.status === "OCULTA",
      },
    };
  });
}

export interface AdminReviewItem {
  id: string;
  rating: number;
  comment: string;
  createdAt: string;
  authorName: string;
  jobTitle: string;
  professionalName: string;
  professionalSlug: string;
  /** Por qué se ocultó (solo reseñas ocultas) */
  hiddenReason: string | null;
}

export async function getAdminReviews(ver: "publicadas" | "ocultas"): Promise<AdminReviewItem[]> {
  const rows = await db.review.findMany({
    where: { status: ver === "publicadas" ? "VISIBLE" : "OCULTA" },
    orderBy: { createdAt: "desc" },
    take: ADMIN_PAGE_SIZE,
    select: {
      id: true,
      rating: true,
      comment: true,
      createdAt: true,
      author: { select: { name: true } },
      jobRequest: { select: { title: true } },
      professional: { select: { businessName: true, slug: true } },
    },
  });

  // El motivo queda en el registro de acciones: vale el más nuevo de cada reseña.
  const logs =
    ver === "ocultas"
      ? await db.adminActionLog.findMany({
          where: { action: "OCULTAR_RESENA", entityType: "Review", entityId: { in: rows.map((r) => r.id) } },
          orderBy: { createdAt: "asc" },
          select: { entityId: true, detail: true },
        })
      : [];
  const motivos = new Map(logs.map((l) => [l.entityId, (l.detail as { motivo?: string } | null)?.motivo ?? null]));

  return rows.map((r) => ({
    id: r.id,
    rating: r.rating,
    comment: r.comment,
    createdAt: r.createdAt.toISOString(),
    authorName: r.author.name,
    jobTitle: r.jobRequest.title,
    professionalName: r.professional.businessName,
    professionalSlug: r.professional.slug,
    hiddenReason: motivos.get(r.id) ?? null,
  }));
}
