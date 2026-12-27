"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { db } from "@/server/db";
import { AuthzError, authzMessage, requireProProfile, requireRole } from "@/server/auth/guards";
import { checkRateLimit, RATE_LIMIT_MESSAGE } from "@/server/rate-limit";
import { bloquearSolicitud } from "@/server/request-lock";
import { getEmailProvider } from "@/providers/email";
import {
  aceptarCotizacionSchema,
  cambiarEstadoTrabajoSchema,
  enviarCotizacionSchema,
  rechazarCotizacionSchema,
} from "@/validators/quote";
import { canTransition } from "@/lib/job-request-status";
import { NOT_CHOSEN_REASON } from "@/lib/job-request-group";
import { deriveQuoteStatus } from "@/lib/dto";
import { GENERIC_ERROR, type ActionResult } from "@/types/actions";

const QUOTE_VALIDITY_DAYS = 7;

function fail(error: string, fieldErrors?: Record<string, string[]>): ActionResult<void> {
  return { ok: false, error, fieldErrors };
}

function handleActionError(err: unknown): ActionResult<void> {
  if (err instanceof AuthzError) return fail(authzMessage(err));
  if (typeof err === "object" && err !== null && "digest" in err) throw err;
  console.error("[action:quotes]", err);
  return fail(GENERIC_ERROR);
}

function revalidateFlow(requestId: string) {
  revalidatePath(`/cliente/solicitudes/${requestId}`);
  revalidatePath(`/pro/solicitudes/${requestId}`);
  revalidatePath("/cliente/solicitudes", "layout");
  revalidatePath("/pro/solicitudes", "layout");
  revalidatePath("/cliente");
  revalidatePath("/pro");
}

/**
 * El profesional destinatario cotiza (AC 6). Re-cotizar tras rechazo/vencimiento
 * actualiza la MISMA fila (unique jobRequestId+professionalId) y la solicitud
 * vuelve a COTIZADA — sin callejones muertos (SPEC §2.5).
 */
export async function enviarCotizacion(
  _prev: ActionResult<void> | null,
  formData: FormData
): Promise<ActionResult<void>> {
  try {
    const ctx = await requireProProfile();
    if (!checkRateLimit("escritura", ctx.user.id)) return fail(RATE_LIMIT_MESSAGE);

    const parsed = enviarCotizacionSchema.safeParse({
      jobRequestId: formData.get("jobRequestId"),
      price: formData.get("price"),
      description: formData.get("description"),
      availability: formData.get("availability"),
      estimatedTime: formData.get("estimatedTime") ?? undefined,
    });
    if (!parsed.success) {
      return fail("Revisá los datos marcados.", z.flattenError(parsed.error).fieldErrors);
    }
    const input = parsed.data;

    const result = await db.$transaction(async (tx) => {
      await bloquearSolicitud(tx, input.jobRequestId);
      // Ownership: la solicitud debe estar dirigida a MI perfil (anti-IDOR P2).
      const request = await tx.jobRequest.findFirst({
        where: { id: input.jobRequestId, professionalId: ctx.profileId },
        select: {
          id: true,
          title: true,
          status: true,
          client: { select: { email: true, name: true } },
          quotes: { select: { id: true, status: true, expiresAt: true }, take: 1 },
        },
      });
      if (!request) throw new AuthzError("FORBIDDEN");

      const existing = request.quotes[0];
      const existingStatus = existing
        ? deriveQuoteStatus(existing.status, existing.expiresAt)
        : null;

      // Se puede cotizar: solicitud ABIERTA sin cotización viva, o re-envío
      // sobre una cotización RECHAZADA/VENCIDA con la solicitud aún cotizable.
      const canQuoteFresh = request.status === "ABIERTA" && (!existing || existingStatus === "RECHAZADA");
      const canRequote =
        request.status === "COTIZADA" && existingStatus === "VENCIDA";
      if (!canQuoteFresh && !canRequote) {
        return {
          ok: false as const,
          error:
            existingStatus === "ENVIADA"
              ? "Ya enviaste una cotización para esta solicitud. Esperá la respuesta del cliente."
              : "Esta solicitud ya no se puede cotizar.",
        };
      }

      const data = {
        price: input.price,
        description: input.description,
        availability: input.availability,
        estimatedTime: input.estimatedTime,
        status: "ENVIADA" as const,
        rejectReason: null,
        expiresAt: new Date(Date.now() + QUOTE_VALIDITY_DAYS * 86_400_000),
      };
      if (existing) {
        await tx.quote.update({ where: { id: existing.id }, data });
      } else {
        await tx.quote.create({
          data: { ...data, jobRequestId: request.id, professionalId: ctx.profileId },
        });
      }
      if (request.status !== "COTIZADA") {
        await tx.jobRequest.update({ where: { id: request.id }, data: { status: "COTIZADA" } });
      }
      return { ok: true as const, request };
    });

    if (!result.ok) return fail(result.error);

    await getEmailProvider().send({
      to: result.request.client.email,
      subject: `Recibiste un presupuesto por "${result.request.title}"`,
      text: `Hola ${result.request.client.name.split(" ")[0]}:\nUn profesional respondió tu solicitud. Entrá a Mis solicitudes para ver el presupuesto y decidir.`,
    });

    revalidateFlow(input.jobRequestId);
    return { ok: true, data: undefined };
  } catch (err) {
    return handleActionError(err);
  }
}

