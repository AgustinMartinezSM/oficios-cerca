import { describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { cancelarGrupo, cancelarSolicitud, crearSolicitud } from "@/server/actions/job-requests";
import { aceptarCotizacion, enviarCotizacion } from "@/server/actions/quotes";
import { enviarMensaje } from "@/server/actions/messages";
import {
  getClientRequests,
  getComparison,
  getProRequests,
  getRequestDetailForClient,
  getRequestDetailForPro,
} from "@/server/data/job-requests";
import { getAlternatives } from "@/server/data/professionals";
import { groupClientRequests } from "@/lib/job-request-group";
import { actuarComo, crearProfesional, crearUsuario, esperarRedirect, fixtureMarketplace } from "./helpers";

type Pro = Awaited<ReturnType<typeof crearProfesional>>;

async function escenario() {
  const f = await fixtureMarketplace();
  const sumar = async (slug: string) => {
    const pro = await crearProfesional({ email: `${slug}@test.local`, slug });
    await db.professionalCategory.create({ data: { professionalId: pro.profile.id, categoryId: f.category.id } });
    await db.serviceArea.create({ data: { professionalId: pro.profile.id, cityId: f.city.id } });
    return pro;
  };
  const pros: [Pro, Pro, Pro] = [f.pro, await sumar("electro-dos"), await sumar("electro-tres")];
  const comoCliente = () => actuarComo({ id: f.cliente.id, role: "CLIENTE", name: "Carla Cliente" });
  const comoPro = (p: Pro) => actuarComo({ id: p.user.id, role: "PROFESIONAL" });
  return { ...f, pros, sumar, comoCliente, comoPro };
}
type Escenario = Awaited<ReturnType<typeof escenario>>;

function pedido(otros: string[], over: Record<string, string> = {}) {
  const form = new FormData();
  const base = {
    proSlug: "electro-pro",
    categorySlug: "electricidad",
    title: "Cambiar térmica que salta",
    description: "La térmica salta cada vez que prendo el horno y la pava al mismo tiempo.",
    citySlug: "buenos-aires",
    approxAddress: "Av. Siempreviva 742",
    urgency: "NORMAL",
    timeWindow: "FLEXIBLE",
    ...over,
  };
  for (const [k, v] of Object.entries(base)) form.set(k, v);
  for (const slug of otros) form.append("otherProSlugs", slug);
  return form;
}

function fd(values: Record<string, string>) {
  const form = new FormData();
  for (const [k, v] of Object.entries(values)) form.set(k, v);
  return form;
}

async function pedirATres(e: Escenario): Promise<string> {
  e.comoCliente();
  const destino = await esperarRedirect(crearSolicitud(null, pedido(["electro-dos", "electro-tres"])));
  return destino.match(/comparar\/([^?]+)\?creada=1$/)![1]!;
}

const solicitudDe = (p: Pro) => db.jobRequest.findFirstOrThrow({ where: { professionalId: p.profile.id } });

async function cotizar(e: Escenario, p: Pro, price: string) {
  e.comoPro(p);
  return enviarCotizacion(
    null,
    fd({
      jobRequestId: (await solicitudDe(p)).id,
      price,
      description: "Materiales y mano de obra incluidos.",
      availability: "El jueves",
    })
  );
}

async function aceptar(e: Escenario, p: Pro) {
  const quote = await db.quote.findFirstOrThrow({ where: { professionalId: p.profile.id } });
  e.comoCliente();
  return aceptarCotizacion(null, fd({ quoteId: quote.id }));
}

describe("un pedido a varios profesionales", () => {
  it("crea una solicitud para cada uno y la lista del cliente muestra un solo pedido", async () => {
    const e = await escenario();
    const grupo = await pedirATres(e);

    const comparacion = await getComparison(grupo, e.cliente.id);
    expect(comparacion?.options).toHaveLength(3);
    for (const p of e.pros) expect(await getProRequests(p.profile.id, p.user.id)).toHaveLength(1);
    expect(groupClientRequests(await getClientRequests(e.cliente.id))).toMatchObject([
      { kind: "group", groupId: grupo },
    ]);
  });

  it("pedirle a uno solo sigue igual que antes", async () => {
    const e = await escenario();
    e.comoCliente();
    expect(await esperarRedirect(crearSolicitud(null, pedido([])))).not.toContain("comparar");
    expect((await db.jobRequest.findFirstOrThrow()).groupId).toBeNull();
  });

  it("no acepta más de tres, ni a quien no hace ese oficio en esa ciudad, ni crea pedidos a medias", async () => {
    const e = await escenario();
    await e.sumar("electro-cuatro");
    await crearProfesional({ email: "ajeno@test.local", slug: "ajeno" }); // sin oficio ni zona
    e.comoCliente();
    for (const otros of [["electro-dos", "electro-tres", "electro-cuatro"], ["electro-dos", "ajeno"], ["no-existe"]]) {
      expect(await crearSolicitud(null, pedido(otros))).toMatchObject({
        ok: false,
        fieldErrors: { otherProSlugs: expect.any(Array) },
      });
    }
    expect(await db.jobRequest.count()).toBe(0);
  });

  it("repetir al mismo profesional no le manda el pedido dos veces", async () => {
    const e = await escenario();
    e.comoCliente();
    await esperarRedirect(crearSolicitud(null, pedido(["electro-pro", "electro-dos", "electro-dos"])));
    expect(await db.jobRequest.count()).toBe(2);
  });

  it("la comparación es solo del cliente dueño, y ningún profesional ve la solicitud de otro", async () => {
    const e = await escenario();
    const grupo = await pedirATres(e);
    const otro = await crearUsuario({ email: "otro@test.local" });
    expect(await getComparison(grupo, otro.id)).toBeNull();
    expect(await getComparison(grupo, e.pros[1].user.id)).toBeNull();

    const deDos = await solicitudDe(e.pros[1]);
    expect(await getRequestDetailForPro(deDos.id, e.pros[0].profile.id)).toBeNull();
    expect((await getRequestDetailForPro(deDos.id, e.pros[1].profile.id))?.otherPros).toBe(2);
  });

  it("sugiere solo a quienes comparten oficio y ciudad, y nunca al mismo", async () => {
    await escenario();
    await crearProfesional({ email: "ajeno@test.local", slug: "ajeno" });
    const slugs = (await getAlternatives("electro-pro", ["electricidad"], ["buenos-aires"])).map((p) => p.slug);
    expect(slugs.sort()).toEqual(["electro-dos", "electro-tres"]);
    expect(await getAlternatives("electro-pro", ["electricidad"], ["salta"])).toEqual([]);
  });
});

describe("elegir un presupuesto", () => {
  it("cierra a los demás, hayan respondido o no, y se los muestra como no elegidos", async () => {
    const e = await escenario();
    const grupo = await pedirATres(e);
    await cotizar(e, e.pros[0], "85.000");
    await cotizar(e, e.pros[1], "62.000");
    expect((await aceptar(e, e.pros[1])).ok).toBe(true);

    expect((await solicitudDe(e.pros[1])).status).toBe("ACEPTADA");
    for (const p of [e.pros[0], e.pros[2]]) {
      expect(await solicitudDe(p)).toMatchObject({ status: "CANCELADA", notChosen: true });
      expect(await getProRequests(p.profile.id, p.user.id)).toMatchObject([{ notChosen: true }]);
      const detalle = await getRequestDetailForPro((await solicitudDe(p)).id, p.profile.id);
      expect(detalle).toMatchObject({ notChosen: true, approxAddress: null });
    }
    expect(await db.quote.findFirst({ where: { professionalId: e.pros[0].profile.id } })).toMatchObject({
      status: "RECHAZADA",
      rejectReason: "El cliente eligió otro presupuesto.",
    });
    expect(groupClientRequests(await getClientRequests(e.cliente.id))).toHaveLength(1);
    expect((await getComparison(grupo, e.cliente.id))?.options).toHaveLength(3);
  });

  it("los no elegidos ya no pueden cotizar ni escribir", async () => {
    const e = await escenario();
    await pedirATres(e);
    await cotizar(e, e.pros[0], "85.000");
    await aceptar(e, e.pros[0]);
    expect((await cotizar(e, e.pros[2], "10.000")).ok).toBe(false);
    const cerrada = await solicitudDe(e.pros[2]);
    expect((await enviarMensaje(null, fd({ jobRequestId: cerrada.id, body: "¿Y si te hago precio?" }))).ok).toBe(false);
  });

  it("aceptar dos a la vez deja un solo elegido", async () => {
    const e = await escenario();
    await pedirATres(e);
    await cotizar(e, e.pros[0], "85.000");
    await cotizar(e, e.pros[1], "62.000");
    const resultados = await Promise.all([aceptar(e, e.pros[0]), aceptar(e, e.pros[1])]);
    expect(resultados.filter((r) => r.ok)).toHaveLength(1);
    expect(await db.jobRequest.count({ where: { status: "ACEPTADA" } })).toBe(1);
    expect(await db.quote.count({ where: { status: "ACEPTADA" } })).toBe(1);
  });

  it("si uno cotiza justo cuando el cliente elige a otro, el pedido no se reabre", async () => {
    const e = await escenario();
    await pedirATres(e);
    await cotizar(e, e.pros[0], "85.000");
    const aceptado = aceptar(e, e.pros[0]);
    await Promise.all([aceptado, cotizar(e, e.pros[2], "50.000")]);
    expect((await aceptado).ok).toBe(true);
    expect((await solicitudDe(e.pros[2])).status).toBe("CANCELADA");
    expect(await db.quote.count({ where: { status: "ENVIADA" } })).toBe(0);
  });
});

describe("cancelar un pedido a varios", () => {
  it("cancela todas de una vez y desaparecen de los paneles", async () => {
    const e = await escenario();
    const grupo = await pedirATres(e);
    await cotizar(e, e.pros[0], "85.000");

    const otro = await crearUsuario({ email: "otro@test.local" });
    actuarComo({ id: otro.id, role: "CLIENTE" });
    expect((await cancelarGrupo(null, fd({ groupId: grupo }))).ok).toBe(false);

    e.comoCliente();
    await esperarRedirect(cancelarGrupo(null, fd({ groupId: grupo, cancelReason: "Ya lo resolví" })));
    expect(await db.jobRequest.count({ where: { status: "CANCELADA", notChosen: false } })).toBe(3);
    expect(await db.quote.count({ where: { status: "ENVIADA" } })).toBe(0);
    expect(await getProRequests(e.pros[0].profile.id, e.pros[0].user.id)).toHaveLength(0);
    expect((await cancelarGrupo(null, fd({ groupId: grupo }))).ok).toBe(false);
  });

  it("cancelar uno solo deja a los otros en carrera", async () => {
    const e = await escenario();
    await pedirATres(e);
    const primera = await solicitudDe(e.pros[0]);
    e.comoCliente();
    await esperarRedirect(cancelarSolicitud(null, fd({ jobRequestId: primera.id })));
    const segunda = await solicitudDe(e.pros[1]);
    expect(segunda.status).toBe("ABIERTA");
    expect((await getRequestDetailForClient(segunda.id, e.cliente.id))?.otherPros).toBe(1);
  });
});
