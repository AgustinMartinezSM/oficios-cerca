"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/server/db";
import { AuthzError, authzMessage, getSessionUser } from "@/server/auth/guards";
import { checkRateLimit, RATE_LIMIT_MESSAGE } from "@/server/rate-limit";
import { crearReporteSchema } from "@/validators/report";
import { GENERIC_ERROR, type ActionResult } from "@/types/actions";

function fail(error: string, fieldErrors?: Record<string, string[]>): ActionResult<void> {
  return { ok: false, error, fieldErrors };
}

/** Clientes y profesionales avisan al equipo de un perfil o una reseña con problemas. */
export async function crearReporte(
  _prev: ActionResult<void> | null,
  formData: FormData
): Promise<ActionResult<void>> {
  try {
    const user = await getSessionUser();
    if (!user) throw new AuthzError("UNAUTHENTICATED");
    if (user.role === "ADMIN") throw new AuthzError("FORBIDDEN");
    if (!checkRateLimit("escritura", user.id)) return fail(RATE_LIMIT_MESSAGE);

    const parsed = crearReporteSchema.safeParse({
      targetType: formData.get("targetType"),
      target: formData.get("target"),
      reason: formData.get("reason"),
      detail: formData.get("detail") ?? "",
    });
    if (!parsed.success) {
      return fail("Revisá los datos marcados.", z.flattenError(parsed.error).fieldErrors);
    }
    const { targetType, target, reason, detail } = parsed.data;

    // Solo se reporta lo que se ve: perfiles publicados y reseñas visibles.
    const publicado = { onboardingCompleted: true, user: { isActive: true } };
    let destino: { professionalId: string } | { reviewId: string };
    if (targetType === "PROFESIONAL") {
      const perfil = await db.professionalProfile.findFirst({
        where: { slug: target, ...publicado },
        select: { id: true, userId: true },
      });
      if (!perfil) return fail("Ese perfil ya no está publicado.");
      if (perfil.userId === user.id) return fail("Este es tu propio perfil.");
      destino = { professionalId: perfil.id };
    } else {
      const resena = await db.review.findFirst({
        where: { id: target, status: "VISIBLE", professional: publicado },
        select: { id: true, authorId: true },
      });
      if (!resena) return fail("Esa reseña ya no está publicada.");
      if (resena.authorId === user.id) return fail("Esta reseña la escribiste vos.");
      destino = { reviewId: resena.id };
    }

    const yaReportado = await db.report.findFirst({
      where: { reporterId: user.id, status: "ABIERTO", ...destino },
      select: { id: true },
    });
    if (yaReportado) return fail("Ya nos avisaste de esto. Lo estamos revisando.");

    await db.report.create({ data: { reporterId: user.id, targetType, reason, detail, ...destino } });
    revalidatePath("/admin", "layout");
    return { ok: true, data: undefined };
  } catch (err) {
    if (err instanceof AuthzError) return fail(authzMessage(err));
    console.error("[action:reports]", err);
    return fail(GENERIC_ERROR);
  }
}