/** Cierra las otras solicitudes abiertas del mismo pedido y devuelve a quién hay que avisarle. */
async function cerrarLasDemas(
  tx: Prisma.TransactionClient,
  elegida: { id: string; groupId: string | null }
) {
  if (!elegida.groupId) return [];
  const others = await tx.jobRequest.findMany({
    where: {
      groupId: elegida.groupId,
      id: { not: elegida.id },
      status: { in: ["ABIERTA", "COTIZADA"] },
    },
    select: { id: true, professional: { select: { user: { select: { email: true, name: true } } } } },
  });
  const ids = others.map((o) => o.id);
  await tx.jobRequest.updateMany({
    where: { id: { in: ids } },
    data: { status: "CANCELADA", notChosen: true, cancelReason: NOT_CHOSEN_REASON },
  });
  await tx.quote.updateMany({
    where: { jobRequestId: { in: ids }, status: "ENVIADA" },
    data: { status: "RECHAZADA", rejectReason: NOT_CHOSEN_REASON },
  });
  return others;
}

/**
 * El cliente dueño acepta (AC 8): transacción atómica quote→ACEPTADA + solicitud→ACEPTADA.
 * Si había pedido lo mismo a otros, sus solicitudes se cierran en la misma transacción.
 */
export async function aceptarCotizacion(
  _prev: ActionResult<void> | null,
  formData: FormData
): Promise<ActionResult<void>> {
  try {
    const user = await requireRole("CLIENTE");
    const parsed = aceptarCotizacionSchema.safeParse({ quoteId: formData.get("quoteId") });
    if (!parsed.success) return fail(GENERIC_ERROR);

    const result = await db.$transaction(async (tx) => {
      const own = await tx.quote.findFirst({
        where: { id: parsed.data.quoteId, jobRequest: { clientId: user.id } },
        select: { jobRequestId: true },
      });
      if (!own) throw new AuthzError("FORBIDDEN");
      await bloquearSolicitud(tx, own.jobRequestId);

      const quote = await tx.quote.findUniqueOrThrow({
        where: { id: parsed.data.quoteId },
        select: {
          id: true,
          status: true,
          expiresAt: true,
          jobRequest: { select: { id: true, status: true, title: true, groupId: true } },
          professional: { select: { user: { select: { email: true, name: true } } } },
        },
      });

      const derived = deriveQuoteStatus(quote.status, quote.expiresAt);
      if (derived === "VENCIDA") {
        return { ok: false as const, error: "Este presupuesto venció. Pedile al profesional que lo actualice por mensajes." };
      }
      if (derived !== "ENVIADA" || !canTransition(quote.jobRequest.status, "ACEPTADA", "CLIENTE")) {
        return { ok: false as const, error: "Este presupuesto ya no se puede aceptar." };
      }

      // updateMany con condición de estado: idempotente ante doble click/carrera.
      const updated = await tx.jobRequest.updateMany({
        where: { id: quote.jobRequest.id, status: "COTIZADA" },
        data: { status: "ACEPTADA" },
      });
      if (updated.count === 0) return { ok: false as const, error: "Este presupuesto ya no se puede aceptar." };
      await tx.quote.update({ where: { id: quote.id }, data: { status: "ACEPTADA" } });
      return { ok: true as const, quote, others: await cerrarLasDemas(tx, quote.jobRequest) };
    });

    if (!result.ok) return fail(result.error);

    await getEmailProvider().send({
      to: result.quote.professional.user.email,
      subject: `¡Aceptaron tu presupuesto por "${result.quote.jobRequest.title}"!`,
      text: `Hola ${result.quote.professional.user.name.split(" ")[0]}:\nEl cliente aceptó tu presupuesto. Coordiná los detalles por mensajes desde tu panel.`,
    });

    for (const other of result.others) {
      await getEmailProvider().send({
        to: other.professional.user.email,
        subject: `El cliente eligió otro presupuesto por "${result.quote.jobRequest.title}"`,
        text: `Hola ${other.professional.user.name.split(" ")[0]}:\nEsta vez el cliente se decidió por otro profesional, así que cerramos el pedido. No tenés que hacer nada.`,
      });
    }

    revalidateFlow(result.quote.jobRequest.id);
    return { ok: true, data: undefined };
  } catch (err) {
    return handleActionError(err);
  }
}

