import { z } from "zod";
import { parsePesos } from "@/lib/money";

const MAX_PESOS = 99_999_999;

/** Importe en pesos enteros, tal como lo escribe la persona ("85.000" o "85000"). */
export const pesosSchema = z.string("Ingresá un precio.").transform((raw, ctx) => {
  const value = parsePesos(raw);
  const message =
    value === null || value <= 0
      ? "Ingresá un precio válido, sin centavos. Ej.: 85.000"
      : value > MAX_PESOS
        ? "El precio supera el máximo permitido."
        : null;
  if (message !== null || value === null) {
    ctx.addIssue({ code: "custom", message: message ?? "" });
    return z.NEVER;
  }
  return value;
});
