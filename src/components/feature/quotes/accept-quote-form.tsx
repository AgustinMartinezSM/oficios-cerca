import { ConfirmForm } from "@/components/ui/confirm-form";
import { aceptarCotizacion } from "@/server/actions/quotes";

export function AcceptQuoteForm({
  quoteId,
  closesOthers,
  label = "Aceptar este presupuesto",
}: {
  quoteId: string;
  /** Aceptar este cierra el pedido a los otros profesionales */
  closesOthers: boolean;
  label?: string;
}) {
  return (
    <ConfirmForm
      action={aceptarCotizacion}
      hidden={{ quoteId }}
      trigger={{ label, variant: "primary", fullWidth: true, testid: "aceptar-cotizacion" }}
      title="¿Aceptás este presupuesto?"
      description={
        "Al aceptar, el profesional va a coordinar con vos los detalles del trabajo por mensajes." +
        (closesOthers ? " A los demás les avisamos que elegiste otro presupuesto." : "")
      }
      confirmLabel="Sí, aceptar"
      loadingLabel="Aceptando…"
    />
  );
}
