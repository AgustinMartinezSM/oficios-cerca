// Lectura de importes escritos a mano (puro). En Argentina el punto separa miles:
// Number("85.000") da 85, así que los precios nunca pasan directo por Number().

export const MAX_PESOS = 99_999_999;

const PESOS = /^\$?\s*(\d{1,3}(?:\.\d{3})+|\d+)(?:,0{1,2})?$/;

/** "85000", "85.000", "$ 85.000" y "85.000,00" → 85000. Lo ambiguo ("85.5", "85,000") → null. */
export function parsePesos(raw: string): number | null {
  const match = PESOS.exec(raw.trim());
  return match ? Number(match[1]!.replaceAll(".", "")) : null;
}
