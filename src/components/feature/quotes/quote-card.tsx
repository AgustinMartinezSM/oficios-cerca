import { CalendarClock, Timer } from "lucide-react";
import { Card } from "@/components/ui/card";
import { QuoteStatusBadge } from "@/components/feature/requests/status-badge";
import { ConfirmForm } from "@/components/ui/confirm-form";
import { aceptarCotizacion, rechazarCotizacion } from "@/server/actions/quotes";
import { formatMoney, formatRelativeDate } from "@/lib/format";
import { QUOTE_STATUS } from "@/lib/constants";
import type { QuoteDTO } from "@/types/dto";

/**
 * Card de cotización. viewer="cliente": muestra Aceptar/Rechazar cuando está ENVIADA.
 * viewer="pro": solo lectura con su estado.
 */
export function QuoteCard({
  quote,
  viewer,
  professionalName,
}: {
  quote: QuoteDTO;
  viewer: "cliente" | "pro";
  professionalName?: string;
}) {
  const statusInfo = QUOTE_STATUS[quote.status];
  return (
    <Card className="p-4">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-sm text-ink-500">Presupuesto {professionalName ? `de ${professionalName}` : ""}</p>
          <p className="tabular text-3xl font-extrabold text-ink-900" data-testid="quote-price">
            {formatMoney(quote.price)}
          </p>
        </div>
        <QuoteStatusBadge status={quote.status} />
      </div>

      <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink-600">{quote.description}</p>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-600">
        <span className="flex items-center gap-1.5">
          <CalendarClock aria-hidden className="size-4 text-ink-400" /> {quote.availability}
        </span>
        {quote.estimatedTime && (
          <span className="flex items-center gap-1.5">
            <Timer aria-hidden className="size-4 text-ink-400" /> {quote.estimatedTime}
          </span>
        )}
        <span className="text-ink-400">Enviado {formatRelativeDate(quote.createdAt)}</span>
      </div>

      {/* Explicación del estado en lenguaje humano (BRAND.md §10) — la ayuda del
          mapa está escrita para el PRO; al cliente el encabezado ya le explica. */}
      {viewer === "pro" && <p className="mt-2 text-xs text-ink-500">{statusInfo.help}</p>}

      {quote.rejectReason && quote.status === "RECHAZADA" && (
        <p className="mt-2 rounded-lg bg-ink-100 p-2.5 text-xs text-ink-600">
          Motivo: {quote.rejectReason}
        </p>
      )}

      {viewer === "cliente" && quote.status === "ENVIADA" && (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <ConfirmForm
            action={aceptarCotizacion}
            hidden={{ quoteId: quote.id }}
            trigger={{ label: "Aceptar cotización", variant: "primary", fullWidth: true, testid: "aceptar-cotizacion" }}
            title="¿Aceptás esta cotización?"
            description="Al aceptar, el profesional va a coordinar con vos los detalles del trabajo por mensajes."
            confirmLabel="Aceptar cotización"
            loadingLabel="Aceptando…"
          />
          <ConfirmForm
            action={rechazarCotizacion}
            hidden={{ quoteId: quote.id }}
            trigger={{ label: "Rechazar", variant: "ghost", fullWidth: true, testid: "rechazar-cotizacion" }}
            title="¿Rechazás este presupuesto?"
            description="El profesional va a poder enviarte uno nuevo si querés seguir en contacto."
            confirmLabel="Rechazar presupuesto"
            confirmVariant="danger"
            loadingLabel="Rechazando…"
            optionalField={{
              name: "rejectReason",
              label: "¿Por qué? (opcional)",
              placeholder: "Ej.: El precio supera mi presupuesto.",
            }}
          />
        </div>
      )}

      {viewer === "cliente" && quote.status === "VENCIDA" && (
        <p className="mt-3 rounded-lg bg-ink-100 p-3 text-sm text-ink-600">
          Este presupuesto venció. Si te interesa, escribile por mensajes para que lo actualice.
        </p>
      )}
    </Card>
  );
}
