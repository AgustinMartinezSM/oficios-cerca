// Mappers a DTOs públicos (puros y unit-testeables — la regla de privacidad auditable).
// Entrada: shapes estructurales (compatibles con resultados de Prisma sin importarlo).
// Salida: SOLO tipos de src/types/dto.ts. Decimal SIEMPRE convertido a number.
import type {
  ProfessionalCardDTO,
  ProfessionalProfileDTO,
  PublicReviewDTO,
} from "@/types/dto";
import type { SignInput } from "@/lib/cartel";
import { semiAnonymousName } from "@/lib/format";

/** Prisma Decimal llega como objeto con toNumber(); acá lo normalizamos SIEMPRE. */
export type DecimalLike = number | string | { toNumber(): number };

export function toNumber(value: DecimalLike): number {
  if (typeof value === "number") return value;
  if (typeof value === "string") return Number(value);
  return value.toNumber();
}

// ---------- Shapes de entrada (estructurales, sin depender de @prisma/client) ----------
export interface SignRowInput {
  slug: string;
  businessName: string;
  signPhrase: string | null;
  verificationStatus: string;
  categories: Array<{ category: { slug: string; name: string } }>;
}

export interface ProfessionalCardInput {
  slug: string;
  businessName: string;
  bio: string | null;
  signPhrase: string | null;
  verificationStatus: string;
  acceptsUrgent: boolean;
  ratingAvg: DecimalLike;
  ratingCount: number;
  user: { avatarUrl: string | null };
  categories: Array<{ category: { slug: string; name: string; icon: string | null } }>;
  serviceAreas: Array<{ city: { name: string } }>;
}

export interface ProfessionalProfileInput extends ProfessionalCardInput {
  yearsExperience: number;
  phone: string | null;
  phoneVisible: boolean;
  baseCity: { name: string } | null;
  portfolioItems: Array<{ title: string; imageUrl: string; description: string | null }>;
}

export interface PublicReviewInput {
  id: string;
  rating: number;
  comment: string;
  createdAt: Date;
  author: { name: string };
}

// ---------- Mappers ----------
const BIO_EXCERPT_LENGTH = 120;

export function toProfessionalCardDTO(p: ProfessionalCardInput): ProfessionalCardDTO {
  const ratingCount = p.ratingCount;
  return {
    slug: p.slug,
    businessName: p.businessName,
    avatarUrl: p.user.avatarUrl,
    verified: p.verificationStatus === "VERIFICADO",
    acceptsUrgent: p.acceptsUrgent,
    categories: p.categories.map((c) => ({
      slug: c.category.slug,
      name: c.category.name,
      icon: c.category.icon,
    })),
    cities: p.serviceAreas.map((a) => a.city.name),
    ratingAvg: ratingCount === 0 ? null : toNumber(p.ratingAvg),
    ratingCount,
    bioExcerpt: p.bio
      ? p.bio.length > BIO_EXCERPT_LENGTH
        ? `${p.bio.slice(0, BIO_EXCERPT_LENGTH).trimEnd()}…`
        : p.bio
      : null,
    signPhrase: p.signPhrase,
  };
}

/** Lo mínimo para pintar un cartel. */
export function toSignDTO(p: SignRowInput): SignInput {
  return {
    slug: p.slug,
    businessName: p.businessName,
    verified: p.verificationStatus === "VERIFICADO",
    categories: p.categories.map((c) => ({ slug: c.category.slug, name: c.category.name })),
    phrase: p.signPhrase,
  };
}

export function toProfessionalProfileDTO(
  p: ProfessionalProfileInput,
  opts: { respondsFast: boolean }
): ProfessionalProfileDTO {
  const card = toProfessionalCardDTO(p);
  return {
    slug: card.slug,
    businessName: card.businessName,
    avatarUrl: card.avatarUrl,
    verified: card.verified,
    acceptsUrgent: card.acceptsUrgent,
    respondsFast: opts.respondsFast,
    bio: p.bio,
    signPhrase: card.signPhrase,
    yearsExperience: p.yearsExperience,
    // Regla dura de privacidad: el teléfono SOLO viaja si el pro eligió mostrarlo
    phone: p.phoneVisible ? p.phone : null,
    categories: card.categories,
    cities: card.cities,
    baseCity: p.baseCity?.name ?? null,
    ratingAvg: card.ratingAvg,
    ratingCount: card.ratingCount,
    portfolio: p.portfolioItems.map((i) => ({
      title: i.title,
      imageUrl: i.imageUrl,
      description: i.description,
    })),
  };
}

export function toPublicReviewDTO(r: PublicReviewInput): PublicReviewDTO {
  return {
    id: r.id,
    rating: r.rating,
    comment: r.comment,
    authorName: semiAnonymousName(r.author.name),
    createdAt: r.createdAt.toISOString(),
  };
}

// ---------- Cotizaciones ----------
export interface QuoteInput {
  id: string;
  price: DecimalLike;
  description: string;
  availability: string;
  estimatedTime: string | null;
  status: string; // ENVIADA | ACEPTADA | RECHAZADA (persistidos)
  rejectReason: string | null;
  expiresAt: Date | null;
  createdAt: Date;
}

/** VENCIDA es derivado: ENVIADA con expiresAt en el pasado (SPEC §4). */
export function deriveQuoteStatus(
  status: string,
  expiresAt: Date | null,
  now: Date = new Date()
): "ENVIADA" | "ACEPTADA" | "RECHAZADA" | "VENCIDA" {
  if (status === "ENVIADA" && expiresAt && expiresAt.getTime() < now.getTime()) return "VENCIDA";
  return status as "ENVIADA" | "ACEPTADA" | "RECHAZADA";
}

export function toQuoteDTO(q: QuoteInput, now: Date = new Date()) {
  return {
    id: q.id,
    price: toNumber(q.price),
    description: q.description,
    availability: q.availability,
    estimatedTime: q.estimatedTime,
    status: deriveQuoteStatus(q.status, q.expiresAt, now),
    rejectReason: q.rejectReason,
    expiresAt: q.expiresAt ? q.expiresAt.toISOString() : null,
    createdAt: q.createdAt.toISOString(),
  };
}

/** "Responde rápido": mediana de demora en cotizar < 24 h sobre las últimas cotizaciones. */
export function computeRespondsFast(
  pairs: Array<{ quoteCreatedAt: Date; requestCreatedAt: Date }>,
  minSamples = 3
): boolean {
  if (pairs.length < minSamples) return false;
  const delays = pairs
    .map((p) => p.quoteCreatedAt.getTime() - p.requestCreatedAt.getTime())
    .sort((a, b) => a - b);
  const mid = Math.floor(delays.length / 2);
  const median =
    delays.length % 2 === 0 ? (delays[mid - 1]! + delays[mid]!) / 2 : delays[mid]!;
  return median < 24 * 3_600_000;
}
