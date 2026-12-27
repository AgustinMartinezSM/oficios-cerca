"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/server/db";
import { AuthzError, authzMessage, requireProProfile } from "@/server/auth/guards";
import { getOwnProfile, completenessOf } from "@/server/data/pro-profile";
import {
  pasoOficioSchema,
  pasoPresentacionSchema,
  pasoZonasSchema,
} from "@/validators/professional-profile";
import { slugify, shortSuffix } from "@/lib/slugs";
import { GENERIC_ERROR, type ActionResult } from "@/types/actions";

function fail(error: string, fieldErrors?: Record<string, string[]>): ActionResult<never> {
  return { ok: false, error, fieldErrors };
}

function handleActionError(err: unknown): ActionResult<never> {
  if (err instanceof AuthzError) return fail(authzMessage(err));
  // Los redirects de Next viajan como excepción y deben re-lanzarse SIEMPRE.
  if (typeof err === "object" && err !== null && "digest" in err) throw err;
  console.error("[action:pro-profile]", err);
  return fail(GENERIC_ERROR);
}

/** Paso 1 — Tu oficio: nombre comercial, categorías (1-3), años de experiencia. */
export async function guardarPasoOficio(
  _prev: ActionResult<never> | null,
  formData: FormData
): Promise<ActionResult<never>> {
  try {
    const ctx = await requireProProfile();
    const parsed = pasoOficioSchema.safeParse({
      businessName: formData.get("businessName"),
      categorySlugs: formData.getAll("categorySlugs").map(String),
      yearsExperience: formData.get("yearsExperience"),
    });
    if (!parsed.success) {
      return fail("Revisá los datos marcados.", z.flattenError(parsed.error).fieldErrors);
    }
    const { businessName, categorySlugs, yearsExperience } = parsed.data;

    const categories = await db.category.findMany({
      where: { slug: { in: categorySlugs }, isActive: true },
      select: { id: true },
    });
    if (categories.length !== categorySlugs.length) {
      return fail("Alguno de los oficios elegidos no está disponible.");
    }

    await db.$transaction(async (tx) => {
      const current = await tx.professionalProfile.findUniqueOrThrow({
        where: { id: ctx.profileId },
        select: { onboardingCompleted: true, businessName: true },
      });
      // El slug sigue al nombre SOLO hasta publicar (después queda estable: no rompemos URLs).
      const data: { businessName: string; yearsExperience: number; slug?: string } = {
        businessName,
        yearsExperience,
      };
      if (!current.onboardingCompleted && current.businessName !== businessName) {
        data.slug = `${slugify(businessName)}-${shortSuffix()}`;
      }
      await tx.professionalProfile.update({ where: { id: ctx.profileId }, data });
      await tx.professionalCategory.deleteMany({ where: { professionalId: ctx.profileId } });
      await tx.professionalCategory.createMany({
        data: categories.map((c) => ({ professionalId: ctx.profileId, categoryId: c.id })),
      });
    });

    revalidatePath("/pro");
  } catch (err) {
    return handleActionError(err);
  }
  redirect(formData.get("_next") === "perfil" ? "/pro/perfil" : "/pro/onboarding?paso=2");
}

/** Paso 2 — Dónde trabajás: ciudad base, zonas, urgencias, disponibilidad. */
export async function guardarPasoZonas(
  _prev: ActionResult<never> | null,
  formData: FormData
): Promise<ActionResult<never>> {
  try {
    const ctx = await requireProProfile();
    const parsed = pasoZonasSchema.safeParse({
      baseCitySlug: formData.get("baseCitySlug"),
      citySlugs: formData.getAll("citySlugs").map(String),
      acceptsUrgent: formData.get("acceptsUrgent") === "1",
      availabilityDays: formData.getAll("availabilityDays").map(String),
      availabilityWindows: formData.getAll("availabilityWindows").map(String),
    });
    if (!parsed.success) {
      return fail("Revisá los datos marcados.", z.flattenError(parsed.error).fieldErrors);
    }
    const { baseCitySlug, citySlugs, acceptsUrgent, availabilityDays, availabilityWindows } =
      parsed.data;

    const allSlugs = Array.from(new Set([baseCitySlug, ...citySlugs]));
    const cities = await db.city.findMany({
      where: { slug: { in: allSlugs } },
      select: { id: true, slug: true },
    });
    const bySlug = new Map(cities.map((c) => [c.slug, c.id]));
    if (!bySlug.has(baseCitySlug) || citySlugs.some((s) => !bySlug.has(s))) {
      return fail("Alguna de las ciudades elegidas no está disponible.");
    }

    await db.$transaction(async (tx) => {
      await tx.professionalProfile.update({
        where: { id: ctx.profileId },
        data: {
          baseCityId: bySlug.get(baseCitySlug)!,
          acceptsUrgent,
          availability: { days: availabilityDays, windows: availabilityWindows },
        },
      });
      await tx.serviceArea.deleteMany({ where: { professionalId: ctx.profileId } });
      await tx.serviceArea.createMany({
        data: allSlugs.map((slug) => ({ professionalId: ctx.profileId, cityId: bySlug.get(slug)! })),
      });
    });

    revalidatePath("/pro");
  } catch (err) {
    return handleActionError(err);
  }
  redirect(formData.get("_next") === "perfil" ? "/pro/perfil" : "/pro/onboarding?paso=3");
}