/** El cliente dueño rechaza: la cotización queda RECHAZADA y la solicitud vuelve a ABIERTA. */
export async function rechazarCotizacion(
  _prev: ActionResult<void> | null,
  formData: FormData
): Promise<ActionResult<void>> {
  try {
    const user = await requireRole("CLIENTE");
    const parsed = rechazarCotizacionSchema.safeParse({
      quoteId: formData.get("quoteId"),
      rejectReason: formData.get("rejectReason") ?? undefined,
    });
    if (!parsed.success) return fail(GENERIC_ERROR);

    const requestId = await db.$transaction(async (tx) => {
      const own = await tx.quote.findFirst({
        where: { id: parsed.data.quoteId, jobRequest: { clientId: user.id } },
        select: { jobRequestId: true },
      });
      if (!own) throw new AuthzError("FORBIDDEN");
      await bloquearSolicitud(tx, own.jobRequestId);

      const quote = await tx.quote.findFirst({
        where: { id: parsed.data.quoteId, jobRequest: { clientId: user.id }, status: "ENVIADA" },
        select: { id: true, jobRequest: { select: { id: true, status: true } } },
      });
      if (!quote) throw new AuthzError("FORBIDDEN");

      await tx.quote.update({
        where: { id: quote.id },
        data: { status: "RECHAZADA", rejectReason: parsed.data.rejectReason },
      });
      if (canTransition(quote.jobRequest.status, "ABIERTA", "SISTEMA")) {
        await tx.jobRequest.update({
          where: { id: quote.jobRequest.id },
          data: { status: "ABIERTA" },
        });
      }
      return quote.jobRequest.id;
    });

    revalidateFlow(requestId);
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthzError && err.code === "FORBIDDEN") {
      return fail("Este presupuesto ya no se puede rechazar.");
    }
    return handleActionError(err);
  }
}

/** El profesional destinatario avanza el trabajo: ACEPTADA→EN_PROGRESO→FINALIZADA. */
export async function cambiarEstadoTrabajo(
  _prev: ActionResult<void> | null,
  formData: FormData
): Promise<ActionResult<void>> {
  try {
    const ctx = await requireProProfile();
    const parsed = cambiarEstadoTrabajoSchema.safeParse({
      jobRequestId: formData.get("jobRequestId"),
      nuevoEstado: formData.get("nuevoEstado"),
    });
    if (!parsed.success) return fail(GENERIC_ERROR);
    const { jobRequestId, nuevoEstado } = parsed.data;

    const result = await db.$transaction(async (tx) => {
      const request = await tx.jobRequest.findFirst({
        where: {
          id: jobRequestId,
          professionalId: ctx.profileId,
          quotes: { some: { professionalId: ctx.profileId, status: "ACEPTADA" } },
        },
        select: { id: true, status: true, title: true, client: { select: { email: true, name: true } } },
      });
      if (!request) throw new AuthzError("FORBIDDEN");
      if (!canTransition(request.status, nuevoEstado, "PROFESIONAL")) {
        return { ok: false as const, error: "Ese cambio de estado no está permitido desde el estado actual." };
      }
      await tx.jobRequest.update({ where: { id: request.id }, data: { status: nuevoEstado } });
      return { ok: true as const, request };
    });

    if (!result.ok) return fail(result.error);

    if (nuevoEstado === "FINALIZADA") {
      await getEmailProvider().send({
        to: result.request.client.email,
        subject: `El trabajo "${result.request.title}" está terminado`,
        text: `Hola ${result.request.client.name.split(" ")[0]}:\nEl profesional marcó el trabajo como finalizado. Contanos cómo te fue con una reseña desde Mis solicitudes.`,
      });
    }

    revalidateFlow(jobRequestId);
    return { ok: true, data: undefined };
  } catch (err) {
    return handleActionError(err);
  }
}
