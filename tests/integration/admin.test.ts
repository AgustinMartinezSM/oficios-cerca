import { describe, expect, it } from "vitest";
import { db } from "@/server/db";
import {
  ocultarResena,
  rechazarVerificacion,
  resolverReporte,
  restaurarResena,
  verificarProfesional,
} from "@/server/actions/admin";
import { crearReporte } from "@/server/actions/reports";
import { reenviarVerificacion } from "@/server/actions/professional-profile";
import {
  getAdminCounts,
  getAdminReviews,
  getReports,
  getUnansweredRequests,
  getVerifications,
  getWeekActivity,
} from "@/server/data/admin";
import { getPublicProfile, getPublicReviews } from "@/server/data/professionals";
import { actuarComo, crearSolicitudDb, crearUsuario, esperarRedirect, fixtureMarketplace } from "./helpers";

function fd(values: Record<string, string>) {
  const form = new FormData();
  for (const [k, v] of Object.entries(values)) form.set(k, v);
  return form;
}

async function escenario() {
  const f = await fixtureMarketplace();
  const admin = await crearUsuario({ email: "admin@test.local", role: "ADMIN", name: "Ana Admin" });
  const comoAdmin = () => actuarComo({ id: admin.id, role: "ADMIN" });
  const comoCliente = () => actuarComo({ id: f.cliente.id, role: "CLIENTE" });
  const comoPro = () => actuarComo({ id: f.pro.user.id, role: "PROFESIONAL" });
  const perfil = () => db.professionalProfile.findUniqueOrThrow({ where: { id: f.pro.profile.id } });

  const pedirVerificacion = () =>
    db.verificationRequest.create({ data: { professionalId: f.pro.profile.id, message: "Matrícula 123" } });
  const crearResena = async (rating: number) => {
    const trabajo = await crearSolicitudDb({
      clientId: f.cliente.id,
      professionalId: f.pro.profile.id,
      categoryId: f.category.id,
      cityId: f.city.id,
      status: "FINALIZADA",
    });
    const resena = await db.review.create({
      data: {
        jobRequestId: trabajo.id,
        authorId: f.cliente.id,
        professionalId: f.pro.profile.id,
        rating,
        comment: `Reseña de ${rating}`,
      },
    });
    const visibles = await db.review.findMany({ where: { status: "VISIBLE" }, select: { rating: true } });
    await db.professionalProfile.update({
      where: { id: f.pro.profile.id },
      data: {
        ratingCount: visibles.length,
        ratingAvg: visibles.reduce((a, r) => a + r.rating, 0) / visibles.length,
      },
    });
    return resena;
  };
  return { ...f, admin, comoAdmin, comoCliente, comoPro, perfil, pedirVerificacion, crearResena };
}

