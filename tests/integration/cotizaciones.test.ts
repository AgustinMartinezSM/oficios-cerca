import { describe, expect, it } from "vitest";
import { db } from "@/server/db";
import {
  aceptarCotizacion,
  cambiarEstadoTrabajo,
  enviarCotizacion,
  rechazarCotizacion,
} from "@/server/actions/quotes";
import {
  actuarComo,
  crearProfesional,
  crearSolicitudDb,
  fixtureMarketplace,
} from "./helpers";

function fd(data: Record<string, string>) {
  const form = new FormData();
  for (const [k, v] of Object.entries(data)) form.set(k, v);
  return form;
}

const quoteBase = {
  price: "85000",
  description: "Incluye materiales y mano de obra.",
  availability: "El jueves a la mañana",
};

async function nuevaSolicitud(f: Awaited<ReturnType<typeof fixtureMarketplace>>) {
  return crearSolicitudDb({
    clientId: f.cliente.id,
    professionalId: f.pro.profile.id,
    categoryId: f.category.id,
    cityId: f.city.id,
  });
}

describe("enviarCotizacion (AC 6)", () => {
  it("el destinatario cotiza: quote ENVIADA con vencimiento + solicitud COTIZADA", async () => {
    const f = await fixtureMarketplace();
    const request = await nuevaSolicitud(f);
    actuarComo({ id: f.pro.user.id, role: "PROFESIONAL" });

    const result = await enviarCotizacion(null, fd({ jobRequestId: request.id, ...quoteBase }));
    expect(result.ok).toBe(true);

    const after = await db.jobRequest.findUniqueOrThrow({
      where: { id: request.id },
      include: { quotes: true },
    });
    expect(after.status).toBe("COTIZADA");
    expect(after.quotes).toHaveLength(1);
    expect(after.quotes[0]!.status).toBe("ENVIADA");
    expect(Number(after.quotes[0]!.price)).toBe(85000);
    expect(after.quotes[0]!.expiresAt!.getTime()).toBeGreaterThan(Date.now());
  });

  it("un pro que NO es el destinatario no puede cotizar (anti-IDOR)", async () => {
    const f = await fixtureMarketplace();
    const request = await nuevaSolicitud(f);
    const intruso = await crearProfesional({ email: "intruso@test.local", slug: "intruso" });
    actuarComo({ id: intruso.user.id, role: "PROFESIONAL" });

    const result = await enviarCotizacion(null, fd({ jobRequestId: request.id, ...quoteBase }));
    expect(result.ok).toBe(false);
    expect(await db.quote.count()).toBe(0);
  });

  it("con una cotización ENVIADA viva no se puede volver a cotizar", async () => {
    const f = await fixtureMarketplace();
    const request = await nuevaSolicitud(f);
    actuarComo({ id: f.pro.user.id, role: "PROFESIONAL" });

    await enviarCotizacion(null, fd({ jobRequestId: request.id, ...quoteBase }));
    const second = await enviarCotizacion(null, fd({ jobRequestId: request.id, ...quoteBase, price: "90000" }));
    expect(second.ok).toBe(false);
    if (!second.ok) expect(second.error).toContain("Ya enviaste una cotización");
    expect(await db.quote.count()).toBe(1);
  });
});

describe("ciclo rechazo → re-cotización (SPEC §2.5: sin callejones muertos)", () => {
  it("cliente rechaza → solicitud ABIERTA; el pro re-cotiza sobre la MISMA fila → COTIZADA", async () => {
    const f = await fixtureMarketplace();
    const request = await nuevaSolicitud(f);

    actuarComo({ id: f.pro.user.id, role: "PROFESIONAL" });
    await enviarCotizacion(null, fd({ jobRequestId: request.id, ...quoteBase }));
    const quote = await db.quote.findFirstOrThrow();

    actuarComo({ id: f.cliente.id, role: "CLIENTE" });
    const rechazo = await rechazarCotizacion(
      null,
      fd({ quoteId: quote.id, rejectReason: "Supera mi presupuesto" })
    );
    expect(rechazo.ok).toBe(true);

    let after = await db.jobRequest.findUniqueOrThrow({ where: { id: request.id }, include: { quotes: true } });
    expect(after.status).toBe("ABIERTA");
    expect(after.quotes[0]!.status).toBe("RECHAZADA");
    expect(after.quotes[0]!.rejectReason).toBe("Supera mi presupuesto");

    actuarComo({ id: f.pro.user.id, role: "PROFESIONAL" });
    const requote = await enviarCotizacion(
      null,
      fd({ jobRequestId: request.id, ...quoteBase, price: "70000" })
    );
    expect(requote.ok).toBe(true);

    after = await db.jobRequest.findUniqueOrThrow({ where: { id: request.id }, include: { quotes: true } });
    expect(after.status).toBe("COTIZADA");
    expect(after.quotes).toHaveLength(1); // misma fila, sin duplicar
    expect(after.quotes[0]!.status).toBe("ENVIADA");
    expect(Number(after.quotes[0]!.price)).toBe(70000);
    expect(after.quotes[0]!.rejectReason).toBeNull();
  });
});

