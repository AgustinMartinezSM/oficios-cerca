"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { db } from "@/server/db";
import { AuthzError, authzMessage, requireRole } from "@/server/auth/guards";
import { checkRateLimit, RATE_LIMIT_MESSAGE } from "@/server/rate-limit";
import { bloquearPuntuacion, recalcularPuntuacion } from "@/server/ratings";
import { getEmailProvider } from "@/providers/email";
import { publicarResenaSchema } from "@/validators/review";
import { GENERIC_ERROR, type ActionResult } from "@/types/actions";

function fail(error: string, fieldErrors?: Record<string, string[]>): ActionResult<void> {
  return { ok: false, error, fieldErrors };
}

/** El cliente dueño cuenta cómo le fue: solo con el trabajo FINALIZADO y una sola vez. */
export async function publicarResena(
  _prev: ActionResult<void> | null,
  formData: FormData
): Promise<ActionResult<void>> {
  let requestId: string;
  try {
    const user = await requireRole("CLIENTE");
    if (!checkRateLimit("escritura", user.id)) return fail(RATE_LIMIT_MESSAGE);

    const parsed = publicarResenaSchema.safeParse({
      jobRequestId: formData.get("jobRequestId"),
      rating: formData.get("rating") ?? undefined,
      comment: formData.get("comment"),
    });
    if (!parsed.success) {
      return fail("Revisá los datos marcados.", z.flattenError(parsed.error).fieldErrors);
    }
    const input = parsed.data;
    requestId = input.jobRequestId;

    const result = await db.$transaction(async (tx) => {
      const request = await tx.jobRequest.findFirst({
        where: { id: input.jobRequestId, clientId: user.id },
        select: {
          id: true,
          title: true,
          status: true,
          professionalId: true,
          professional: { select: { slug: true, user: { select: { email: true, name: true } } } },
        },
      });
      if (!request) throw new AuthzError("FORBIDDEN");
      if (request.status !== "FINALIZADA") {
        return { ok: false as const, error: "Vas a poder dejar tu reseña cuando el trabajo esté finalizado." };
      }

      await bloquearPuntuacion(tx, request.professionalId);
      // Con el perfil bloqueado, un doble envío ve la primera reseña y no llega al unique.
      const previa = await tx.review.findUnique({
        where: { jobRequestId: request.id },
        select: { id: true },
      });
      if (previa) return { ok: false as const, error: "Ya dejaste tu reseña de este trabajo." };

      await tx.review.create({
        data: {
          jobRequestId: request.id,
          authorId: user.id,
          professionalId: request.professionalId,
          rating: input.rating,
          comment: input.comment,
        },
      });
      await recalcularPuntuacion(tx, request.professionalId);
      return { ok: true as const, request };
    });

    if (!result.ok) return fail(result.error);

    const pro = result.request.professional;
    await getEmailProvider().send({
      to: pro.user.email,
      subject: `Tenés una reseña nueva por "${result.request.title}"`,
      text: `Hola ${pro.user.name.split(" ")[0]}:\nUn cliente contó cómo le fue con tu trabajo. Ya se ve en tu perfil.`,
    });

    revalidatePath("/cliente", "layout");
    revalidatePath("/pro", "layout");
    revalidatePath(`/profesionales/${pro.slug}`);
  } catch (err) {
    if (err instanceof AuthzError) return fail(authzMessage(err));
    console.error("[action:reviews]", err);
    return fail(GENERIC_ERROR);
  }
  redirect(`/cliente/solicitudes/${requestId}?resena=1`);
}
