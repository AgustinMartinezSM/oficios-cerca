"use client";

import { useActionState, useOptimistic, startTransition } from "react";
import { Heart } from "lucide-react";
import { clsx } from "clsx";
import { toggleFavorito, type ToggleFavoritoData } from "@/server/actions/favorites";
import type { ActionResult } from "@/types/actions";

/** Corazón de favorito (solo clientes logueados) con actualización optimista. */
export function FavoriteButton({ proSlug, initial }: { proSlug: string; initial: boolean }) {
  const [state, formAction] = useActionState<ActionResult<ToggleFavoritoData> | null, FormData>(
    toggleFavorito,
    null
  );
  const current = state?.ok ? state.data.isFavorite : initial;
  const [optimistic, setOptimistic] = useOptimistic(current);

  return (
    <form
      action={(fd) => {
        startTransition(() => setOptimistic(!optimistic));
        formAction(fd);
      }}
    >
      <input type="hidden" name="proSlug" value={proSlug} />
      <button
        type="submit"
        aria-pressed={optimistic}
        aria-label={optimistic ? "Quitar de favoritos" : "Guardar en favoritos"}
        title={optimistic ? "Quitar de favoritos" : "Guardar en favoritos"}
        className="flex size-11 items-center justify-center rounded-full border border-ink-200 bg-white text-ink-500 transition-colors hover:border-brand-300 hover:text-brand-600"
        data-testid="favorito-toggle"
      >
        <Heart aria-hidden className={clsx("size-5", optimistic && "fill-brand-600 text-brand-600")} />
      </button>
      {state && !state.ok && <p className="mt-1 text-xs text-danger">{state.error}</p>}
    </form>
  );
}
