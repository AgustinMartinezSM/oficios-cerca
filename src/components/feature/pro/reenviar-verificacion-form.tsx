"use client";

import { reenviarVerificacion } from "@/server/actions/professional-profile";
import { useFormAction } from "@/hooks/use-form-action";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { FormAlert } from "@/components/ui/form-alert";

export function ReenviarVerificacionForm() {
  const { state, pending, formProps } = useFormAction(reenviarVerificacion);

  if (state?.ok) {
    return (
      <FormAlert kind="success">
        ¡Listo! Tu verificación se volvió a enviar. Nuestro equipo la revisa en los próximos días.
      </FormAlert>
    );
  }

  return (
    <form {...formProps} className="space-y-3" noValidate>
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
