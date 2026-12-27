// Formateo compartido (puro, sin dependencias de servidor).

/** Precio en pesos argentinos: 85000 → "$ 85.000" */
export function formatMoney(value: number): string {
  return `$ ${new Intl.NumberFormat("es-AR", { maximumFractionDigits: 0 }).format(value)}`;
}

/** Rating para mostrar: 1 decimal ("4,8"). Con count 0 la UI muestra "Nuevo" y no llama acá. */
export function formatRating(avg: number): string {
  return (Math.round(avg * 10) / 10).toFixed(1).replace(".", ",");
}

/** Fecha relativa corta en español: "hoy", "ayer", "hace 5 días", "hace 3 semanas". */
export function formatRelativeDate(date: Date | string, now: Date = new Date()): string {
  const d = typeof date === "string" ? new Date(date) : date;
  const diffMs = now.getTime() - d.getTime();
  const days = Math.floor(diffMs / 86_400_000);
  if (days <= 0) return "hoy";
  if (days === 1) return "ayer";
  if (days < 7) return `hace ${days} días`;
  const weeks = Math.floor(days / 7);
  if (weeks === 1) return "hace 1 semana";
  if (weeks < 5) return `hace ${weeks} semanas`;
  const months = Math.floor(days / 30);
  if (months <= 1) return "hace 1 mes";
  if (months < 12) return `hace ${months} meses`;
  const years = Math.floor(days / 365);
  return years <= 1 ? "hace 1 año" : `hace ${years} años`;
}

/** Iniciales para avatar: "Carla Gómez" → "CG" */
export function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0]?.[0] ?? "?";
  const last = parts.length > 1 ? (parts[parts.length - 1]?.[0] ?? "") : "";
  return (first + last).toUpperCase();
}

/** Nombre semianonimizado para reseñas públicas: "María González" → "María G." */
export function semiAnonymousName(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0] ?? "Cliente";
  const lastInitial = parts.length > 1 ? ` ${parts[parts.length - 1]![0]}.` : "";
  return `${first}${lastInitial}`;
}

/** Color de fondo determinístico para avatares por iniciales (paleta BRAND). */
const AVATAR_BG = [
  "bg-brand-100 text-brand-800",
  "bg-trust-100 text-trust-700",
  "bg-ink-100 text-ink-600",
  "bg-warning-soft text-warning",
  "bg-info-soft text-info",
] as const;

export function avatarColor(seed: string): string {
  let h = 0;
  for (let i = 0; i < seed.length; i++) h = (h * 31 + seed.charCodeAt(i)) >>> 0;
  return AVATAR_BG[h % AVATAR_BG.length]!;
}
