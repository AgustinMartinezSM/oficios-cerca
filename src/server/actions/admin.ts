"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { Prisma } from "@prisma/client";
import { db } from "@/server/db";
import { logAdminAction } from "@/server/admin-log";
import { AuthzError, authzMessage, requireRole } from "@/server/auth/guards";
import { bloquearPuntuacion, recalcularPuntuacion } from "@/server/ratings";
import { getEmailProvider } from "@/providers/email";
import {
  ocultarResenaSchema,
  rechazarVerificacionSchema,
  resolverReporteSchema,
  restaurarResenaSchema,
  verificarSchema,
} from "@/validators/admin";
import { GENERIC_ERROR, type ActionResult } from "@/types/actions";

type Tx = Prisma.TransactionClient;

const YA_REVISADA = "Otra persona del equipo ya la revisó. Actualizá la página.";
const YA_RESUELTO = "Otra persona del equipo ya lo resolvió. Actualizá la página.";

/** La decisión elegida ya no corresponde (p. ej. la reseña ya estaba oculta). */
class DecisionNoAplicable extends Error {}

function fail(error: string, fieldErrors?: Record<string, string[]>): ActionResult<void> {
  return { ok: false, error, fieldErrors };
}

function failParse(error: z.ZodError): ActionResult<void> {
  return fail("Revisá los datos marcados.", z.flattenError(error).fieldErrors as Record<string, string[]>);
}

function handleActionError(err: unknown): ActionResult<void> {
  if (err instanceof AuthzError) return fail(authzMessage(err));
  console.error("[action:admin]", err);
  return fail(GENERIC_ERROR);
}

/** Lo que decide el equipo se ve enseguida en el sitio y en los paneles. */
function revalidateAll() {
  revalidatePath("/", "layout");
}

const verificationSelect = {
  professionalId: true,
  professional: {
    select: { businessName: true, user: { select: { email: true, name: true } } },
  },
} as const;

/** Cierra un pedido de verificación PENDIENTE. null = ya lo había revisado alguien. */
async function cerrarVerificacion(
  adminId: string,
  verificationId: string,
  status: "VERIFICADO" | "RECHAZADO",
  reviewNotes: string | null
) {
  return db.$transaction(async (tx) => {
    const cerradas = await tx.verificationRequest.updateMany({
      where: { id: verificationId, status: "PENDIENTE" },
      data: { status, reviewNotes, reviewedById: adminId, reviewedAt: new Date() },
    });
    if (cerradas.count === 0) return null;
    const pedido = await tx.verificationRequest.findUniqueOrThrow({
      where: { id: verificationId },
      select: verificationSelect,
    });
    await tx.professionalProfile.update({
      where: { id: pedido.professionalId },
      data: { verificationStatus: status },
    });
    await logAdminAction(tx, {
      adminId,
      action: status === "VERIFICADO" ? "VERIFICAR_PROFESIONAL" : "RECHAZAR_VERIFICACION",
      entityType: "ProfessionalProfile",
      entityId: pedido.professionalId,
      detail: { businessName: pedido.professional.businessName, ...(reviewNotes && { motivo: reviewNotes }) },
    });
    return pedido.professional;
  });
}

export async function verificarProfesional(
  _prev: ActionResult<void> | null,
  formData: FormData
): Promise<ActionResult<void>> {
  try {
    const admin = await requireRole("ADMIN");
    const parsed = verificarSchema.safeParse({ verificationId: formData.get("verificationId") });
    if (!parsed.success) return fail(GENERIC_ERROR);

    const pro = await cerrarVerificacion(admin.id, parsed.data.verificationId, "VERIFICADO", null);
    if (!pro) return fail(YA_REVISADA);

    await getEmailProvider().send({
      to: pro.user.email,
      subject: "Tu perfil ya está verificado",
      text: `Hola ${pro.user.name.split(" ")[0]}:\nRevisamos tus datos y desde ahora tu perfil muestra la chapita de Verificado.`,
    });
    revalidateAll();
  } catch (err) {
    return handleActionError(err);
  }
  redirect("/admin/verificaciones?hecho=verificado");
}

