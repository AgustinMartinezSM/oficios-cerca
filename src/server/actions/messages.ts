"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/server/db";
import { AuthzError, authzMessage, getSessionUser } from "@/server/auth/guards";
import { getParticipantContext } from "@/server/data/messages";
import { checkRateLimit, RATE_LIMIT_MESSAGE } from "@/server/rate-limit";
import { enviarMensajeSchema, marcarLeidosSchema } from "@/validators/message";
import { conversationOpen } from "@/lib/job-request-status";
import { GENERIC_ERROR, type ActionResult } from "@/types/actions";

function fail(error: string, fieldErrors?: Record<string, string[]>): ActionResult<void> {
  return { ok: false, error, fieldErrors };
}

/** Cualquier participante (cliente dueño o pro destinatario) escribe; nadie más. */
export async function enviarMensaje(
  _prev: ActionResult<void> | null,
  formData: FormData
): Promise<ActionResult<void>> {
  try {
    const user = await getSessionUser();
    if (!user) throw new AuthzError("UNAUTHENTICATED");
    if (!checkRateLimit("escritura", user.id)) return fail(RATE_LIMIT_MESSAGE);

    const parsed = enviarMensajeSchema.safeParse({
      jobRequestId: formData.get("jobRequestId"),
      body: formData.get("body"),
    });
    if (!parsed.success) {
      return fail("Revisá el mensaje.", z.flattenError(parsed.error).fieldErrors);
    }

    // Autorización real: participante de ESTA solicitud (anti-IDOR).
    const ctx = await getParticipantContext(parsed.data.jobRequestId, user.id);
    if (!ctx) throw new AuthzError("FORBIDDEN");
    if (!conversationOpen(ctx.status)) {
      return fail("Esta conversación está cerrada porque la solicitud fue cancelada.");
    }

    await db.$transaction(async (tx) => {
      // La conversación se crea con el primer mensaje (lazy, 1:1 con la solicitud).
      const conversation = await tx.conversation.upsert({
        where: { jobRequestId: ctx.requestId },
        update: { updatedAt: new Date() },
        create: { jobRequestId: ctx.requestId },
        select: { id: true },
      });
      await tx.message.create({
        data: { conversationId: conversation.id, senderId: user.id, body: parsed.data.body },
      });
    });

    revalidatePath(`/cliente/solicitudes/${ctx.requestId}`);
    revalidatePath(`/pro/solicitudes/${ctx.requestId}`);
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthzError) return fail(authzMessage(err));
    if (typeof err === "object" && err !== null && "digest" in err) throw err;
    console.error("[action:messages]", err);
    return fail(GENERIC_ERROR);
  }
}

/**
 * Marca como leídos los mensajes del OTRO participante al abrir el hilo.
 * Sin revalidate: los contadores de las listas se actualizan en la próxima navegación.
 */
export async function marcarMensajesLeidos(formData: FormData): Promise<void> {
  try {
    const user = await getSessionUser();
    if (!user) return;
    const parsed = marcarLeidosSchema.safeParse({ jobRequestId: formData.get("jobRequestId") });
    if (!parsed.success) return;

    const ctx = await getParticipantContext(parsed.data.jobRequestId, user.id);
    if (!ctx) return; // no participante: silencioso (no confirma existencia)

    await db.message.updateMany({
      where: {
        conversation: { jobRequestId: ctx.requestId },
        senderId: { not: user.id },
        readAt: null,
      },
      data: { readAt: new Date() },
    });
  } catch (err) {
    if (typeof err === "object" && err !== null && "digest" in err) throw err;
    console.error("[action:marcarLeidos]", err);
  }
}
