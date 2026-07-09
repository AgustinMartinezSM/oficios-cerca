"use client";

import { useActionState } from "react";
import { reenviarVerificacion } from "@/server/actions/professional-profile";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { FormAlert } from "@/components/ui/form-alert";
import type { ActionResult } from "@/types/actions";

export function ReenviarVerificacionForm() {
  const [state, formAction, pending] = useActionState<ActionResult<void> | null, FormData>(
    reenviarVerificacion,
    null
  );

  if (state?.ok) {
    return (
      <FormAlert kind="success">
        ¡Listo! Tu verificación se volvió a enviar. Nuestro equipo la revisa en los próximos días.
      </FormAlert>
    );
  }

  return (
    <form action={formAction} className="space-y-3" noValidate>
      {state && !state.ok && <FormAlert>{state.error}</FormAlert>}
      <Textarea
        id="reenviar-mensaje"
        label="¿Qué corregiste? (opcional)"
        name="message"
        rows={2}
        placeholder="Ej.: Actualicé el número de matrícula."
        hint="Este mensaje lo lee el equipo que revisa tu verificación."
      />
      <Button type="submit" variant="secondary" loading={pending} loadingText="Enviando…">
        Reenviar verificación
      </Button>
    </form>
  );
}
