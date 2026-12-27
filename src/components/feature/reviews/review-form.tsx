"use client";

import { publicarResena } from "@/server/actions/reviews";
import { useFormAction } from "@/hooks/use-form-action";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { FormAlert } from "@/components/ui/form-alert";
import { StarInput } from "./star-input";

export function ReviewForm({ jobRequestId, publicName }: { jobRequestId: string; publicName: string }) {
  const { state, pending, formProps } = useFormAction(publicarResena);
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form {...formProps} className="space-y-4" noValidate>
      <input type="hidden" name="jobRequestId" value={jobRequestId} />
      {state && !state.ok && <FormAlert>{state.error}</FormAlert>}
      <StarInput name="rating" legend="¿Qué puntaje le ponés?" error={errors?.rating?.[0]} />
      <Textarea
        id="resena-comentario"
        label="Contá cómo te fue"
        name="comment"
        rows={4}
        maxLength={600}
        required
        placeholder="¿Cumplió con el horario y el precio? ¿Cómo quedó el trabajo?"
        hint={`Se publica en su perfil como ${publicName} y no se puede editar después.`}
        error={errors?.comment?.[0]}
        data-testid="resena-comentario"
      />
      <Button type="submit" loading={pending} loadingText="Publicando…" data-testid="resena-publicar">
        Publicar reseña
      </Button>
    </form>
  );
}
