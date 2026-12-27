"use client";

// Avisar al equipo de un perfil o una reseña con problemas.
import { useEffect, useId, useRef } from "react";
import { Flag } from "lucide-react";
import { crearReporte } from "@/server/actions/reports";
import { useFormAction } from "@/hooks/use-form-action";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/input";
import { FormAlert } from "@/components/ui/form-alert";
import { REPORT_REASON } from "@/lib/constants";

export function ReportDialog({
  targetType,
  target,
  label,
}: {
  targetType: "PROFESIONAL" | "RESENA";
  target: string;
  label: string;
}) {
  const { state, pending, formProps } = useFormAction(crearReporte);
  const ref = useRef<HTMLDialogElement>(null);
  const id = useId();
  const errors = state && !state.ok ? state.fieldErrors : undefined;

  useEffect(() => {
    if (state?.ok) ref.current?.close();
  }, [state]);

  if (state?.ok) {
    return <FormAlert kind="success">Gracias por avisar. Nuestro equipo lo va a revisar.</FormAlert>;
  }

  return (
    <>
      <Button variant="ghost" size="sm" onClick={() => ref.current?.showModal()} data-testid={`reportar-${targetType.toLowerCase()}`}>
        <Flag aria-hidden className="size-4" /> {label}
      </Button>
      <dialog ref={ref} aria-labelledby={`${id}-titulo`}>
        <form {...formProps} className="space-y-4 p-5" noValidate>
          <input type="hidden" name="targetType" value={targetType} />
          <input type="hidden" name="target" value={target} />
          <div>
            <h2 id={`${id}-titulo`} className="text-lg font-bold text-ink-900">
              {targetType === "PROFESIONAL" ? "¿Qué pasa con este perfil?" : "¿Qué pasa con esta reseña?"}
            </h2>
            <p className="mt-1 text-sm text-ink-600">
              Lo revisa nuestro equipo. La otra persona no se entera de quién avisó.
            </p>
          </div>
          {state && !state.ok && <FormAlert>{state.error}</FormAlert>}
          <Select id={`${id}-motivo`} label="Motivo" name="reason" defaultValue="" required error={errors?.reason?.[0]}>
            <option value="" disabled>
              Elegí un motivo
            </option>
            {Object.entries(REPORT_REASON).map(([value, text]) => (
              <option key={value} value={value}>
                {text}
              </option>
            ))}
          </Select>
          <Textarea
            id={`${id}-detalle`}
            label="Contanos qué pasó"
            name="detail"
            rows={3}
            maxLength={500}
            placeholder="Ej.: Me pidió una seña por fuera y no apareció."
            error={errors?.detail?.[0]}
          />
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={() => ref.current?.close()}>
              Volver
            </Button>
            <Button type="submit" loading={pending} loadingText="Enviando…" data-testid="reporte-enviar">
              Enviar aviso
            </Button>
          </div>
        </form>
      </dialog>
    </>
  );
}
