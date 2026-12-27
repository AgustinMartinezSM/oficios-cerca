// Fuente ÚNICA de labels, colores e iconos por enum (BRAND.md §6) y microcopy compartido.
// La UI y el seed jamás inventan sus propios textos de estado: salen de acá.

export type JobRequestStatus =
  | "ABIERTA"
  | "COTIZADA"
  | "ACEPTADA"
  | "EN_PROGRESO"
  | "FINALIZADA"
  | "CANCELADA";

export type QuoteStatus = "ENVIADA" | "ACEPTADA" | "RECHAZADA";
export type VerificationStatus = "PENDIENTE" | "VERIFICADO" | "RECHAZADO";
export type Urgency = "NORMAL" | "URGENTE_24H";
export type TimeWindow = "MANANA" | "TARDE" | "NOCHE" | "FLEXIBLE";

interface StatusStyle {
  label: string;
  /** Cómo se lo decimos al cliente, si cambia */
  clientLabel?: string;
  /** Explicación en lenguaje humano, para detalle de solicitud (BRAND.md §10) */
  help: string;
  text: string;
  bg: string;
  icon: string; // nombre lucide
}

export const JOB_REQUEST_STATUS: Record<JobRequestStatus, StatusStyle> = {
  ABIERTA: {
    label: "Nuevo",
    clientLabel: "Esperando precio",
    help: "Tu pedido ya le llegó. Te avisamos cuando responda.",
    text: "text-info",
    bg: "bg-info-soft",
    icon: "mail-open",
  },
  COTIZADA: {
    label: "Con tu precio",
    clientLabel: "Te pasó precio",
    help: "Ya te pasó su precio. Miralo y decidí con tranquilidad.",
    text: "text-brand-700",
    bg: "bg-brand-50",
    icon: "file-text",
  },
  ACEPTADA: {
    label: "Aceptado",
    clientLabel: "Aceptado",
    help: "Aceptaste el presupuesto. Coordiná los detalles por mensajes.",
    text: "text-trust-700",
    bg: "bg-trust-50",
    icon: "handshake",
  },
  EN_PROGRESO: {
    label: "En progreso",
    clientLabel: "Trabajando",
    help: "El profesional está trabajando en tu pedido.",
    text: "text-warning",
    bg: "bg-warning-soft",
    icon: "hard-hat",
  },
  FINALIZADA: {
    label: "Terminado",
    clientLabel: "Terminado",
    help: "El trabajo terminó. Contanos cómo te fue con una reseña.",
    text: "text-trust-700",
    bg: "bg-trust-100",
    icon: "check-circle",
  },
  CANCELADA: {
    label: "Cancelado",
    clientLabel: "Cancelado",
    help: "Cancelaste este pedido y el profesional ya no lo ve.",
    text: "text-ink-500",
    bg: "bg-ink-100",
    icon: "x-circle",
  },
};

/** No es un estado guardado: CANCELADA porque el cliente eligió a otro del mismo pedido. */
export const NOT_CHOSEN_STATUS: StatusStyle = {
  label: "Eligió a otro",
  clientLabel: "Elegiste a otro",
  help: "Esta vez el cliente eligió otro presupuesto. No tenés que hacer nada.",
  text: "text-ink-600",
  bg: "bg-ink-100",
  icon: "x-circle",
};

export const QUOTE_STATUS: Record<QuoteStatus | "VENCIDA", StatusStyle> = {
  ENVIADA: {
    label: "Enviado",
    help: "El cliente está revisando tu presupuesto.",
    text: "text-info",
    bg: "bg-info-soft",
    icon: "send",
  },
  ACEPTADA: {
    label: "Aceptado",
    help: "El cliente aceptó tu presupuesto. Coordiná por mensajes.",
    text: "text-trust-700",
    bg: "bg-trust-50",
    icon: "check-circle",
  },
  RECHAZADA: {
    label: "Rechazado",
    help: "El cliente no aceptó este presupuesto. Podés enviar uno nuevo.",
    text: "text-danger",
    bg: "bg-danger-soft",
    icon: "x-circle",
  },
  // Derivado (status ENVIADA + expiresAt en el pasado), nunca persistido
  VENCIDA: {
    label: "Vencido",
    help: "El presupuesto venció. El profesional puede enviar uno actualizado.",
    text: "text-ink-500",
    bg: "bg-ink-100",
    icon: "clock",
  },
};

export const VERIFICATION_STATUS: Record<VerificationStatus, StatusStyle> = {
  PENDIENTE: {
    label: "En revisión",
    help: "Nuestro equipo está revisando tu verificación. Puede demorar unos días.",
    text: "text-warning",
    bg: "bg-warning-soft",
    icon: "clock",
  },
  VERIFICADO: {
    label: "Verificado",
    help: "Nuestro equipo revisó tus datos. Tu cartel lleva la chapita azul.",
    text: "text-trust-700",
    bg: "bg-trust-50",
    icon: "badge-check",
  },
  RECHAZADO: {
    label: "Rechazada",
    help: "Tu verificación fue rechazada. Revisá el motivo y volvé a enviarla.",
    text: "text-danger",
    bg: "bg-danger-soft",
    icon: "x-circle",
  },
};

export const URGENCY: Record<Urgency, { label: string; help: string }> = {
  NORMAL: { label: "Puede esperar unos días", help: "El profesional coordina el mejor momento con vos." },
  URGENTE_24H: { label: "Lo necesito dentro de 24 h", help: "Solo profesionales que atienden urgencias." },
};

export const TIME_WINDOW: Record<TimeWindow, string> = {
  MANANA: "Mañana (8 a 12)",
  TARDE: "Tarde (12 a 18)",
  NOCHE: "Noche (18 a 21)",
  FLEXIBLE: "Cualquier horario",
};

export const REPORT_REASON = {
  DATOS_FALSOS: "Datos falsos o engañosos",
  FRAUDE: "Estafa o intento de cobro raro",
  CONTENIDO_INAPROPIADO: "Insultos o contenido inapropiado",
  SPAM: "Publicidad o spam",
  OTRO: "Otra cosa",
} as const;

export const REPORT_STATUS = {
  ABIERTO: "Sin revisar",
  RESUELTO: "Resuelto",
  DESCARTADO: "Descartado",
} as const;

/** Lo que significa cada puntaje de una reseña (se lee al elegir las estrellas). */
export const RATING_LABELS: Record<number, string> = {
  1: "Muy malo",
  2: "Malo",
  3: "Regular",
  4: "Bueno",
  5: "Excelente",
};

export const SORT_OPTIONS = [
  { value: "relevancia", label: "Relevancia" },
  { value: "puntuacion", label: "Mejor puntuación" },
  { value: "cercania", label: "Más cerca" },
] as const;

export type SortOption = (typeof SORT_OPTIONS)[number]["value"];

// La regla de "cotización vencida" vive en deriveQuoteStatus (src/lib/dto.ts), que es
// la única fuente: duplicarla acá había quedado como código muerto y podía divergir.
