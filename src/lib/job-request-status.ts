// Máquina de estados de JobRequest (pura) — SPEC §4. Toda transición se valida
// server-side con esta tabla; la UI además oculta las acciones inválidas.
import type { JobRequestStatus } from "@/lib/constants";

export type Actor = "CLIENTE" | "PROFESIONAL" | "SISTEMA";

/** from → to → actores habilitados */
const TRANSITIONS: Record<string, Actor[]> = {
  // el sistema la mueve cuando el pro cotiza
  "ABIERTA>COTIZADA": ["SISTEMA"],
  // el cliente acepta la cotización
  "COTIZADA>ACEPTADA": ["CLIENTE"],
  // el cliente rechaza la cotización (o vence y el pro re-cotiza): vuelve a ABIERTA
  "COTIZADA>ABIERTA": ["SISTEMA"],
  // el pro empieza y termina el trabajo
  "ACEPTADA>EN_PROGRESO": ["PROFESIONAL"],
  "EN_PROGRESO>FINALIZADA": ["PROFESIONAL"],
  // el cliente (o un admin) cancela mientras no esté en progreso/finalizada
  "ABIERTA>CANCELADA": ["CLIENTE"],
  "COTIZADA>CANCELADA": ["CLIENTE"],
  "ACEPTADA>CANCELADA": ["CLIENTE"],
};

export function canTransition(from: JobRequestStatus, to: JobRequestStatus, actor: Actor): boolean {
  return TRANSITIONS[`${from}>${to}`]?.includes(actor) ?? false;
}

/** Estados en los que el cliente todavía puede cancelar. */
export const CANCELABLE_STATES: JobRequestStatus[] = ["ABIERTA", "COTIZADA", "ACEPTADA"];

/** Estados "activos" para las tabs de los dashboards. */
export const ACTIVE_STATES: JobRequestStatus[] = ["ABIERTA", "COTIZADA", "ACEPTADA", "EN_PROGRESO"];

/** ¿La mensajería está abierta? (SPEC: se bloquea solo con CANCELADA) */
export function conversationOpen(status: JobRequestStatus): boolean {
  return status !== "CANCELADA";
}

/** Tabs de listados de solicitudes (compartido UI/server). */
export type ListTab = "todas" | "activas" | "finalizadas" | "canceladas";

export function parseListTab(raw: string | string[] | undefined): ListTab {
  const value = Array.isArray(raw) ? raw[0] : raw;
  return value === "activas" || value === "finalizadas" || value === "canceladas" ? value : "todas";
}

/** Cuántos de los cuatro pasos (pedido, precio, trabajo, reseña) ya están. El precio, recién al aceptarlo. */
export function completedSteps(status: JobRequestStatus, reviewed: boolean): number {
  if (status === "ABIERTA" || status === "COTIZADA" || status === "CANCELADA") return 1;
  if (status === "FINALIZADA") return reviewed ? 4 : 3;
  return 2;
}
