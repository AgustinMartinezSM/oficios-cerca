import { CalendarClock, Timer } from "lucide-react";
import { Card } from "@/components/ui/card";
import { QuoteStatusBadge } from "@/components/feature/requests/status-badge";
import { ConfirmForm } from "@/components/ui/confirm-form";
import { AcceptQuoteForm } from "./accept-quote-form";
import { rechazarCotizacion } from "@/server/actions/quotes";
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
  closesOthers = false,
}: {
  quote: QuoteDTO;
  viewer: "cliente" | "pro";
  professionalName?: string;
  /** Aceptar este cierra el pedido a los otros profesionales */
  closesOthers?: boolean;
}) {
  const statusInfo = QUOTE_STATUS[quote.status];
  return (
    <Card className="p-4">
      <div className="flex flex-wrap items-start justify-between gap-x-3 gap-y-1">
        <div>
          <p className="text-ink-600">Presupuesto {professionalName ? `de ${professionalName}` : ""}</p>
          <p className="font-display whitespace-nowrap text-3xl sm:text-4xl text-ink-900" data-testid="quote-price">
            {formatMoney(quote.price)}
          </p>
        </div>
        {!(viewer === "cliente" && quote.status === "ENVIADA") && <QuoteStatusBadge status={quote.status} />}
      </div>

      <p className="mt-3 whitespace-pre-wrap leading-relaxed text-ink-800">{quote.description}</p>

      <div className="mt-3 flex flex-wrap gap-x-4 gap-y-1.5 text-ink-800">
        <span className="flex items-center gap-1.5">
          <CalendarClock aria-hidden className="size-5 text-brand-600" /> {quote.availability}
        </span>
        {quote.estimatedTime && (
          <span className="flex items-center gap-1.5">
            <Timer aria-hidden className="size-5 text-brand-600" /> {quote.estimatedTime}
          </span>
        )}
        <span className="text-ink-600">Enviado {formatRelativeDate(quote.createdAt)}</span>
      </div>

      {/* Explicación del estado en lenguaje humano (BRAND.md §10) — la ayuda del
          mapa está escrita para el PRO; al cliente el encabezado ya le explica. */}
      {viewer === "pro" && <p className="mt-2 text-sm text-ink-600">{statusInfo.help}</p>}

      {quote.rejectReason && quote.status === "RECHAZADA" && (
        <p className="mt-2 rounded-lg bg-ink-100 p-2.5 text-sm text-ink-600">
          Motivo: {quote.rejectReason}
        </p>
      )}

      {viewer === "cliente" && quote.status === "ENVIADA" && (
        <div className="mt-4 flex flex-col gap-2 sm:flex-row">
          <AcceptQuoteForm quoteId={quote.id} closesOthers={closesOthers} />
          <ConfirmForm
            action={rechazarCotizacion}
            hidden={{ quoteId: quote.id }}
            trigger={{ label: "Rechazar", variant: "ghost", fullWidth: true, testid: "rechazar-cotizacion" }}
            title="¿Rechazás este presupuesto?"
            description="El profesional va a poder enviarte uno nuevo si querés seguir en contacto."
            confirmLabel="Rechazar presupuesto"
            confirmVariant="danger"
            loadingLabel="Rechazando…"
            field={{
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
