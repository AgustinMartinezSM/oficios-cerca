// Cálculo de ratings (puro). Contrato (SPEC §2.8):
// - ratingCount = 0 ⇒ la UI muestra "Nuevo" y NUNCA lee el promedio.
// - Almacenamiento con 2 decimales; display con 1 decimal (formatRating).

/** Promedio de ratings visibles. Lista vacía → null (nunca 0 ni NaN). */
export function computeAverage(ratings: number[]): number | null {
  if (ratings.length === 0) return null;
  const sum = ratings.reduce((acc, r) => acc + r, 0);
  return Math.round((sum / ratings.length) * 100) / 100;
}

/** Distribución 5→1 para las barras del perfil. */
export function ratingDistribution(ratings: number[]): Array<{ stars: number; count: number; pct: number }> {
  const total = ratings.length;
  return [5, 4, 3, 2, 1].map((stars) => {
    const count = ratings.filter((r) => r === stars).length;
    return { stars, count, pct: total === 0 ? 0 : Math.round((count / total) * 100) };
  });
}
