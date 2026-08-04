import { describe, expect, it } from "vitest";
import { db } from "@/server/db";
import { enviarMensaje, marcarMensajesLeidos } from "@/server/actions/messages";
import { getConversationForParticipant } from "@/server/data/messages";
import {
  actuarComo,
  crearProfesional,
  crearSolicitudDb,
  crearUsuario,
  fixtureMarketplace,
} from "./helpers";

function fd(data: Record<string, string>) {
  const form = new FormData();
  for (const [k, v] of Object.entries(data)) form.set(k, v);
  return form;
}

describe("mensajería (AC 7 — solo participantes)", () => {
  it("cliente y pro intercambian mensajes; la conversación se crea con el primero (lazy)", async () => {
    const f = await fixtureMarketplace();
    const request = await crearSolicitudDb({
      clientId: f.cliente.id,
      professionalId: f.pro.profile.id,
      categoryId: f.category.id,
      cityId: f.city.id,
    });
    expect(await db.conversation.count()).toBe(0);

    actuarComo({ id: f.cliente.id, role: "CLIENTE" });
    const send1 = await enviarMensaje(null, fd({ jobRequestId: request.id, body: "Hola, ¿podés venir el jueves?" }));
    expect(send1.ok).toBe(true);
    expect(await db.conversation.count()).toBe(1);

    actuarComo({ id: f.pro.user.id, role: "PROFESIONAL" });
    const send2 = await enviarMensaje(null, fd({ jobRequestId: request.id, body: "Sí, a la mañana estoy libre." }));
    expect(send2.ok).toBe(true);

    const view = await getConversationForParticipant(request.id, f.cliente.id);
    expect(view!.messages).toHaveLength(2);
    expect(view!.messages[0]!.mine).toBe(true); // el del cliente
    expect(view!.messages[1]!.mine).toBe(false);
    expect(view!.open).toBe(true);
  });

  it("un tercero NO puede leer ni escribir (cliente ajeno y pro ajeno)", async () => {
    const f = await fixtureMarketplace();
    const request = await crearSolicitudDb({
      clientId: f.cliente.id,
      professionalId: f.pro.profile.id,
      categoryId: f.category.id,
      cityId: f.city.id,
    });
    const intrusoCliente = await crearUsuario({ email: "intruso@test.local", role: "CLIENTE" });
    const intrusoPro = await crearProfesional({ email: "intrusop@test.local", slug: "intruso-pro" });

    // leer
    expect(await getConversationForParticipant(request.id, intrusoCliente.id)).toBeNull();
    expect(await getConversationForParticipant(request.id, intrusoPro.user.id)).toBeNull();

    // escribir
    actuarComo({ id: intrusoCliente.id, role: "CLIENTE" });
    const write = await enviarMensaje(null, fd({ jobRequestId: request.id, body: "hola" }));
    expect(write.ok).toBe(false);
    expect(await db.message.count()).toBe(0);
  });

  it("con la solicitud CANCELADA no se puede escribir (la lectura sigue permitida)", async () => {
    const f = await fixtureMarketplace();
    const request = await crearSolicitudDb({
      clientId: f.cliente.id,
      professionalId: f.pro.profile.id,
      categoryId: f.category.id,
      cityId: f.city.id,
      status: "CANCELADA",
    });
    actuarComo({ id: f.cliente.id, role: "CLIENTE" });
    const result = await enviarMensaje(null, fd({ jobRequestId: request.id, body: "¿sigue en pie?" }));
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.error).toContain("cerrada");

    const view = await getConversationForParticipant(request.id, f.cliente.id);
    expect(view).not.toBeNull();
    expect(view!.open).toBe(false);
  });

  it("marcarMensajesLeidos: solo los mensajes del OTRO participante", async () => {
    const f = await fixtureMarketplace();
    const request = await crearSolicitudDb({
      clientId: f.cliente.id,
      professionalId: f.pro.profile.id,
      categoryId: f.category.id,
      cityId: f.city.id,
    });

    actuarComo({ id: f.cliente.id, role: "CLIENTE" });
    await enviarMensaje(null, fd({ jobRequestId: request.id, body: "Mensaje del cliente" }));
    actuarComo({ id: f.pro.user.id, role: "PROFESIONAL" });
    await enviarMensaje(null, fd({ jobRequestId: request.id, body: "Respuesta del pro" }));

    // El cliente abre el hilo: se marca leído SOLO el mensaje del pro
    actuarComo({ id: f.cliente.id, role: "CLIENTE" });
    await marcarMensajesLeidos(fd({ jobRequestId: request.id }));

    const messages = await db.message.findMany({ orderBy: { createdAt: "asc" } });
    expect(messages[0]!.readAt).toBeNull(); // el propio del cliente: lo marca el pro al abrir
    expect(messages[1]!.readAt).not.toBeNull();

    // Un intruso no marca nada (silencioso)
    const intruso = await crearUsuario({ email: "x@test.local", role: "CLIENTE" });
    actuarComo({ id: intruso.id, role: "CLIENTE" });
    await marcarMensajesLeidos(fd({ jobRequestId: request.id }));
    const after = await db.message.findMany({ orderBy: { createdAt: "asc" } });
    expect(after[0]!.readAt).toBeNull();
  });

  it("mensaje vacío o demasiado largo → error de validación", async () => {
    const f = await fixtureMarketplace();
    const request = await crearSolicitudDb({
      clientId: f.cliente.id,
      professionalId: f.pro.profile.id,
      categoryId: f.category.id,
      cityId: f.city.id,
    });
    actuarComo({ id: f.cliente.id, role: "CLIENTE" });
    expect((await enviarMensaje(null, fd({ jobRequestId: request.id, body: "   " }))).ok).toBe(false);
    expect((await enviarMensaje(null, fd({ jobRequestId: request.id, body: "x".repeat(1001) }))).ok).toBe(false);
  });
});
