import { z } from "zod";

export const enviarMensajeSchema = z.strictObject({
  jobRequestId: z.string().min(1),
  body: z
    .string()
    .trim()
    .min(1, "Escribí un mensaje antes de enviar.")
    .max(1000, "Máximo 1000 caracteres."),
});

export const marcarLeidosSchema = z.strictObject({
  jobRequestId: z.string().min(1),
});