export async function rechazarVerificacion(
  _prev: ActionResult<void> | null,
  formData: FormData
): Promise<ActionResult<void>> {
  try {
    const admin = await requireRole("ADMIN");
    const parsed = rechazarVerificacionSchema.safeParse({
      verificationId: formData.get("verificationId"),
      reviewNotes: formData.get("reviewNotes"),
    });
    if (!parsed.success) return failParse(parsed.error);
    const { verificationId, reviewNotes } = parsed.data;

    const pro = await cerrarVerificacion(admin.id, verificationId, "RECHAZADO", reviewNotes);
    if (!pro) return fail(YA_REVISADA);

    await getEmailProvider().send({
      to: pro.user.email,
      subject: "Todavía no pudimos verificar tu perfil",
      text: `Hola ${pro.user.name.split(" ")[0]}:\n${reviewNotes}\nTu perfil sigue publicado. Podés volver a pedir la verificación desde Mi perfil.`,
    });
    revalidateAll();
  } catch (err) {
    return handleActionError(err);
  }
  redirect("/admin/verificaciones?hecho=rechazado");
}

/**
 * Oculta una reseña visible y recalcula el promedio. También cierra los otros reportes abiertos
 * sobre ella: ya no queda nada por revisar. false = ya no estaba visible.
 */
async function ocultar(tx: Tx, adminId: string, reviewId: string, motivo: string): Promise<boolean> {
  const review = await tx.review.findUnique({
    where: { id: reviewId },
    select: { professionalId: true },
  });
  if (!review) return false;
  await bloquearPuntuacion(tx, review.professionalId);
  const ocultas = await tx.review.updateMany({
    where: { id: reviewId, status: "VISIBLE" },
    data: { status: "OCULTA" },
  });
  if (ocultas.count === 0) return false;
  await recalcularPuntuacion(tx, review.professionalId);
  await tx.report.updateMany({
    where: { reviewId, status: "ABIERTO" },
    data: { status: "RESUELTO", resolvedById: adminId, resolvedAt: new Date(), resolutionNote: motivo },
  });
  await logAdminAction(tx, {
    adminId,
    action: "OCULTAR_RESENA",
    entityType: "Review",
    entityId: reviewId,
    detail: { motivo },
  });
  return true;
}

export async function ocultarResena(
  _prev: ActionResult<void> | null,
  formData: FormData
): Promise<ActionResult<void>> {
  try {
    const admin = await requireRole("ADMIN");
    const parsed = ocultarResenaSchema.safeParse({
      reviewId: formData.get("reviewId"),
      motivo: formData.get("motivo"),
    });
    if (!parsed.success) return failParse(parsed.error);

    const oculta = await db.$transaction((tx) =>
      ocultar(tx, admin.id, parsed.data.reviewId, parsed.data.motivo)
    );
    if (!oculta) return fail("Esta reseña ya no estaba publicada. Actualizá la página.");
    revalidateAll();
  } catch (err) {
    return handleActionError(err);
  }
  redirect("/admin/resenas?hecho=oculta");
}

export async function restaurarResena(
  _prev: ActionResult<void> | null,
  formData: FormData
): Promise<ActionResult<void>> {
  try {
    const admin = await requireRole("ADMIN");
    const parsed = restaurarResenaSchema.safeParse({ reviewId: formData.get("reviewId") });
    if (!parsed.success) return fail(GENERIC_ERROR);
    const { reviewId } = parsed.data;

    const restaurada = await db.$transaction(async (tx) => {
      const review = await tx.review.findUnique({
        where: { id: reviewId },
        select: { professionalId: true },
      });
      if (!review) return false;
      await bloquearPuntuacion(tx, review.professionalId);
      const visibles = await tx.review.updateMany({
        where: { id: reviewId, status: "OCULTA" },
        data: { status: "VISIBLE" },
      });
      if (visibles.count === 0) return false;
      await recalcularPuntuacion(tx, review.professionalId);
      await logAdminAction(tx, {
        adminId: admin.id,
        action: "RESTAURAR_RESENA",
        entityType: "Review",
        entityId: reviewId,
      });
      return true;
    });
    if (!restaurada) return fail("Esta reseña ya estaba publicada. Actualizá la página.");
    revalidateAll();
  } catch (err) {
    return handleActionError(err);
  }
  redirect("/admin/resenas?ver=ocultas&hecho=restaurada");
}

