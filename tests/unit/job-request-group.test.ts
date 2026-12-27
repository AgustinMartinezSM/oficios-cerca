import { describe, expect, it } from "vitest";
import { groupClientRequests, lowestPrice } from "@/lib/job-request-group";
import type { JobRequestCardDTO } from "@/types/dto";

function card(id: string, over: Partial<JobRequestCardDTO> = {}): JobRequestCardDTO {
  return {
    id,
    title: "Pedido",
    status: "ABIERTA",
    urgency: "NORMAL",
    categoryName: "Gas",
    cityName: "Mar del Plata",
    createdAt: "2026-01-01T00:00:00.000Z",
    counterpartName: id,
    counterpartAvatarUrl: null,
    quoteStatus: null,
    unreadMessages: 0,
    hasReview: false,
    estimatedBudget: null,
    groupId: null,
    notChosen: false,
    sign: null,
    quotePrice: null,
    ...over,
  };
}

const resumen = (cards: JobRequestCardDTO[]) =>
  groupClientRequests(cards).map((e) =>
    e.kind === "group" ? e.requests.map((r) => r.id).join("+") : e.request.id
  );

describe("groupClientRequests", () => {
  it("mientras compara, el pedido ocupa un solo lugar en la lista", () => {
    const g = { groupId: "g" };
    expect(resumen([card("a", g), card("x"), card("b", { ...g, status: "COTIZADA" }), card("c", g)])).toEqual([
      "a+b+c",
      "x",
    ]);
  });

  it("cuando elige, queda solo el elegido", () => {
    const cerrada = { groupId: "g", status: "CANCELADA" as const, notChosen: true };
    expect(resumen([card("a", cerrada), card("b", { groupId: "g", status: "ACEPTADA" }), card("c", cerrada)])).toEqual([
      "b",
    ]);
  });

  it("si canceló a los otros y queda uno abierto, se muestra como una solicitud común", () => {
    expect(resumen([card("a", { groupId: "g" }), card("b", { groupId: "g", status: "CANCELADA" })])).toEqual([
      "a",
      "b",
    ]);
  });
});

describe("lowestPrice", () => {
  it("marca el más bajo solo si hay con qué comparar", () => {
    expect(lowestPrice([90, 60, 80])).toBe(60);
    expect(lowestPrice([60])).toBeNull();
    expect(lowestPrice([60, 60])).toBeNull();
    expect(lowestPrice([])).toBeNull();
  });
});
