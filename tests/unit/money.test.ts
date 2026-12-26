import { describe, expect, it } from "vitest";
import { parsePesos } from "@/lib/money";
import { crearSolicitudSchema } from "@/validators/job-request";
import { enviarCotizacionSchema } from "@/validators/quote";

describe("parsePesos", () => {
  it.each([
    ["85000", 85000],
    ["85.000", 85000],
    ["$ 85.000", 85000],
    ["$85.000,00", 85000],
    [" 1.250.000 ", 1250000],
    ["850", 850],
  ])("%s → %d", (raw, expected) => {
    expect(parsePesos(raw)).toBe(expected);
  });

  it.each(["", "85.5", "85.00", "85,000", "85.000,50", "1.25.000", "85 mil", "-500", "1e5"])(
    "no adivina con %j",
    (raw) => {
      expect(parsePesos(raw)).toBeNull();
    }
  );
});

describe("ciudad sin elegir", () => {
  it("explica qué falta en vez de un error técnico en inglés", () => {
    const result = crearSolicitudSchema.safeParse({ citySlug: null });
    const issue = result.error?.issues.find((i) => i.path[0] === "citySlug");
    expect(issue?.message).toBe("Elegí tu ciudad.");
  });
});

describe("precio en los formularios", () => {
  const cotizacion = {
    jobRequestId: "x",
    description: "Materiales y mano de obra.",
    availability: "El jueves",
  };
  const solicitud = {
    proSlug: "pro",
    categorySlug: "gas",
    title: "Calefón apagado",
    description: "El calefón se apaga solo a los pocos minutos.",
    citySlug: "rosario",
    urgency: "NORMAL",
    timeWindow: "FLEXIBLE",
  };

  it("una cotización de 85.000 vale 85000, no 85", () => {
    expect(enviarCotizacionSchema.parse({ ...cotizacion, price: "85.000" }).price).toBe(85000);
  });

  it.each(["", "0", "abc", "100.000.000", null])("rechaza el precio %j", (price) => {
    expect(enviarCotizacionSchema.safeParse({ ...cotizacion, price }).success).toBe(false);
  });

  it("el presupuesto estimado también lee los puntos y puede quedar vacío", () => {
    const leer = (estimatedBudget?: string) =>
      crearSolicitudSchema.parse({ ...solicitud, estimatedBudget }).estimatedBudget;
    expect(leer("120.000")).toBe(120000);
    expect(leer("")).toBeNull();
    expect(leer(undefined)).toBeNull();
    expect(crearSolicitudSchema.safeParse({ ...solicitud, estimatedBudget: "12.5" }).success).toBe(false);
  });
});
