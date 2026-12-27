// Un mismo pedido a varios profesionales (puro): una solicitud por profesional, unidas por groupId.
import type { JobRequestCardDTO } from "@/types/dto";

export const MAX_PROS_PER_REQUEST = 3;

/** Lo que se cuenta en la solicitud y la cotización que se cierran porque el cliente eligió a otro. */
export const NOT_CHOSEN_REASON = "El cliente eligió otro presupuesto.";

export type ClientRequestEntry =
  | { kind: "single"; request: JobRequestCardDTO }
  | { kind: "group"; groupId: string; requests: JobRequestCardDTO[] };

const isOpen = (r: JobRequestCardDTO) => r.status === "ABIERTA" || r.status === "COTIZADA";

/**
 * Lista del cliente: mientras compara, el pedido es UNA entrada. Cuando elige, queda la del
 * profesional elegido; las que se cerraron por eso no se listan (se ven desde la comparación).
 */
export function groupClientRequests(requests: JobRequestCardDTO[]): ClientRequestEntry[] {
  const entries: ClientRequestEntry[] = [];
  const seen = new Set<string>();
  for (const request of requests) {
    if (request.notChosen) continue;
    const { groupId } = request;
    if (groupId && isOpen(request)) {
      if (seen.has(groupId)) continue;
      const siblings = requests.filter((r) => r.groupId === groupId && isOpen(r));
      if (siblings.length > 1) {
        seen.add(groupId);
        entries.push({ kind: "group", groupId, requests: siblings });
        continue;
      }
    }
    entries.push({ kind: "single", request });
  }
  return entries;
}

/** Precio más bajo entre los presupuestos que se pueden aceptar; null si no hay al menos dos distintos. */
export function lowestPrice(prices: number[]): number | null {
  return new Set(prices).size > 1 ? Math.min(...prices) : null;
}