describe("panel del equipo (módulo 11)", () => {
  it("nadie más que el equipo puede usar las acciones", async () => {
    const e = await escenario();
    const pedido = await e.pedirVerificacion();
    const resena = await e.crearResena(5);
    const oculta = await e.crearResena(1);
    await db.review.update({ where: { id: oculta.id }, data: { status: "OCULTA" } });
    const reporte = await db.report.create({
      data: { reporterId: e.cliente.id, targetType: "RESENA", reviewId: resena.id, reason: "SPAM" },
    });

    for (const comoOtro of [e.comoCliente, e.comoPro, () => actuarComo(null)]) {
      comoOtro();
      const intentos = [
        await verificarProfesional(null, fd({ verificationId: pedido.id })),
        await rechazarVerificacion(null, fd({ verificationId: pedido.id, reviewNotes: "Porque sí, nomás" })),
        await ocultarResena(null, fd({ reviewId: resena.id, motivo: "Porque sí, nomás" })),
        await restaurarResena(null, fd({ reviewId: oculta.id })),
        await resolverReporte(
          null,
          fd({ reportId: reporte.id, decision: "DESCARTAR", resolutionNote: "Porque sí, nomás" })
        ),
      ];
      for (const r of intentos) expect(r.ok).toBe(false);
    }
    expect((await e.perfil()).verificationStatus).toBe("PENDIENTE");
    expect(await db.adminActionLog.count()).toBe(0);
    expect(await getAdminCounts()).toEqual({ verificaciones: 1, reportes: 1 });
  });

  it("verificar: aparece la insignia, sale de la cola y queda registrado", async () => {
    const e = await escenario();
    const pedido = await e.pedirVerificacion();
    e.comoAdmin();
    expect(await getVerifications("pendientes")).toHaveLength(1);
    expect(await esperarRedirect(verificarProfesional(null, fd({ verificationId: pedido.id })))).toContain(
      "hecho=verificado"
    );

    expect((await getPublicProfile("electro-pro"))?.verified).toBe(true);
    expect(await getVerifications("pendientes")).toHaveLength(0);
    expect(await getVerifications("historial")).toHaveLength(1);
    expect(await db.adminActionLog.findFirst()).toMatchObject({
      adminId: e.admin.id,
      action: "VERIFICAR_PROFESIONAL",
      entityId: e.pro.profile.id,
    });

    // Otra persona del equipo llega tarde: no pisa la decisión.
    const tarde = await rechazarVerificacion(
      null,
      fd({ verificationId: pedido.id, reviewNotes: "Le falta la matrícula" })
    );
    expect(tarde.ok).toBe(false);
    expect((await e.perfil()).verificationStatus).toBe("VERIFICADO");
  });

  it("rechazar exige motivo; el profesional puede volver a pedirla", async () => {
    const e = await escenario();
    const pedido = await e.pedirVerificacion();
    e.comoAdmin();
    expect(await rechazarVerificacion(null, fd({ verificationId: pedido.id, reviewNotes: "  " }))).toMatchObject({
      ok: false,
      fieldErrors: { reviewNotes: expect.any(Array) },
    });
    await esperarRedirect(
      rechazarVerificacion(null, fd({ verificationId: pedido.id, reviewNotes: "Falta la matrícula" }))
    );
    expect((await e.perfil()).verificationStatus).toBe("RECHAZADO");

    e.comoPro();
    expect((await reenviarVerificacion(null, fd({ message: "Ahora sí" }))).ok).toBe(true);
    expect(await getVerifications("pendientes")).toMatchObject([{ message: "Ahora sí" }]);
  });

  it("ocultar y volver a publicar una reseña recalcula el promedio", async () => {
    const e = await escenario();
    await e.crearResena(5);
    const mala = await e.crearResena(1);
    e.comoAdmin();

    await esperarRedirect(ocultarResena(null, fd({ reviewId: mala.id, motivo: "Tiene insultos" })));
    expect(await getPublicProfile("electro-pro")).toMatchObject({ ratingAvg: 5, ratingCount: 1 });
    expect(await getPublicReviews("electro-pro")).toHaveLength(1);
    expect(await getAdminReviews("ocultas")).toMatchObject([{ id: mala.id, hiddenReason: "Tiene insultos" }]);

    await esperarRedirect(restaurarResena(null, fd({ reviewId: mala.id })));
    expect(await getPublicProfile("electro-pro")).toMatchObject({ ratingAvg: 3, ratingCount: 2 });
  });

  it("si se oculta la única reseña, el perfil vuelve a ser Nuevo", async () => {
    const e = await escenario();
    const unica = await e.crearResena(1);
    e.comoAdmin();
    await esperarRedirect(ocultarResena(null, fd({ reviewId: unica.id, motivo: "Tiene insultos" })));
    expect(await getPublicProfile("electro-pro")).toMatchObject({ ratingAvg: null, ratingCount: 0 });
  });

  it("resolver ocultando la reseña cierra todos los reportes sobre ella", async () => {
    const e = await escenario();
    const resena = await e.crearResena(1);
    const otro = await crearUsuario({ email: "otro@test.local" });
    e.comoPro();
    expect(
      (await crearReporte(null, fd({ targetType: "RESENA", target: resena.id, reason: "CONTENIDO_INAPROPIADO" }))).ok
    ).toBe(true);
    actuarComo({ id: otro.id, role: "CLIENTE" });
    await crearReporte(null, fd({ targetType: "RESENA", target: resena.id, reason: "SPAM" }));

    e.comoAdmin();
    const [primero] = await getReports("abiertos");
    await esperarRedirect(
      resolverReporte(
        null,
        fd({ reportId: primero!.id, decision: "OCULTAR_RESENA", resolutionNote: "Tiene insultos" })
      )
    );
    expect(await getReports("abiertos")).toHaveLength(0);
    expect(await getReports("cerrados")).toHaveLength(2);
    expect(await getPublicReviews("electro-pro")).toHaveLength(0);
  });

  it("resolver quitando la insignia le deja el motivo al profesional", async () => {
    const e = await escenario();
    await db.professionalProfile.update({
      where: { id: e.pro.profile.id },
      data: { verificationStatus: "VERIFICADO" },
    });
    e.comoCliente();
    await crearReporte(null, fd({ targetType: "PROFESIONAL", target: "electro-pro", reason: "DATOS_FALSOS" }));

    e.comoAdmin();
    const [reporte] = await getReports("abiertos");
    await esperarRedirect(
      resolverReporte(
        null,
        fd({ reportId: reporte!.id, decision: "QUITAR_VERIFICACION", resolutionNote: "No mostró la matrícula" })
      )
    );
    expect((await e.perfil()).verificationStatus).toBe("RECHAZADO");
    expect(await getVerifications("historial")).toMatchObject([
      { status: "RECHAZADO", reviewNotes: "No mostró la matrícula" },
    ]);
  });

  it("si la decisión no se puede aplicar, el reporte sigue abierto", async () => {
    const e = await escenario();
    e.comoCliente();
    await crearReporte(null, fd({ targetType: "PROFESIONAL", target: "electro-pro", reason: "FRAUDE" }));
    e.comoAdmin();
    const [reporte] = await getReports("abiertos");
    for (const decision of ["QUITAR_VERIFICACION", "OCULTAR_RESENA"]) {
      const r = await resolverReporte(
        null,
        fd({ reportId: reporte!.id, decision, resolutionNote: "Nota de prueba" })
      );
      expect(r.ok).toBe(false);
    }
    expect(await getReports("abiertos")).toHaveLength(1);
    expect(await db.adminActionLog.count()).toBe(0);
  });

  it("la pantalla de hoy cuenta los pedidos sin presupuesto de más de dos días", async () => {
    const e = await escenario();
    const base = {
      clientId: e.cliente.id,
      professionalId: e.pro.profile.id,
      categoryId: e.category.id,
      cityId: e.city.id,
    };
    const viejo = await crearSolicitudDb({ ...base, title: "Pedido olvidado" });
    await db.jobRequest.update({
      where: { id: viejo.id },
      data: { createdAt: new Date(Date.now() - 3 * 86_400_000) },
    });
    await crearSolicitudDb({ ...base, title: "Pedido de hoy" });

    const sinRespuesta = await getUnansweredRequests();
    expect(sinRespuesta.total).toBe(1);
    expect(sinRespuesta.items).toMatchObject([{ title: "Pedido olvidado" }]);
    expect(await getWeekActivity()).toEqual({ pedidos: 2, presupuestos: 0, terminados: 0, resenas: 0 });
  });
});

