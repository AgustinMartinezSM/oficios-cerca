"use client";

// Cotizar / re-cotizar: dialog nativo con el form completo (vista del profesional).
import { useActionState, useEffect, useRef } from "react";
import { FileText } from "lucide-react";
import { enviarCotizacion } from "@/server/actions/quotes";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { FormAlert } from "@/components/ui/form-alert";
import type { ActionResult } from "@/types/actions";

export function QuoteFormDialog({
  jobRequestId,
  requote,
}: {
  jobRequestId: string;
  /** true cuando ya hubo una cotización rechazada/vencida (cambia el copy) */
  requote?: boolean;
}) {
  const [state, formAction, pending] = useActionState<ActionResult<void> | null, FormData>(
    enviarCotizacion,
    null
  );
  const ref = useRef<HTMLDialogElement>(null);

  useEffect(() => {
    if (state?.ok) ref.current?.close();
  }, [state]);

  return (
    <>
      <Button onClick={() => ref.current?.showModal()} fullWidth data-testid="abrir-cotizar">
        <FileText aria-hidden className="size-4" />
        {requote ? "Enviar un presupuesto actualizado" : "Enviar cotización"}
      </Button>
      {state?.ok && (
        <FormAlert kind="success">
          Cotización enviada. Le avisamos al cliente — te va a responder por acá.
        </FormAlert>
      )}
      <dialog ref={ref} aria-labelledby="cotizar-titulo">
        <form action={formAction} className="space-y-4 p-5" noValidate>
          <input type="hidden" name="jobRequestId" value={jobRequestId} />
          <div>
            <h2 id="cotizar-titulo" className="text-lg font-bold text-ink-900">
              {requote ? "Presupuesto actualizado" : "Tu presupuesto"}
            </h2>
            <p className="mt-1 text-sm text-ink-600">
              El cliente ve exactamente lo que escribas acá. Tiene 7 días de validez.
            </p>
          </div>
          {state && !state.ok && <FormAlert>{state.error}</FormAlert>}
          <Input
            id="quote-price"
            label="Precio total"
            name="price"
            type="number"
            inputMode="numeric"
            min={1}
            required
            placeholder="Ej.: 85000"
            hint="En pesos, sin puntos ni comas."
            error={state && !state.ok ? state.fieldErrors?.price?.[0] : undefined}
            data-testid="quote-price-input"
          />
          <Textarea
            id="quote-description"
            label="¿Qué incluye el precio?"
            name="description"
            rows={3}
            required
            placeholder="Ej.: Materiales, mano de obra y garantía de 6 meses. No incluye pintura de terminación."
            error={state && !state.ok ? state.fieldErrors?.description?.[0] : undefined}
            data-testid="quote-description-input"
          />
          <Input
            id="quote-availability"
            label="¿Cuándo podés ir?"
            name="availability"
            required
            placeholder="Ej.: El jueves a la mañana, o coordinamos."
            error={state && !state.ok ? state.fieldErrors?.availability?.[0] : undefined}
            data-testid="quote-availability-input"
          />
          <Input
            id="quote-estimatedTime"
            label="Tiempo estimado de trabajo (opcional)"
            name="estimatedTime"
            placeholder="Ej.: 2 días"
            error={state && !state.ok ? state.fieldErrors?.estimatedTime?.[0] : undefined}
          />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="ghost" onClick={() => ref.current?.close()}>
              Volver
            </Button>
            <Button type="submit" loading={pending} loadingText="Enviando…" data-testid="quote-submit">
              Enviar cotización
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
