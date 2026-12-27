// DTOs públicos: lo ÚNICO que las páginas pasan a los componentes.
// Jamás contienen email, passwordHash, teléfono oculto ni direcciones (SPEC §7).

import type { SignInput } from "@/lib/cartel";

export interface CategoryRefDTO {
  slug: string;
  name: string;
  icon: string | null;
}

export interface CityRefDTO {
  slug: string;
  name: string;
  province: string;
}

export interface ProfessionalCardDTO {
  slug: string;
  businessName: string;
  avatarUrl: string | null;
  verified: boolean;
  acceptsUrgent: boolean;
  categories: CategoryRefDTO[];
  cities: string[]; // nombres de ciudades atendidas
  /** null cuando ratingCount = 0 → la UI muestra "Nuevo" */
  ratingAvg: number | null;
  ratingCount: number;
  bioExcerpt: string | null;
  signPhrase: string | null;
}

/** Carteles de la portada: quién mostrar para cada oficio y ciudad (clave: homeSignKey). */
export interface HomeSignsDTO {
  pros: SignInput[];
  best: Record<string, { slug: string; isMain: boolean }>;
}

export interface PortfolioItemDTO {
  title: string;
  imageUrl: string;
  description: string | null;
}

export interface PublicReviewDTO {
  id: string;
  rating: number;
  comment: string;
  authorName: string; // semianonimizado ("María G.")
  createdAt: string; // ISO
}

// ---------- Solicitudes / cotizaciones ----------

export type JobRequestStatusValue =
  | "ABIERTA"
  | "COTIZADA"
  | "ACEPTADA"
  | "EN_PROGRESO"
  | "FINALIZADA"
  | "CANCELADA";

/** Estado de cotización para UI: incluye VENCIDA (derivado, nunca persistido). */
export type QuoteStatusValue = "ENVIADA" | "ACEPTADA" | "RECHAZADA" | "VENCIDA";

export interface QuoteDTO {
  id: string;
  price: number;
  description: string;
  availability: string;
  estimatedTime: string | null;
  status: QuoteStatusValue;
  rejectReason: string | null;
  expiresAt: string | null;
  createdAt: string;
}

export interface JobRequestCardDTO {
  id: string;
  title: string;
  status: JobRequestStatusValue;
  urgency: "NORMAL" | "URGENTE_24H";
  categoryName: string;
  cityName: string;
  createdAt: string;
  /** Nombre del otro participante (pro para el cliente; nombre del cliente para el pro) */
  counterpartName: string;
  counterpartAvatarUrl: string | null;
  /** Estado de la cotización asociada (para listas) o null si no hay */
  quoteStatus: QuoteStatusValue | null;
  unreadMessages: number;
  hasReview: boolean;
  estimatedBudget: number | null;
  /** Las solicitudes del mismo pedido a varios profesionales comparten este id */
  groupId: string | null;
  /** El cliente eligió a otro del mismo pedido */
  notChosen: boolean;
  /** Vista cliente: el cartel del profesional y el precio que pasó */
  sign: SignInput | null;
  quotePrice: number | null;
}

/** Un profesional al que se le puede mandar el mismo pedido, según oficio y ciudad. */
export interface AlternativeProDTO {
  slug: string;
  businessName: string;
  sign: SignInput;
  ratingAvg: number | null;
  ratingCount: number;
  categorySlugs: string[];
  citySlugs: string[];
}

/** Un pedido a varios profesionales, con la respuesta de cada uno. Solo para el cliente dueño. */
export interface ComparisonDTO {
  groupId: string;
  title: string;
  description: string;
  categoryName: string;
  cityName: string;
  createdAt: string;
  options: ComparisonOptionDTO[];
}

export interface ComparisonOptionDTO {
  requestId: string;
  status: JobRequestStatusValue;
  notChosen: boolean;
  professional: {
    slug: string;
    businessName: string;
    sign: SignInput;
    ratingAvg: number | null;
    ratingCount: number;
  };
  quote: QuoteDTO | null;
  unreadMessages: number;
}

export interface RequestReviewDTO {
  rating: number;
  comment: string;
  createdAt: string;
  hidden: boolean;
}

export interface PendingReviewDTO {
  requestId: string;
  title: string;
  professionalName: string;
  professionalAvatarUrl: string | null;
  finishedAt: string;
}

export interface JobRequestDetailDTO {
  id: string;
  title: string;
  description: string;
  status: JobRequestStatusValue;
  urgency: "NORMAL" | "URGENTE_24H";
  timeWindow: "MANANA" | "TARDE" | "NOCHE" | "FLEXIBLE";
  categoryName: string;
  cityName: string;
  estimatedBudget: number | null;
  cancelReason: string | null;
  createdAt: string;
  quote: QuoteDTO | null;
  groupId: string | null;
  notChosen: boolean;
  /** Cuántos otros profesionales siguen en carrera por el mismo pedido */
  otherPros: number;
  /** La reseña del trabajo, si el cliente ya la dejó */
  review: RequestReviewDTO | null;
  /** SOLO en la vista del profesional destinatario (y del dueño): jamás pública */
  approxAddress: string | null;
  /** Vista cliente: el profesional destino */
  professional: { slug: string; businessName: string; sign: SignInput } | null;
  /** Vista pro: nombre del cliente (solo name — jamás email/teléfono) */
  clientName: string | null;
}

// ---------- Mensajería ----------

export interface MessageDTO {
  id: string;
  body: string;
  mine: boolean;
  senderName: string;
  createdAt: string;
}

export interface ConversationViewDTO {
  messages: MessageDTO[];
  /** false = solicitud CANCELADA: solo lectura */
  open: boolean;
}

export interface ProfessionalProfileDTO {
  slug: string;
  businessName: string;
  avatarUrl: string | null;
  verified: boolean;
  acceptsUrgent: boolean;
  respondsFast: boolean;
  bio: string | null;
  signPhrase: string | null;
  yearsExperience: number;
  /** SOLO presente si el profesional eligió mostrarlo (phoneVisible) */
  phone: string | null;
  categories: CategoryRefDTO[];
  cities: string[];
  baseCity: string | null;
  ratingAvg: number | null;
  ratingCount: number;
  portfolio: PortfolioItemDTO[];
}
