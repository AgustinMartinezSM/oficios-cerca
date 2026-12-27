"use client";

import { useEffect } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw, Send } from "lucide-react";
import { enviarMensaje, marcarMensajesLeidos } from "@/server/actions/messages";
import { useFormAction } from "@/hooks/use-form-action";
import { Button } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";

/** Input de mensaje: se vacía al enviarse y conserva el texto si falla. */
export function MessageComposer({ jobRequestId }: { jobRequestId: string }) {
  const { state, pending, formProps } = useFormAction(enviarMensaje);

  return (
    <form {...formProps} className="space-y-2" noValidate>
      {state && !state.ok && <FormAlert>{state.error}</FormAlert>}
      <input type="hidden" name="jobRequestId" value={jobRequestId} />
      <div className="flex items-end gap-2">
        <label htmlFor="mensaje-body" className="sr-only">
          Escribí tu mensaje
        </label>
        <textarea
          id="mensaje-body"
          name="body"
          rows={2}
          required
          maxLength={1000}
          placeholder="Escribí tu mensaje…"
          className="min-h-11 flex-1 resize-y rounded-lg border border-ink-300 bg-white px-3 py-2.5 text-[15px] text-ink-800 placeholder:text-ink-400"
          data-testid="mensaje-input"
        />
        <Button type="submit" loading={pending} aria-label="Enviar mensaje" data-testid="mensaje-enviar">
          <Send aria-hidden className="size-4" />
          <span className="hidden sm:inline">Enviar</span>
        </Button>
      </div>
    </form>
  );
}

/** Botón de actualización manual (sin realtime en MVP — decisión ratificada #7). */
export function RefreshMessages() {
  const router = useRouter();
  return (
    <button
      type="button"
      onClick={() => router.refresh()}
      className="inline-flex min-h-9 items-center gap-1.5 rounded-lg px-2 text-xs font-medium text-ink-600 hover:bg-ink-100 hover:text-ink-800"
    >
      <RefreshCw aria-hidden className="size-3.5" />
      Actualizar mensajes
    </button>
  );
}

/** Marca los mensajes ajenos como leídos al abrir el hilo (una vez por montaje). */
export function MarkReadOnMount({ jobRequestId }: { jobRequestId: string }) {
  useEffect(() => {
    const fd = new FormData();
    fd.set("jobRequestId", jobRequestId);
    void marcarMensajesLeidos(fd);
  }, [jobRequestId]);
  return null;
}
