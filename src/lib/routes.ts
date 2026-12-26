// Rutas canónicas por rol y sanitizado de redirects (anti open-redirect, amenaza A8).

export const HOME_BY_ROLE: Record<string, string> = {
  CLIENTE: "/cliente",
  PROFESIONAL: "/pro",
  ADMIN: "/admin",
};

/**
 * Acepta SOLO paths relativos internos ("/algo"): rechaza URLs absolutas,
 * "//evil.com" y "/\evil.com" (y sus variantes con tabs o saltos de línea, que el navegador
 * descarta al leer la URL). Todo lo demás cae al fallback.
 */
export function safeCallbackPath(url: string | null | undefined, fallback = "/"): string {
  if (!url) return fallback;
  if (/^\/(?![/\\])\S*$/.test(url)) return url;
  return fallback;
}

/** Suma a un link de ingreso o registro el lugar al que hay que volver después. */
export function withCallback(path: string, callbackUrl: string): string {
  if (!callbackUrl) return path;
  return `${path}${path.includes("?") ? "&" : "?"}callbackUrl=${encodeURIComponent(callbackUrl)}`;
}

/** ¿La persona venía de pedirle presupuesto a un profesional? (para explicarle que no lo pierde) */
export function isQuoteRequestPath(callbackUrl: string): boolean {
  return callbackUrl.startsWith("/cliente/solicitudes/nueva");
}
