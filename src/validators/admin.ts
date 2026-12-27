// Schemas de las acciones del equipo. Strict.
import { z } from "zod";

const motivo = (vacio: string) =>
  z.string(vacio).trim().min(5, vacio).max(500, "Máximo 500 caracteres.");

export const verificarSchema = z.strictObject({ verificationId: z.string().min(1) });

export const rechazarVerificacionSchema = z.strictObject({
  verificationId: z.string().min(1),
  reviewNotes: motivo("Explicale qué le falta para poder verificarse."),
});

export const ocultarResenaSchema = z.strictObject({
  reviewId: z.string().min(1),
  motivo: motivo("Anotá por qué la ocultás."),
});

export const restaurarResenaSchema = z.strictObject({ reviewId: z.string().min(1) });

export const resolverReporteSchema = z.strictObject({
  reportId: z.string().min(1),
  decision: z.enum(["OCULTAR_RESENA", "QUITAR_VERIFICACION", "SIN_CAMBIOS", "DESCARTAR"], "Elegí qué hacer."),
  resolutionNote: motivo("Anotá por qué lo decidiste."),
});
