import { describe, expect, it } from "vitest";
import {
  canTransition,
  CANCELABLE_STATES,
  completedSteps,
  conversationOpen,
  type Actor,
} from "@/lib/job-request-status";
import type { JobRequestStatus } from "@/lib/constants";

const ALL: JobRequestStatus[] = ["ABIERTA", "COTIZADA", "ACEPTADA", "EN_PROGRESO", "FINALIZADA", "CANCELADA"];

describe("máquina de estados de JobRequest (SPEC §4)", () => {
  // Matriz COMPLETA de transiciones válidas: todo lo demás debe rechazarse.
  const valid: Array<[JobRequestStatus, JobRequestStatus, Actor]> = [
    ["ABIERTA", "COTIZADA", "SISTEMA"],
    ["COTIZADA", "ACEPTADA", "CLIENTE"],
    ["COTIZADA", "ABIERTA", "SISTEMA"],
    ["ACEPTADA", "EN_PROGRESO", "PROFESIONAL"],
    ["EN_PROGRESO", "FINALIZADA", "PROFESIONAL"],
    ["ABIERTA", "CANCELADA", "CLIENTE"],
    ["COTIZADA", "CANCELADA", "CLIENTE"],
    ["ACEPTADA", "CANCELADA", "CLIENTE"],
  ];

  it.each(valid)("%s → %s por %s: permitida", (from, to, actor) => {
    expect(canTransition(from, to, actor)).toBe(true);
  });

  it("TODA otra combinación (estado × estado × actor) está prohibida", () => {
    const actors: Actor[] = ["CLIENTE", "PROFESIONAL", "SISTEMA"];
    const validSet = new Set(valid.map(([f, t, a]) => `${f}>${t}>${a}`));
    let checked = 0;
    for (const from of ALL) {
      for (const to of ALL) {
        for (const actor of actors) {
          if (from === to) continue;
          if (validSet.has(`${from}>${to}>${actor}`)) continue;
          expect(canTransition(from, to, actor), `${from}→${to} por ${actor} debería estar prohibida`).toBe(false);
          checked++;
        }
      }
    }
    expect(checked).toBeGreaterThan(60); // sanity: la matriz negativa se recorrió entera
  });

  it("casos críticos: FINALIZADA y CANCELADA son terminales; el pro no acepta; el cliente no finaliza", () => {
    expect(canTransition("FINALIZADA", "ABIERTA", "SISTEMA")).toBe(false);
    expect(canTransition("CANCELADA", "ABIERTA", "CLIENTE")).toBe(false);
    expect(canTransition("COTIZADA", "ACEPTADA", "PROFESIONAL")).toBe(false);
    expect(canTransition("EN_PROGRESO", "FINALIZADA", "CLIENTE")).toBe(false);
    expect(canTransition("EN_PROGRESO", "CANCELADA", "CLIENTE")).toBe(false);
  });

  it("cancelable solo antes de EN_PROGRESO; la conversación se cierra solo con CANCELADA", () => {
    expect(CANCELABLE_STATES).toEqual(["ABIERTA", "COTIZADA", "ACEPTADA"]);
    expect(conversationOpen("FINALIZADA")).toBe(true);
    expect(conversationOpen("CANCELADA")).toBe(false);
  });
});

describe("completedSteps", () => {
  it("avanza con el pedido y termina con la reseña", () => {
    expect(completedSteps("ABIERTA", false)).toBe(1);
    expect(completedSteps("COTIZADA", false)).toBe(1);
    expect(completedSteps("ACEPTADA", false)).toBe(2);
    expect(completedSteps("EN_PROGRESO", false)).toBe(2);
    expect(completedSteps("FINALIZADA", false)).toBe(3);
    expect(completedSteps("FINALIZADA", true)).toBe(4);
  });
});
