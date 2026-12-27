"use server";

import { randomUUID } from "node:crypto";
import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/server/db";
import { AuthzError, authzMessage, requireRole } from "@/server/auth/guards";
import { checkRateLimit, RATE_LIMIT_MESSAGE } from "@/server/rate-limit";
import { bloquearSolicitud } from "@/server/request-lock";
import { getEmailProvider } from "@/providers/email";
import { cancelarGrupoSchema, cancelarSolicitudSchema, crearSolicitudSchema } from "@/validators/job-request";
import { CANCELABLE_STATES, canTransition } from "@/lib/job-request-status";
import { GENERIC_ERROR, type ActionResult } from "@/types/actions";

function fail(error: string, fieldErrors?: Record<string, string[]>): ActionResult<void> {
  return { ok: false, error, fieldErrors };
}

function handleActionError(err: unknown): ActionResult<void> {
  if (err instanceof AuthzError) return fail(authzMessage(err));
  if (typeof err === "object" && err !== null && "digest" in err) throw err;
  console.error("[action:job-requests]", err);
  return fail(GENERIC_ERROR);
}

/**
 * El cliente pide presupuesto a un profesional (AC 5) y, si quiere comparar, a otros con el mismo
 * oficio y ciudad: se crea una solicitud privada por cada uno, unidas por groupId.
 */
export async function crearSolicitud(
  _prev: ActionResult<void> | null,
  formData: FormData
): Promise<ActionResult<void>> {
  let destination: string;
  try {
    const user = await requireRole("CLIENTE");
    if (!checkRateLimit("escritura", user.id)) return fail(RATE_LIMIT_MESSAGE);

    const parsed = crearSolicitudSchema.safeParse({
      proSlug: formData.get("proSlug"),
      otherProSlugs: [...new Set(formData.getAll("otherProSlugs").map(String))].filter(
        (slug) => slug !== formData.get("proSlug")
      ),
      categorySlug: formData.get("categorySlug"),
      title: formData.get("title"),
      description: formData.get("description"),
      citySlug: formData.get("citySlug"),
      approxAddress: formData.get("approxAddress") ?? undefined,
      urgency: formData.get("urgency"),
      timeWindow: formData.get("timeWindow"),
      estimatedBudget: formData.get("estimatedBudget") ?? undefined,
    });
    if (!parsed.success) {
      return fail("Revisá los datos marcados. Lo demás sigue como lo dejaste.", z.flattenError(parsed.error).fieldErrors);
    }
    const input = parsed.data;

    // Todos los destinatarios deben existir y estar listados públicamente (SPEC §6).
    const slugs = [input.proSlug, ...input.otherProSlugs];
    const found = await db.professionalProfile.findMany({
      where: { slug: { in: slugs }, onboardingCompleted: true, user: { isActive: true } },
      select: {
        id: true,
        slug: true,
        businessName: true,
        user: { select: { email: true, name: true } },
        categories: { select: { category: { select: { id: true, slug: true, isActive: true } } } },
        serviceAreas: { select: { city: { select: { id: true, slug: true } } } },
      },
    });
    const professional = found.find((p) => p.slug === input.proSlug);
    if (!professional) return fail("Ese profesional ya no está disponible. Elegí otro desde la búsqueda.");

    const category = professional.categories.find(
      (c) => c.category.slug === input.categorySlug && c.category.isActive
    )?.category;
    if (!category) return fail("Elegí un oficio válido.");

    const city = professional.serviceAreas.find((a) => a.city.slug === input.citySlug)?.city;
    if (!city) {
      const message = `${professional.businessName} no trabaja en esa ciudad.`;
      return fail(message, { citySlug: [`${message} Elegí otra o buscá a alguien de tu zona.`] });
    }

    // Los que se suman tienen que hacer ese oficio en esa ciudad.
    const others = found.filter(
      (p) =>
        p.id !== professional.id &&
        p.categories.some((c) => c.category.id === category.id) &&
        p.serviceAreas.some((a) => a.city.id === city.id)
    );
    if (others.length !== input.otherProSlugs.length) {
      const message = "Alguno de los otros profesionales ya no está disponible para este pedido.";
      return fail(message, { otherProSlugs: [`${message} Revisá a quiénes elegiste.`] });
    }

    const recipients = [professional, ...others];
    const groupId = recipients.length > 1 ? randomUUID() : null;
    const [first] = await db.$transaction(
      recipients.map((p) =>
        db.jobRequest.create({
          data: {
            clientId: user.id, // SIEMPRE server-side, jamás del input
            professionalId: p.id,
            categoryId: category.id,
            cityId: city.id,
            title: input.title,
            description: input.description,
            approxAddress: input.approxAddress,
            urgency: input.urgency,
            timeWindow: input.timeWindow,
            estimatedBudget: input.estimatedBudget,
            groupId,
          },
          select: { id: true },
        })
      )
    );
    destination = groupId
      ? `/cliente/solicitudes/comparar/${groupId}?creada=1`
      : `/cliente/solicitudes/${first!.id}?creada=1`;

    for (const p of recipients) {
      await getEmailProvider().send({
        to: p.user.email,
        subject: `Nueva solicitud de presupuesto: ${input.title}`,
        text: `Hola ${p.user.name.split(" ")[0]}:\n${user.name.split(" ")[0]} te pidió un presupuesto por "${input.title}". Entrá a tu panel para verla y cotizar.`,
      });
    }

    revalidatePath("/cliente/solicitudes");
    revalidatePath("/pro/solicitudes");
  } catch (err) {
    return handleActionError(err);
  }
  redirect(destination);
}

