"use client";

import { useEffect, useId, useRef } from "react";
import { resolverReporte } from "@/server/actions/admin";
import { useFormAction } from "@/hooks/use-form-action";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/input";
import { FormAlert } from "@/components/ui/form-alert";

type Decision = "OCULTAR_RESENA" | "QUITAR_VERIFICACION" | "SIN_CAMBIOS" | "DESCARTAR";

const DECISIONS: Record<Decision, { label: string; help: string }> = {
  OCULTAR_RESENA: {
    label: "Ocultar la reseña",
    help: "Sale del perfil y el promedio se recalcula. La podés volver a publicar.",
  },
  QUITAR_VERIFICACION: {
    label: "Quitarle la chapita de Verificado",
    help: "El perfil sigue publicado. El profesional lee tu nota y puede volver a pedirla.",
  },
  SIN_CAMBIOS: { label: "Resolver sin cambiar nada", help: "Ya se arregló o lo hablaste con las partes." },
  DESCARTAR: { label: "Descartar el reporte", help: "No había ningún problema." },
};

export function ResolveReportForm({ reportId, decisions }: { reportId: string; decisions: Decision[] }) {
  const { state, pending, formProps } = useFormAction(resolverReporte);
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  useEffect(() => {
    if (state?.ok) ref.current?.close();
  }, [state]);

  return (
    <>
      <Button size="sm" onClick={() => ref.current?.showModal()} data-testid="resolver-reporte">
        Decidir qué hacer
      </Button>
      <dialog ref={ref} aria-labelledby={`${id}-titulo`}>
        <form {...formProps} className="space-y-4 p-5" noValidate>
          <input type="hidden" name="reportId" value={reportId} />
          <h2 id={`${id}-titulo`} className="font-display text-xl text-ink-900">
            ¿Qué hacemos con este reporte?
          </h2>
          {state && !state.ok && <FormAlert>{state.error}</FormAlert>}
          <fieldset className="space-y-2">
            <legend className="sr-only">Decisión</legend>
            {decisions.map((d) => (
              <label
                key={d}
                className="flex cursor-pointer items-start gap-2.5 rounded-lg border border-ink-200 p-3 has-checked:border-brand-600 has-checked:bg-brand-50"
              >
                <input type="radio" name="decision" value={d} className="mt-1 accent-brand-600" />
                <span>
                  <span className="block text-sm font-semibold text-ink-900">{DECISIONS[d].label}</span>
                  <span className="block text-xs text-ink-600">{DECISIONS[d].help}</span>
                </span>
              </label>
            ))}
            {errors?.decision && (
              <p className="text-xs font-medium text-danger" role="alert" data-field-error tabIndex={-1}>
                {errors.decision[0]}
              </p>
            )}
          </fieldset>
          <Textarea
            id={`${id}-nota`}
            label="¿Por qué?"
            name="resolutionNote"
            rows={2}
            required
            placeholder="Ej.: Le pedimos la matrícula y no la pudo mostrar."
            error={errors?.resolutionNote?.[0]}
            data-testid="reporte-nota"
          />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={() => ref.current?.close()}>
              Volver
            </Button>
            <Button type="submit" loading={pending} loadingText="Guardando…" data-testid="resolver-confirmar">
              Guardar decisión
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
