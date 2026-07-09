// Rutas canónicas por rol y sanitizado de redirects (anti open-redirect, amenaza A8).

export const HOME_BY_ROLE: Record<string, string> = {
  CLIENTE: "/cliente",
  PROFESIONAL: "/pro",
  ADMIN: "/admin",
};

/**
 * Acepta SOLO paths relativos internos ("/algo"): rechaza URLs absolutas,
 * "//evil.com" y "/\evil.com". Todo lo demás cae al fallback.
 */
export function safeCallbackPath(url: string | null | undefined, fallback = "/"): string {
  if (!url) return fallback;
  if (/^\/(?![/\\])/.test(url)) return url;
  return fallback;
}
