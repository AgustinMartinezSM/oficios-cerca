// Schemas de solicitudes de presupuesto. Strict: clientId/status/etc. NO existen acá.
import { z } from "zod";
import { pesosSchema } from "@/validators/money";

export const crearSolicitudSchema = z.strictObject({
  proSlug: z.string().min(1, "Elegí primero un profesional."),
  categorySlug: z.string("Elegí el oficio que necesitás.").min(1, "Elegí el oficio que necesitás."),
  title: z
    .string()
    .trim()
    .min(5, "Contanos en pocas palabras qué necesitás (mínimo 5 caracteres).")
    .max(80, "Máximo 80 caracteres; los detalles van abajo."),
  description: z
    .string()
    .trim()
    .min(20, "Contanos un poco más: mínimo 20 caracteres.")
    .max(1000, "Máximo 1000 caracteres."),
  citySlug: z.string("Elegí tu ciudad.").min(1, "Elegí tu ciudad."),
  approxAddress: z
    .string()
    .trim()
    .max(120, "Máximo 120 caracteres.")
    .optional()
    .transform((v) => (v ? v : null)),
  urgency: z.enum(["NORMAL", "URGENTE_24H"]),
  timeWindow: z.enum(["MANANA", "TARDE", "NOCHE", "FLEXIBLE"]),
  estimatedBudget: z
    .string()
    .trim()
    .optional()
    .transform((v) => v || undefined)
    .pipe(pesosSchema.optional())
    .transform((v) => v ?? null),
});

export const cancelarSolicitudSchema = z.strictObject({
  jobRequestId: z.string().min(1),
  cancelReason: z
    .string()
    .trim()
    .max(300)
    .optional()
    .transform((v) => (v ? v : null)),
});

export type CrearSolicitudInput = z.infer<typeof crearSolicitudSchema>;
