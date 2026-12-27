import { describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { publicarResena } from "@/server/actions/reviews";
import { getPendingReviews } from "@/server/data/reviews";
import { getPublicProfile, getPublicReviews } from "@/server/data/professionals";
import { actuarComo, crearSolicitudDb, crearUsuario, esperarRedirect, fixtureMarketplace } from "./helpers";

function fd(jobRequestId: string, rating: string | null, comment = "Llegó en horario y quedó impecable.") {
  const form = new FormData();
  form.set("jobRequestId", jobRequestId);
  if (rating !== null) form.set("rating", rating);
  form.set("comment", comment);
  return form;
}

async function trabajoFinalizado(f: Awaited<ReturnType<typeof fixtureMarketplace>>, clientId = f.cliente.id) {
  return crearSolicitudDb({
    clientId,
    professionalId: f.pro.profile.id,
    categoryId: f.category.id,
    cityId: f.city.id,
    status: "FINALIZADA",
  });
}

describe("reseñas (módulo 10)", () => {
  it("el cliente publica, el perfil la muestra y deja de estar pendiente", async () => {
    const f = await fixtureMarketplace();
    const trabajo = await trabajoFinalizado(f);
    actuarComo({ id: f.cliente.id, role: "CLIENTE" });
    expect(await getPendingReviews(f.cliente.id)).toHaveLength(1);

    const destino = await esperarRedirect(publicarResena(null, fd(trabajo.id, "4")));
    expect(destino).toBe(`/cliente/solicitudes/${trabajo.id}?resena=1`);

    const perfil = await getPublicProfile("electro-pro");
    expect(perfil).toMatchObject({ ratingAvg: 4, ratingCount: 1 });
    const [resena] = await getPublicReviews("electro-pro");
    expect(resena).toMatchObject({ rating: 4, authorName: "Carla C." });
    expect(await getPendingReviews(f.cliente.id)).toHaveLength(0);
  });

  it("dos clientes a la vez: el promedio cuenta las dos", async () => {
    const f = await fixtureMarketplace();
    const otro = await crearUsuario({ email: "otro@test.local", name: "Omar Otro" });
    const a = await trabajoFinalizado(f);
    const b = await trabajoFinalizado(f, otro.id);

    // La sesión se lee al empezar cada action: se lanza la segunda sin esperar a la primera.
    actuarComo({ id: f.cliente.id, role: "CLIENTE" });
    const primera = esperarRedirect(publicarResena(null, fd(a.id, "5")));
    actuarComo({ id: otro.id, role: "CLIENTE" });
    const segunda = esperarRedirect(publicarResena(null, fd(b.id, "2")));
    await Promise.all([primera, segunda]);

    const perfil = await db.professionalProfile.findUniqueOrThrow({ where: { id: f.pro.profile.id } });
    expect(Number(perfil.ratingAvg)).toBe(3.5);
    expect(perfil.ratingCount).toBe(2);
  });

  it("una sola reseña por trabajo, aunque se envíe dos veces seguidas", async () => {
    const f = await fixtureMarketplace();
    const trabajo = await trabajoFinalizado(f);
    actuarComo({ id: f.cliente.id, role: "CLIENTE" });
    const resultados = await Promise.allSettled([
      publicarResena(null, fd(trabajo.id, "5")),
      publicarResena(null, fd(trabajo.id, "1")),
    ]);
    const rechazos = resultados.filter((r) => r.status === "fulfilled");
    expect(rechazos).toHaveLength(1);
    expect(rechazos[0]).toMatchObject({
      value: { ok: false, error: "Ya dejaste tu reseña de este trabajo." },
    });
    expect(await db.review.count()).toBe(1);
  });

  it("solo con el trabajo finalizado", async () => {
    const f = await fixtureMarketplace();
    actuarComo({ id: f.cliente.id, role: "CLIENTE" });
    for (const status of ["ABIERTA", "EN_PROGRESO", "CANCELADA"] as const) {
      const trabajo = await crearSolicitudDb({
        clientId: f.cliente.id,
        professionalId: f.pro.profile.id,
        categoryId: f.category.id,
        cityId: f.city.id,
        status,
      });
      expect((await publicarResena(null, fd(trabajo.id, "5"))).ok).toBe(false);
    }
    expect(await db.review.count()).toBe(0);
  });

  it("nadie reseña un trabajo ajeno, tampoco el profesional", async () => {
    const f = await fixtureMarketplace();
    const trabajo = await trabajoFinalizado(f);
    const intruso = await crearUsuario({ email: "intruso@test.local" });

    actuarComo({ id: intruso.id, role: "CLIENTE" });
    expect((await publicarResena(null, fd(trabajo.id, "1"))).ok).toBe(false);
    actuarComo({ id: f.pro.user.id, role: "PROFESIONAL" });
    expect((await publicarResena(null, fd(trabajo.id, "5"))).ok).toBe(false);
    expect(await db.review.count()).toBe(0);
  });

  it("pide estrellas válidas y un comentario con contenido, con el error en cada campo", async () => {
    const f = await fixtureMarketplace();
    const trabajo = await trabajoFinalizado(f);
    actuarComo({ id: f.cliente.id, role: "CLIENTE" });
    for (const rating of [null, "0", "6", "4.5", "cinco"]) {
      expect(await publicarResena(null, fd(trabajo.id, rating))).toMatchObject({
        ok: false,
        fieldErrors: { rating: ["Elegí de 1 a 5 estrellas."] },
      });
    }
    const corto = await publicarResena(null, fd(trabajo.id, "5", "  bien   "));
    expect(corto).toMatchObject({ ok: false, fieldErrors: { comment: expect.any(Array) } });
  });
});
