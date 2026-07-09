// Retorno tipado uniforme de TODAS las server actions (PLAN.md §2.3).
// Nunca se lanzan errores con detalles internos hacia el cliente.
export type ActionResult<T = void> =
  | { ok: true; data: T }
  | { ok: false; error: string; fieldErrors?: Record<string, string[]> };

export const GENERIC_ERROR = "Algo salió mal de nuestro lado. Probá de nuevo en un momento.";