/** Paso 3 — Tu presentación: bio, teléfono y su visibilidad. */
export async function guardarPasoPresentacion(
  _prev: ActionResult<never> | null,
  formData: FormData
): Promise<ActionResult<never>> {
  try {
    const ctx = await requireProProfile();
    const parsed = pasoPresentacionSchema.safeParse({
      bio: formData.get("bio"),
      signPhrase: formData.get("signPhrase") ?? "",
      phone: formData.get("phone") ?? "",
      phoneVisible: formData.get("phoneVisible") === "1",
    });
    if (!parsed.success) {
      return fail("Revisá los datos marcados.", z.flattenError(parsed.error).fieldErrors);
    }
    await db.professionalProfile.update({
      where: { id: ctx.profileId },
      data: parsed.data,
    });
    revalidatePath("/pro");
  } catch (err) {
    return handleActionError(err);
  }
  redirect(formData.get("_next") === "perfil" ? "/pro/perfil" : "/pro/onboarding?paso=4");
}

/**
 * Paso 4 — Publicar: el perfil pasa a listar en búsquedas y se crea la solicitud
 * de verificación automáticamente (SPEC §2.7). Idempotente.
 */
export async function publicarPerfil(
  _prev: ActionResult<never> | null,
  _formData: FormData
): Promise<ActionResult<never>> {
  try {
    const ctx = await requireProProfile();
    const profile = await getOwnProfile(ctx.profileId);
    const completeness = completenessOf(profile);
    if (!completeness.readyToPublish) {
      return fail(
        `Te falta completar: ${completeness.missing.join(", ")}. Volvé a los pasos anteriores.`
      );
    }

    await db.$transaction(async (tx) => {
      await tx.professionalProfile.update({
        where: { id: ctx.profileId },
        data: { onboardingCompleted: true },
      });
      // Una sola solicitud de verificación abierta a la vez; si ya está verificado, nada.
      const open = await tx.verificationRequest.findFirst({
        where: { professionalId: ctx.profileId, status: "PENDIENTE" },
        select: { id: true },
      });
      const current = await tx.professionalProfile.findUniqueOrThrow({
        where: { id: ctx.profileId },
        select: { verificationStatus: true },
      });
      if (!open && current.verificationStatus === "PENDIENTE") {
        await tx.verificationRequest.create({
          data: {
            professionalId: ctx.profileId,
            message: "Solicitud creada automáticamente al publicar el perfil.",
          },
        });
      }
    });

    revalidatePath("/pro");
    revalidatePath("/buscar");
  } catch (err) {
    return handleActionError(err);
  }
  redirect("/pro?publicado=1");
}

/** Re-solicitar verificación: SOLO tras un rechazo (SPEC §4). */
export async function reenviarVerificacion(
  _prev: ActionResult<void> | null,
  formData: FormData
): Promise<ActionResult<void>> {
  try {
    const ctx = await requireProProfile();
    const message = String(formData.get("message") ?? "").trim().slice(0, 500);

    const profile = await db.professionalProfile.findUniqueOrThrow({
      where: { id: ctx.profileId },
      select: { verificationStatus: true },
    });
    if (profile.verificationStatus !== "RECHAZADO") {
      return fail("Solo podés reenviar la verificación si fue rechazada.");
    }

    await db.$transaction(async (tx) => {
      await tx.professionalProfile.update({
        where: { id: ctx.profileId },
        data: { verificationStatus: "PENDIENTE" },
      });
      await tx.verificationRequest.create({
        data: {
          professionalId: ctx.profileId,
          message: message || "Reenvío de solicitud de verificación.",
        },
      });
    });

    revalidatePath("/pro/perfil");
    return { ok: true, data: undefined };
  } catch (err) {
    return handleActionError(err);
  }
}
