"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/server/db";
import { AuthzError, authzMessage, requireRole } from "@/server/auth/guards";
import { checkRateLimit, RATE_LIMIT_MESSAGE } from "@/server/rate-limit";
import { getEmailProvider } from "@/providers/email";
import { cancelarSolicitudSchema, crearSolicitudSchema } from "@/validators/job-request";
import { canTransition } from "@/lib/job-request-status";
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

/** El cliente crea una solicitud dirigida a UN profesional (AC 5). */
export async function crearSolicitud(
  _prev: ActionResult<void> | null,
  formData: FormData
): Promise<ActionResult<void>> {
  let newId: string;
  try {
    const user = await requireRole("CLIENTE");
    if (!checkRateLimit("escritura", user.id)) return fail(RATE_LIMIT_MESSAGE);

    const parsed = crearSolicitudSchema.safeParse({
      proSlug: formData.get("proSlug"),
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

    // El profesional destino debe existir y estar listado públicamente (SPEC §6).
    const professional = await db.professionalProfile.findFirst({
      where: { slug: input.proSlug, onboardingCompleted: true, user: { isActive: true } },
      select: {
        id: true,
        businessName: true,
        user: { select: { email: true, name: true } },
        serviceAreas: { select: { city: { select: { id: true, slug: true } } } },
      },
    });
    if (!professional) return fail("Ese profesional ya no está disponible. Elegí otro desde la búsqueda.");

    const category = await db.category.findFirst({
      where: { slug: input.categorySlug, isActive: true },
      select: { id: true },
    });
    if (!category) return fail("Elegí un oficio válido.");

    const city = professional.serviceAreas.find((a) => a.city.slug === input.citySlug)?.city;
    if (!city) {
      const message = `${professional.businessName} no trabaja en esa ciudad.`;
      return fail(message, { citySlug: [`${message} Elegí otra o buscá a alguien de tu zona.`] });
    }

    const request = await db.jobRequest.create({
      data: {
        clientId: user.id, // SIEMPRE server-side, jamás del input
        professionalId: professional.id,
        categoryId: category.id,
        cityId: city.id,
        title: input.title,
        description: input.description,
        approxAddress: input.approxAddress,
        urgency: input.urgency,
        timeWindow: input.timeWindow,
        estimatedBudget: input.estimatedBudget,
      },
      select: { id: true },
    });
    newId = request.id;

    await getEmailProvider().send({
      to: professional.user.email,
      subject: `Nueva solicitud de presupuesto: ${input.title}`,
      text: `Hola ${professional.user.name.split(" ")[0]}:\n${user.name.split(" ")[0]} te pidió un presupuesto por "${input.title}". Entrá a tu panel para verla y cotizar.`,
    });

    revalidatePath("/cliente/solicitudes");
    revalidatePath("/pro/solicitudes");
  } catch (err) {
    return handleActionError(err);
  }
  redirect(`/cliente/solicitudes/${newId}?creada=1`);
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
