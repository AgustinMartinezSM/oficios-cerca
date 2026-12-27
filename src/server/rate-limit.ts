import "server-only";
import { headers } from "next/headers";
import { isDemo } from "@/lib/demo";

/**
 * Rate limit en memoria con ventana deslizante (amenaza A7).
 * Limitación conocida y aceptada en MVP: se resetea al reiniciar el proceso y
 * no sirve multi-instancia. Post-MVP: tabla en Postgres o Redis.
 */
const buckets = new Map<string, number[]>();

const LIMITS = {
  login: { max: 5, windowMs: 15 * 60_000 }, // 5 / 15 min por IP+email
  "login-ip": { max: 20, windowMs: 15 * 60_000 },
  registro: { max: 5, windowMs: 60 * 60_000 }, // 5 / hora por IP
  demo: { max: 40, windowMs: 15 * 60_000 }, // ingresos a la demo por IP
  escritura: { max: 30, windowMs: 60 * 60_000 }, // solicitudes/mensajes por usuario
} as const;

export type RateLimitKind = keyof typeof LIMITS;

export function checkRateLimit(kind: RateLimitKind, key: string): boolean {
  const { max: base, windowMs } = LIMITS[kind];
  // En la demo, todas las visitas comparten las mismas cuentas.
  const max = kind === "escritura" && isDemo() ? base * 10 : base;
  const now = Date.now();
  const bucket = (buckets.get(`${kind}:${key}`) ?? []).filter((t) => now - t < windowMs);
  if (bucket.length >= max) {
    buckets.set(`${kind}:${key}`, bucket);
    return false;
  }
  bucket.push(now);
  buckets.set(`${kind}:${key}`, bucket);
  return true;
}

/** IP del request (primer hop de x-forwarded-for) — "local" en dev. */
export async function getClientIp(): Promise<string> {
  const h = await headers();
  const fwd = h.get("x-forwarded-for");
  return fwd?.split(",")[0]?.trim() || "local";
}

export const RATE_LIMIT_MESSAGE =
  "Hiciste demasiados intentos seguidos. Esperá unos minutos y probá de nuevo.";

/** Solo para tests: vaciar los buckets. */
export function _resetRateLimits() {
  buckets.clear();
}
