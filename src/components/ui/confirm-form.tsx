"use client";

// Confirmación de acciones importantes (BRAND.md §7): <dialog> nativo con showModal()
// — focus-trap, Escape y backdrop sin dependencias. El dialog contiene el form real
// que ejecuta la server action; el error se muestra adentro sin cerrar.
import { useEffect, useId, useRef } from "react";
import { useFormAction } from "@/hooks/use-form-action";
import { Button, type ButtonSize, type ButtonVariant } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { FormAlert } from "@/components/ui/form-alert";
import type { ActionResult } from "@/types/actions";

export interface ConfirmFormProps {
  action: (prev: ActionResult<void> | null, formData: FormData) => Promise<ActionResult<void>>;
  hidden?: Record<string, string>;
  trigger: {
    label: string;
    variant?: ButtonVariant;
    size?: ButtonSize;
    fullWidth?: boolean;
    testid?: string;
  };
  title: string;
  /** Consecuencia en lenguaje humano ("El profesional va a dejar de verla.") */
  description: string;
  confirmLabel: string;
  confirmVariant?: ButtonVariant;
  loadingLabel?: string;
  cancelLabel?: string;
  /** Campo de texto dentro del dialog (ej. motivo del rechazo) */
  field?: { name: string; label: string; placeholder?: string; required?: boolean };
  onSuccessMessage?: string;
}

export function ConfirmForm({
  action,
  hidden = {},
  trigger,
  title,
  description,
  confirmLabel,
  confirmVariant = "primary",
  loadingLabel = "Enviando…",
  cancelLabel = "Volver",
  field,
  onSuccessMessage,
}: ConfirmFormProps) {
  const { state, pending, formProps } = useFormAction(action);
  const ref = useRef<HTMLDialogElement>(null);
  // Una misma página monta varios ConfirmForm (aceptar/rechazar/cancelar): el id del
  // título debe ser único o aria-labelledby apunta al diálogo equivocado.
  const titleId = useId();

  useEffect(() => {
    if (state?.ok) ref.current?.close();
  }, [state]);

  return (
    <>
      <Button
        variant={trigger.variant ?? "primary"}
        size={trigger.size}
        fullWidth={trigger.fullWidth}
        onClick={() => ref.current?.showModal()}
        data-testid={trigger.testid}
      >
        {trigger.label}
      </Button>
      {state?.ok && onSuccessMessage && <FormAlert kind="success">{onSuccessMessage}</FormAlert>}
      <dialog ref={ref} aria-labelledby={titleId}>
        <form {...formProps} className="space-y-4 p-5" noValidate>
          {Object.entries(hidden).map(([name, value]) => (
            <input key={name} type="hidden" name={name} value={value} />
          ))}
          <div>
            <h2 id={titleId} className="text-lg font-bold text-ink-900">
              {title}
            </h2>
            <p className="mt-1 text-sm text-ink-600">{description}</p>
          </div>
          {field && (
            <Textarea
              id={`${titleId}-${field.name}`}
              label={field.label}
              name={field.name}
              rows={2}
              required={field.required}
              placeholder={field.placeholder}
              error={state && !state.ok ? state.fieldErrors?.[field.name]?.[0] : undefined}
            />
          )}
          {state && !state.ok && <FormAlert>{state.error}</FormAlert>}
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button type="button" variant="ghost" onClick={() => ref.current?.close()}>
              {cancelLabel}
            </Button>
            <Button
              type="submit"
              variant={confirmVariant}
              loading={pending}
              loadingText={loadingLabel}
              data-testid={trigger.testid ? `${trigger.testid}-confirmar` : undefined}
            >
              {confirmLabel}
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
