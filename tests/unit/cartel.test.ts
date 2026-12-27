import { describe, expect, it } from "vitest";
import { fitText, mainCategory, signLook, splitBusinessName, textWidth, type SignInput } from "@/lib/cartel";

const cat = (slug: string, name = slug) => ({ slug, name });
const pro = (overrides: Partial<SignInput> = {}): SignInput => ({
  slug: "electricidad-del-puerto",
  businessName: "Electricidad del Puerto",
  verified: true,
  categories: [cat("electricidad", "Electricidad"), cat("montajes", "Montajes")],
  phrase: "Tableros y puesta a tierra",
  ...overrides,
});

describe("splitBusinessName", () => {
  it.each([
    ["Electricidad Pérez", "Electricidad", "Pérez"],
    ["Electricidad del Puerto", "Electricidad", "del Puerto"],
    ["Techos de la Costa", "Techos", "de la Costa"],
    ["Gas y Agua Farías", "Gas y Agua", "Farías"],
    ["  Clima   Sur ", "Clima", "Sur"],
    ["Farías", "", "Farías"],
    ["", "", ""],
  ])("%s", (name, top, main) => {
    expect(splitBusinessName(name)).toEqual({ top, main });
  });
});

describe("fitText", () => {
  it("un nombre corto usa el tamaño máximo", () => {
    expect(fitText("Sur", 232, 64)).toEqual({ text: "Sur", size: 64 });
  });

  it("un nombre largo se achica hasta entrar", () => {
    const { text, size } = fitText("del Puerto", 232, 64);
    expect(text).toBe("del Puerto");
    expect(textWidth(text) * size).toBeLessThanOrEqual(233);
  });

  it("un nombre larguísimo se corta con puntos suspensivos y sigue entrando", () => {
    const { text, size } = fitText("Supercalifragilisticoespialidoso", 232, 64);
    expect(text.endsWith("…")).toBe(true);
    expect(size).toBeGreaterThanOrEqual(20);
    expect(textWidth(text) * size).toBeLessThanOrEqual(233);
  });
});

describe("mainCategory", () => {
  it("elige el oficio que nombra el negocio, aunque no sea el primero", () => {
    expect(mainCategory("Gas y Agua Farías", [cat("plomeria"), cat("gas")])?.slug).toBe("gas");
    expect(mainCategory("Plomería Ortega", [cat("gas"), cat("plomeria")])?.slug).toBe("plomeria");
  });

  it("si el nombre no dice el oficio, usa el primero", () => {
    expect(mainCategory("Los Hermanos", [cat("pintura"), cat("durlock")])?.slug).toBe("pintura");
    expect(mainCategory("Los Hermanos", [])).toBeUndefined();
  });
});

describe("signLook", () => {
  it("el mismo profesional tiene siempre el mismo cartel", () => {
    expect(signLook(pro())).toEqual(signLook(pro()));
  });

  it("sin frase propia arma una con el segundo oficio, o avisa que el presupuesto es gratis", () => {
    expect(signLook(pro({ phrase: null })).phrase).toBe("También montajes");
    expect(signLook(pro({ phrase: null, categories: [cat("gas", "Gas")] })).phrase).toBe("Presupuesto gratis");
  });

  it("si el segundo oficio tiene nombre largo, la frase usa solo la primera palabra", () => {
    const categories = [cat("electricidad", "Electricidad"), cat("montajes", "Montajes e instalaciones")];
    expect(signLook(pro({ phrase: null, categories })).phrase).toBe("También montajes");
  });

  it("un nombre de una palabra lleva el oficio arriba", () => {
    const look = signLook(pro({ businessName: "Voltio" }));
    expect([look.top, look.main]).toEqual(["Electricidad", "Voltio"]);
  });

  it("un oficio nuevo, sin dibujo propio, igual tiene cartel", () => {
    expect(signLook(pro({ businessName: "Vidrios Paz", categories: [cat("vidrieria")] })).tool).toBe("taladro");
  });
});