/** Le saca la insignia a un perfil verificado y le deja el motivo, para que la pueda volver a pedir. */
async function quitarVerificacion(tx: Tx, adminId: string, professionalId: string, motivo: string) {
  const perfiles = await tx.professionalProfile.updateMany({
    where: { id: professionalId, verificationStatus: "VERIFICADO" },
    data: { verificationStatus: "RECHAZADO" },
  });
  if (perfiles.count === 0) return false;
  await tx.verificationRequest.create({
    data: {
      professionalId,
      status: "RECHAZADO",
      reviewNotes: motivo,
      reviewedById: adminId,
      reviewedAt: new Date(),
    },
  });
  await logAdminAction(tx, {
    adminId,
    action: "QUITAR_VERIFICACION",
    entityType: "ProfessionalProfile",
    entityId: professionalId,
    detail: { motivo },
  });
  return true;
}

/** Cierra un reporte con una decisión: actuar sobre lo reportado, dejarlo como está o descartarlo. */
export async function resolverReporte(
  _prev: ActionResult<void> | null,
  formData: FormData
): Promise<ActionResult<void>> {
  try {
    const admin = await requireRole("ADMIN");
    const parsed = resolverReporteSchema.safeParse({
      reportId: formData.get("reportId"),
      decision: formData.get("decision"),
      resolutionNote: formData.get("resolutionNote"),
    });
    if (!parsed.success) return failParse(parsed.error);
    const { reportId, decision, resolutionNote } = parsed.data;

    const error = await db.$transaction(async (tx) => {
      const status = decision === "DESCARTAR" ? ("DESCARTADO" as const) : ("RESUELTO" as const);
      const cerrados = await tx.report.updateMany({
        where: { id: reportId, status: "ABIERTO" },
        data: { status, resolvedById: admin.id, resolvedAt: new Date(), resolutionNote },
      });
      if (cerrados.count === 0) return YA_RESUELTO;
      const report = await tx.report.findUniqueOrThrow({
        where: { id: reportId },
        select: { reviewId: true, professionalId: true },
      });

      let hecho = true;
      if (decision === "OCULTAR_RESENA") {
        hecho = report.reviewId !== null && (await ocultar(tx, admin.id, report.reviewId, resolutionNote));
      } else if (decision === "QUITAR_VERIFICACION") {
        hecho =
          report.professionalId !== null &&
          (await quitarVerificacion(tx, admin.id, report.professionalId, resolutionNote));
      }
      // Lanzar deshace el cierre del reporte: no puede quedar "resuelto" sin el cambio prometido.
      if (!hecho) throw new DecisionNoAplicable();

      await logAdminAction(tx, {
        adminId: admin.id,
        action: status === "DESCARTADO" ? "DESCARTAR_REPORTE" : "RESOLVER_REPORTE",
        entityType: "Report",
        entityId: reportId,
        detail: { decision, nota: resolutionNote },
      });
      return null;
    });
    if (error) return fail(error);
    revalidateAll();
  } catch (err) {
    if (err instanceof DecisionNoAplicable) {
      return fail("Eso ya no se puede aplicar porque lo reportado cambió. Actualizá la página.");
    }
    return handleActionError(err);
  }
  redirect("/admin/reportes?hecho=resuelto");
}
