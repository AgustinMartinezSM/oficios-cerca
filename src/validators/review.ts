// Schema de reseñas. Strict.
import { z } from "zod";

export const publicarResenaSchema = z.strictObject({
  jobRequestId: z.string().min(1),
  rating: z.coerce
    .number("Elegí de 1 a 5 estrellas.")
    .int("Elegí de 1 a 5 estrellas.")
    .min(1, "Elegí de 1 a 5 estrellas.")
    .max(5, "Elegí de 1 a 5 estrellas."),
  comment: z
    .string("Contá cómo te fue.")
    .trim()
    .min(10, "Contá un poco más (mínimo 10 caracteres).")
    .max(600, "Máximo 600 caracteres."),
});