describe("reportes de usuarios", () => {
  it("no se repite un aviso abierto ni se reporta lo propio", async () => {
    const e = await escenario();
    const resena = await e.crearResena(3);
    const perfil = { targetType: "PROFESIONAL", target: "electro-pro", reason: "SPAM" };
    const sobreResena = { targetType: "RESENA", target: resena.id, reason: "SPAM" };

    e.comoCliente();
    expect((await crearReporte(null, fd(perfil))).ok).toBe(true);
    expect((await crearReporte(null, fd(perfil))).ok).toBe(false);
    expect((await crearReporte(null, fd(sobreResena))).ok).toBe(false); // la escribió esta persona
    e.comoPro();
    expect((await crearReporte(null, fd(perfil))).ok).toBe(false); // es su perfil
    expect((await crearReporte(null, fd(sobreResena))).ok).toBe(true);
    expect(await db.report.count()).toBe(2);
  });

  it("pide motivo, y detalle cuando el motivo es otro; sin cuenta no se puede", async () => {
    const e = await escenario();
    const base = { targetType: "PROFESIONAL", target: "electro-pro" };
    e.comoCliente();
    expect(await crearReporte(null, fd(base))).toMatchObject({
      ok: false,
      fieldErrors: { reason: ["Elegí un motivo."] },
    });
    expect(await crearReporte(null, fd({ ...base, reason: "OTRO", detail: " " }))).toMatchObject({
      ok: false,
      fieldErrors: { detail: expect.any(Array) },
    });
    actuarComo(null);
    expect((await crearReporte(null, fd({ ...base, reason: "SPAM" }))).ok).toBe(false);
    expect(await db.report.count()).toBe(0);
  });

  it("una reseña oculta o un perfil sin publicar no se pueden reportar", async () => {
    const e = await escenario();
    const resena = await e.crearResena(1);
    await db.review.update({ where: { id: resena.id }, data: { status: "OCULTA" } });
    await db.professionalProfile.update({
      where: { id: e.pro.profile.id },
      data: { onboardingCompleted: false },
    });
    const otro = await crearUsuario({ email: "otro@test.local" });
    actuarComo({ id: otro.id, role: "CLIENTE" });
    expect((await crearReporte(null, fd({ targetType: "RESENA", target: resena.id, reason: "SPAM" }))).ok).toBe(false);
    expect(
      (await crearReporte(null, fd({ targetType: "PROFESIONAL", target: "electro-pro", reason: "SPAM" }))).ok
    ).toBe(false);
  });
});
