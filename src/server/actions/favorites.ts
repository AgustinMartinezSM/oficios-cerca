"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { db } from "@/server/db";
import { AuthzError, authzMessage, requireRole } from "@/server/auth/guards";
import { GENERIC_ERROR, type ActionResult } from "@/types/actions";

const toggleSchema = z.strictObject({ proSlug: z.string().min(1) });

export interface ToggleFavoritoData {
  isFavorite: boolean;
}

/** Agregar/quitar favorito (solo CLIENTE; clientId SIEMPRE de la sesión). Idempotente. */
export async function toggleFavorito(
  _prev: ActionResult<ToggleFavoritoData> | null,
  formData: FormData
): Promise<ActionResult<ToggleFavoritoData>> {
  try {
    const user = await requireRole("CLIENTE");
    const parsed = toggleSchema.safeParse({ proSlug: formData.get("proSlug") });
    if (!parsed.success) return { ok: false, error: GENERIC_ERROR };

    const professional = await db.professionalProfile.findFirst({
      where: { slug: parsed.data.proSlug, onboardingCompleted: true, user: { isActive: true } },
      select: { id: true },
    });
    if (!professional) return { ok: false, error: "Ese perfil ya no está disponible." };

    const key = { clientId: user.id, professionalId: professional.id };
    const existing = await db.favorite.findUnique({
      where: { clientId_professionalId: key },
      select: { clientId: true },
    });

    let isFavorite: boolean;
    if (existing) {
      await db.favorite.delete({ where: { clientId_professionalId: key } });
      isFavorite = false;
    } else {
      // upsert por si hay carrera con otro toggle simultáneo
      await db.favorite.upsert({
        where: { clientId_professionalId: key },
        update: {},
        create: key,
      });
      isFavorite = true;
    }

    revalidatePath("/cliente/favoritos");
    revalidatePath(`/profesionales/${parsed.data.proSlug}`);
    return { ok: true, data: { isFavorite } };
  } catch (err) {
    if (err instanceof AuthzError) return { ok: false, error: authzMessage(err) };
    if (typeof err === "object" && err !== null && "digest" in err) throw err;
    console.error("[action:favorites]", err);
    return { ok: false, error: GENERIC_ERROR };
  }
}
