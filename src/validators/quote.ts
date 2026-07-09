// Schemas de cotizaciones. Strict.
import { z } from "zod";

export const enviarCotizacionSchema = z.strictObject({
  jobRequestId: z.string().min(1),
  price: z.coerce
    .number()
    .positive("Ingresá un precio válido, solo números.")
    .max(99_999_999, "El precio supera el máximo permitido."),
  description: z
    .string()
    .trim()
    .min(10, "Detallá qué incluye el precio (mínimo 10 caracteres).")
    .max(600, "Máximo 600 caracteres."),
  availability: z
    .string()
    .trim()
    .min(3, "Contale al cliente cuándo podés ir.")
    .max(120, "Máximo 120 caracteres."),
  estimatedTime: z
    .string()
    .trim()
    .max(60, "Máximo 60 caracteres.")
    .optional()
    .transform((v) => (v ? v : null)),
});

export const aceptarCotizacionSchema = z.strictObject({
  quoteId: z.string().min(1),
});

export const rechazarCotizacionSchema = z.strictObject({
  quoteId: z.string().min(1),
  rejectReason: z
    .string()
    .trim()
    .max(300)
    .optional()
    .transform((v) => (v ? v : null)),
});

export const cambiarEstadoTrabajoSchema = z.strictObject({
  jobRequestId: z.string().min(1),
  nuevoEstado: z.enum(["EN_PROGRESO", "FINALIZADA"]),
});