/** El cliente dueño cancela (solo ABIERTA/COTIZADA/ACEPTADA); rechaza la cotización viva. */
export async function cancelarSolicitud(
  _prev: ActionResult<void> | null,
  formData: FormData
): Promise<ActionResult<void>> {
  try {
    const user = await requireRole("CLIENTE");
    const parsed = cancelarSolicitudSchema.safeParse({
      jobRequestId: formData.get("jobRequestId"),
      cancelReason: formData.get("cancelReason") ?? undefined,
    });
    if (!parsed.success) return fail("No pudimos cancelar la solicitud. Probá de nuevo.");

    await db.$transaction(async (tx) => {
      await bloquearSolicitud(tx, parsed.data.jobRequestId);
      // Ownership + estado EN el where (anti-IDOR + anti-carrera)
      const request = await tx.jobRequest.findFirst({
        where: { id: parsed.data.jobRequestId, clientId: user.id },
        select: { id: true, status: true },
      });
      if (!request || !canTransition(request.status, "CANCELADA", "CLIENTE")) {
        throw new AuthzError("FORBIDDEN");
      }
      await tx.jobRequest.update({
        where: { id: request.id },
        data: { status: "CANCELADA", cancelReason: parsed.data.cancelReason },
      });
      await tx.quote.updateMany({
        where: { jobRequestId: request.id, status: { in: ["ENVIADA", "ACEPTADA"] } },
        data: { status: "RECHAZADA", rejectReason: "Solicitud cancelada" },
      });
    });

    revalidatePath("/cliente/solicitudes");
    revalidatePath("/pro/solicitudes");
  } catch (err) {
    if (err instanceof AuthzError && err.code === "FORBIDDEN") {
      return fail("Esta solicitud ya no se puede cancelar (el trabajo está en curso o terminado).");
    }
    return handleActionError(err);
  }
  redirect("/cliente/solicitudes?cancelada=1");
}

/** El cliente ya no necesita el trabajo: cierra de una vez todo lo que siga abierto del pedido. */
export async function cancelarGrupo(
  _prev: ActionResult<void> | null,
  formData: FormData
): Promise<ActionResult<void>> {
  try {
    const user = await requireRole("CLIENTE");
    const parsed = cancelarGrupoSchema.safeParse({
      groupId: formData.get("groupId"),
      cancelReason: formData.get("cancelReason") ?? undefined,
    });
    if (!parsed.success) return fail("No pudimos cancelar el pedido. Probá de nuevo.");
    const { groupId, cancelReason } = parsed.data;

    const canceladas = await db.$transaction(async (tx) => {
      const alguna = await tx.jobRequest.findFirst({
        where: { groupId, clientId: user.id },
        select: { id: true },
      });
      if (!alguna) throw new AuthzError("FORBIDDEN");
      await bloquearSolicitud(tx, alguna.id);
      const abiertas = await tx.jobRequest.findMany({
        where: { groupId, clientId: user.id, status: { in: CANCELABLE_STATES } },
        select: { id: true },
      });
      const ids = abiertas.map((r) => r.id);
      await tx.jobRequest.updateMany({
        where: { id: { in: ids } },
        data: { status: "CANCELADA", cancelReason },
      });
      await tx.quote.updateMany({
        where: { jobRequestId: { in: ids }, status: { in: ["ENVIADA", "ACEPTADA"] } },
        data: { status: "RECHAZADA", rejectReason: "Solicitud cancelada" },
      });
      return ids.length;
    });
    if (canceladas === 0) return fail("Este pedido ya no se puede cancelar.");

    revalidatePath("/cliente/solicitudes", "layout");
    revalidatePath("/pro/solicitudes", "layout");
  } catch (err) {
    return handleActionError(err);
  }
  redirect("/cliente/solicitudes?cancelada=1");
}