describe("aceptarCotizacion (AC 8)", () => {
  it("transacción atómica: quote ACEPTADA + solicitud ACEPTADA; el doble click no rompe", async () => {
    const f = await fixtureMarketplace();
    const request = await nuevaSolicitud(f);
    actuarComo({ id: f.pro.user.id, role: "PROFESIONAL" });
    await enviarCotizacion(null, fd({ jobRequestId: request.id, ...quoteBase }));
    const quote = await db.quote.findFirstOrThrow();

    actuarComo({ id: f.cliente.id, role: "CLIENTE" });
    const first = await aceptarCotizacion(null, fd({ quoteId: quote.id }));
    expect(first.ok).toBe(true);

    const after = await db.jobRequest.findUniqueOrThrow({ where: { id: request.id }, include: { quotes: true } });
    expect(after.status).toBe("ACEPTADA");
    expect(after.quotes[0]!.status).toBe("ACEPTADA");

    const second = await aceptarCotizacion(null, fd({ quoteId: quote.id }));
    expect(second.ok).toBe(false); // idempotente: error claro, sin corromper estado
  });

  it("una cotización VENCIDA no se puede aceptar", async () => {
    const f = await fixtureMarketplace();
    const request = await crearSolicitudDb({
      clientId: f.cliente.id,
      professionalId: f.pro.profile.id,
      categoryId: f.category.id,
      cityId: f.city.id,
      status: "COTIZADA",
    });
    const quote = await db.quote.create({
      data: {
        jobRequestId: request.id,
        professionalId: f.pro.profile.id,
        price: 50000,
        description: "Vieja",
        availability: "Ayer",
        status: "ENVIADA",
        expiresAt: new Date(Date.now() - 86_400_000),
      },
    });
    actuarComo({ id: f.cliente.id, role: "CLIENTE" });
    const result = await aceptarCotizacion(null, fd({ quoteId: quote.id }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("venció");
  });

  it("solo el cliente dueño puede aceptar/rechazar", async () => {
    const f = await fixtureMarketplace();
    const request = await nuevaSolicitud(f);
    actuarComo({ id: f.pro.user.id, role: "PROFESIONAL" });
    await enviarCotizacion(null, fd({ jobRequestId: request.id, ...quoteBase }));
    const quote = await db.quote.findFirstOrThrow();

    const { user: otroUser } = await crearProfesional({ email: "x@test.local", slug: "x" });
    actuarComo({ id: otroUser.id, role: "PROFESIONAL" });
    expect((await aceptarCotizacion(null, fd({ quoteId: quote.id }))).ok).toBe(false);
    expect((await rechazarCotizacion(null, fd({ quoteId: quote.id }))).ok).toBe(false);
  });
});

describe("cambiarEstadoTrabajo", () => {
  async function hastaAceptada(f: Awaited<ReturnType<typeof fixtureMarketplace>>) {
    const request = await nuevaSolicitud(f);
    actuarComo({ id: f.pro.user.id, role: "PROFESIONAL" });
    await enviarCotizacion(null, fd({ jobRequestId: request.id, ...quoteBase }));
    const quote = await db.quote.findFirstOrThrow({ where: { jobRequestId: request.id } });
    actuarComo({ id: f.cliente.id, role: "CLIENTE" });
    await aceptarCotizacion(null, fd({ quoteId: quote.id }));
    actuarComo({ id: f.pro.user.id, role: "PROFESIONAL" });
    return request;
  }

  it("ACEPTADA → EN_PROGRESO → FINALIZADA por el destinatario con quote aceptada", async () => {
    const f = await fixtureMarketplace();
    const request = await hastaAceptada(f);

    expect((await cambiarEstadoTrabajo(null, fd({ jobRequestId: request.id, nuevoEstado: "EN_PROGRESO" }))).ok).toBe(true);
    expect((await cambiarEstadoTrabajo(null, fd({ jobRequestId: request.id, nuevoEstado: "FINALIZADA" }))).ok).toBe(true);

    const after = await db.jobRequest.findUniqueOrThrow({ where: { id: request.id } });
    expect(after.status).toBe("FINALIZADA");
  });

  it("no se puede saltar ACEPTADA → FINALIZADA", async () => {
    const f = await fixtureMarketplace();
    const request = await hastaAceptada(f);

    const salto = await cambiarEstadoTrabajo(null, fd({ jobRequestId: request.id, nuevoEstado: "FINALIZADA" }));
    expect(salto.ok).toBe(false);
    if (!salto.ok) expect(salto.error).toContain("no está permitido");
  });

  it("sin cotización ACEPTADA no se avanza, aunque la solicitud esté ACEPTADA", async () => {
    const f = await fixtureMarketplace();
    // Estado inconsistente a propósito: la solicitud está ACEPTADA (ACEPTADA→EN_PROGRESO
    // es una transición válida) pero la cotización sigue ENVIADA. Lo único que puede
    // frenar el cambio es el guard de "tengo una quote ACEPTADA", no la máquina de estados.
    const request = await crearSolicitudDb({
      clientId: f.cliente.id,
      professionalId: f.pro.profile.id,
      categoryId: f.category.id,
      cityId: f.city.id,
      status: "ACEPTADA",
    });
    await db.quote.create({
      data: {
        jobRequestId: request.id,
        professionalId: f.pro.profile.id,
        price: 85000,
        description: "Incluye materiales y mano de obra.",
        availability: "El jueves a la mañana",
        status: "ENVIADA",
        expiresAt: new Date(Date.now() + 7 * 86_400_000),
      },
    });
    actuarComo({ id: f.pro.user.id, role: "PROFESIONAL" });

    const result = await cambiarEstadoTrabajo(null, fd({ jobRequestId: request.id, nuevoEstado: "EN_PROGRESO" }));
    expect(result.ok).toBe(false);
    // mensaje del guard de ownership/quote, distinto al de la máquina de estados
    if (!result.ok) expect(result.error).toContain("No tenés permiso");

    const after = await db.jobRequest.findUniqueOrThrow({ where: { id: request.id } });
    expect(after.status).toBe("ACEPTADA");
  });
});
