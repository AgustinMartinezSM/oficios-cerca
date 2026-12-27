import { describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { cancelarSolicitud, crearSolicitud } from "@/server/actions/job-requests";
import {
  getClientRequests,
  getProRequests,
  getRequestDetailForClient,
  getRequestDetailForPro,
} from "@/server/data/job-requests";
import {
  actuarComo,
  crearProfesional,
  crearSolicitudDb,
  crearUsuario,
  esperarRedirect,
  fixtureMarketplace,
} from "./helpers";

function fd(data: Record<string, string>) {
  const form = new FormData();
  for (const [k, v] of Object.entries(data)) form.set(k, v);
  return form;
}

const solicitudBase = {
  proSlug: "electro-pro",
  categorySlug: "electricidad",
  title: "Cambiar térmica que salta",
  description: "La térmica salta cada vez que prendo el horno eléctrico y la pava al mismo tiempo.",
  citySlug: "buenos-aires",
  urgency: "NORMAL",
  timeWindow: "FLEXIBLE",
};

describe("crearSolicitud (AC 5)", () => {
  it("el cliente crea una solicitud dirigida: clientId server-side, visible para ambos", async () => {
    const f = await fixtureMarketplace();
    actuarComo({ id: f.cliente.id, role: "CLIENTE", name: "Carla Cliente" });

    const destino = await esperarRedirect(
      crearSolicitud(null, fd({ ...solicitudBase, approxAddress: "Av. Siempreviva 742" }))
    );
    expect(destino).toMatch(/^\/cliente\/solicitudes\/.+creada=1$/);

    const request = await db.jobRequest.findFirstOrThrow();
    expect(request.clientId).toBe(f.cliente.id); // jamás del input
    expect(request.status).toBe("ABIERTA");

    const delCliente = await getClientRequests(f.cliente.id);
    expect(delCliente).toHaveLength(1);
    const delPro = await getProRequests(f.pro.profile.id, f.pro.user.id);
    expect(delPro).toHaveLength(1);
    expect(delPro[0]!.counterpartName).toBe("Carla Cliente");
  });

  it("un PROFESIONAL no puede crear solicitudes", async () => {
    const f = await fixtureMarketplace();
    actuarComo({ id: f.pro.user.id, role: "PROFESIONAL" });
    const result = await crearSolicitud(null, fd(solicitudBase));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("No tenés permiso");
  });

  it("dirigida a un pro NO listado (onboarding incompleto) → error claro", async () => {
    const f = await fixtureMarketplace();
    await crearProfesional({ email: "oculto@test.local", slug: "oculto", onboardingCompleted: false });
    actuarComo({ id: f.cliente.id, role: "CLIENTE" });
    const result = await crearSolicitud(null, fd({ ...solicitudBase, proSlug: "oculto" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("ya no está disponible");
  });
});

describe("crearSolicitud: zona de trabajo", () => {
  it("rechaza una ciudad donde el profesional no trabaja y no crea nada", async () => {
    const f = await fixtureMarketplace();
    await db.city.create({
      data: { name: "Salta", province: "Salta", slug: "salta", lat: -24.78, lng: -65.42 },
    });
    actuarComo({ id: f.cliente.id, role: "CLIENTE" });
    const result = await crearSolicitud(null, fd({ ...solicitudBase, citySlug: "salta" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.fieldErrors?.citySlug?.[0]).toContain("no trabaja en esa ciudad");
    expect(await db.jobRequest.count()).toBe(0);
  });
});

describe("visibilidad y anti-IDOR (AC 11/12)", () => {
  it("un cliente NO ve solicitudes de otro cliente (404 uniforme: null)", async () => {
    const f = await fixtureMarketplace();
    const otro = await crearUsuario({ email: "otro@test.local", role: "CLIENTE" });
    const request = await crearSolicitudDb({
      clientId: f.cliente.id,
      professionalId: f.pro.profile.id,
      categoryId: f.category.id,
      cityId: f.city.id,
    });
    expect(await getRequestDetailForClient(request.id, otro.id)).toBeNull();
    expect(await getRequestDetailForClient(request.id, f.cliente.id)).not.toBeNull();
  });

  it("un pro NO ve leads dirigidos a otro pro", async () => {
    const f = await fixtureMarketplace();
    const otroPro = await crearProfesional({ email: "pro2@test.local", slug: "pro2" });
    const request = await crearSolicitudDb({
      clientId: f.cliente.id,
      professionalId: f.pro.profile.id,
      categoryId: f.category.id,
      cityId: f.city.id,
      approxAddress: "Calle Privada 123",
    });
    expect(await getRequestDetailForPro(request.id, otroPro.profile.id)).toBeNull();

    // El destinatario SÍ la ve, incluida la dirección (único lugar permitido)
    const detail = await getRequestDetailForPro(request.id, f.pro.profile.id);
    expect(detail?.approxAddress).toBe("Calle Privada 123");
    expect(detail?.clientName).toBe("Carla Cliente");
  });
});

describe("cancelarSolicitud", () => {
  it("el dueño cancela una COTIZADA: solicitud CANCELADA + cotización viva RECHAZADA", async () => {
    const f = await fixtureMarketplace();
    const request = await crearSolicitudDb({
      clientId: f.cliente.id,
      professionalId: f.pro.profile.id,
      categoryId: f.category.id,
      cityId: f.city.id,
      status: "COTIZADA",
    });
    await db.quote.create({
      data: {
        jobRequestId: request.id,
        professionalId: f.pro.profile.id,
        price: 50000,
        description: "Presupuesto de prueba",
        availability: "Mañana",
        status: "ENVIADA",
      },
    });
    actuarComo({ id: f.cliente.id, role: "CLIENTE" });

    await esperarRedirect(
      cancelarSolicitud(null, fd({ jobRequestId: request.id, cancelReason: "Ya lo resolví" }))
    );

    const after = await db.jobRequest.findUniqueOrThrow({
      where: { id: request.id },
      include: { quotes: true },
    });
    expect(after.status).toBe("CANCELADA");
    expect(after.cancelReason).toBe("Ya lo resolví");
    expect(after.quotes[0]!.status).toBe("RECHAZADA");
    expect(after.quotes[0]!.rejectReason).toBe("Solicitud cancelada");
  });

  it("otro cliente NO puede cancelarla; EN_PROGRESO tampoco se cancela", async () => {
    const f = await fixtureMarketplace();
    const otro = await crearUsuario({ email: "otro2@test.local", role: "CLIENTE" });
    const request = await crearSolicitudDb({
      clientId: f.cliente.id,
      professionalId: f.pro.profile.id,
      categoryId: f.category.id,
      cityId: f.city.id,
    });

    actuarComo({ id: otro.id, role: "CLIENTE" });
    const ajena = await cancelarSolicitud(null, fd({ jobRequestId: request.id }));
    expect(ajena.ok).toBe(false);

    await db.jobRequest.update({ where: { id: request.id }, data: { status: "EN_PROGRESO" } });
    actuarComo({ id: f.cliente.id, role: "CLIENTE" });
    const enProgreso = await cancelarSolicitud(null, fd({ jobRequestId: request.id }));
    expect(enProgreso.ok).toBe(false);
    if (!enProgreso.ok) expect(enProgreso.error).toContain("ya no se puede cancelar");
  });
});
