// Schema de reportes (los hace cualquier usuario con cuenta). Strict.
import { z } from "zod";
import { REPORT_REASON } from "@/lib/constants";

const REASONS = Object.keys(REPORT_REASON) as [keyof typeof REPORT_REASON];

export const crearReporteSchema = z
  .strictObject({
    targetType: z.enum(["PROFESIONAL", "RESENA"]),
    /** slug del perfil o id de la reseña, según targetType */
    target: z.string().min(1),
    reason: z.enum(REASONS, "Elegí un motivo."),
    detail: z
      .string()
      .trim()
      .max(500, "Máximo 500 caracteres.")
      .transform((v) => (v ? v : null)),
  })
  .refine((v) => v.reason !== "OTRO" || v.detail !== null, {
    path: ["detail"],
    message: "Contanos qué pasó, así lo podemos revisar.",
  });
