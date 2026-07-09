// Slugs para URLs públicas (puro).

export function slugify(text: string): string {
  const slug = text
    .toLowerCase()
    .normalize("NFD")
    // saca marcas diacríticas (tildes, diéresis; la ñ descompone a n + ̃)
    .replace(/[̀-ͯ]/g, "")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);
  return slug || "perfil";
}

/** Sufijo corto aleatorio para desambiguar slugs repetidos. */
export function shortSuffix(): string {
  return Math.random().toString(36).slice(2, 6);
}
