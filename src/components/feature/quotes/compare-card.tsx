import Link from "next/link";
import { BadgeCheck, CalendarClock, Timer } from "lucide-react";
import { clsx } from "clsx";
import { Badge } from "@/components/ui/badge";
import { buttonStyles } from "@/components/ui/button";
import { RatingStars } from "@/components/ui/rating-stars";
import { formatMoney } from "@/lib/format";
import type { ComparisonOptionDTO } from "@/types/dto";
import { AcceptQuoteForm } from "./accept-quote-form";

/** Cuatro filas fijas (quién, precio, cuándo, qué incluye) más las acciones. */
export function CompareCard({
  option: o,
  chosen,
  canAccept,
  lowest,
  closesOthers,
}: {
  option: ComparisonOptionDTO;
  chosen: boolean;
  canAccept: boolean;
  lowest: boolean;
  closesOthers: boolean;
}) {
  const { professional: p, quote } = o;
  const closed = !chosen && !canAccept;
  return (
    <li
      id={o.requestId}
      data-testid="comparar-opcion"
      className={clsx(
        "scroll-mt-20 rounded-xl border bg-white p-4 shadow-card",
        "grid gap-3 lg:row-span-5 lg:grid-rows-subgrid",
        chosen ? "border-2 border-trust-600" : "border-ink-200"
      )}
    >
      <div>
        <h2 className="flex items-start gap-1 font-semibold leading-snug text-ink-900">
          <Link href={`/profesionales/${p.slug}`} className="hover:text-brand-600">
            {p.businessName}
          </Link>
          {p.verified && (
            <BadgeCheck role="img" aria-label="Verificado" className="mt-0.5 size-4 shrink-0 text-trust-600" />
          )}
        </h2>
        <RatingStars avg={p.ratingAvg} count={p.ratingCount} />
      </div>

      <div>
        {quote ? (
          <p className={clsx("tabular text-2xl font-extrabold", closed ? "text-ink-500" : "text-ink-900")}>
            {formatMoney(quote.price)}
          </p>
        ) : (
          <p className="text-sm text-ink-600">
            {o.status === "ABIERTA" ? "Todavía no respondió." : "No llegó a responder."}
          </p>
        )}
        <StateBadge option={o} chosen={chosen} lowest={lowest} />
      </div>

      <div className="space-y-1 text-sm text-ink-800">
        {quote && (
          <>
            <p className="flex items-start gap-1.5">
              <CalendarClock aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-500" /> {quote.availability}
            </p>
            {quote.estimatedTime && (
              <p className="flex items-start gap-1.5">
                <Timer aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-500" /> {quote.estimatedTime}
              </p>
            )}
          </>
        )}
      </div>

      <p className="whitespace-pre-wrap text-sm leading-relaxed text-ink-600">{quote?.description}</p>

      <div className="flex flex-col gap-2 self-end">
        {canAccept && quote && (
          <AcceptQuoteForm quoteId={quote.id} closesOthers={closesOthers} label="Aceptar este" />
        )}
        <Link
          href={`/cliente/solicitudes/${o.requestId}`}
          className={buttonStyles({ variant: chosen ? "primary" : "secondary", fullWidth: true })}
          data-testid="comparar-detalle"
        >
          {o.notChosen || o.status === "CANCELADA" ? "Ver detalle" : "Ver y escribirle"}
          {o.unreadMessages > 0 && (
            <span className="tabular rounded-full bg-brand-600 px-1.5 text-xs font-bold leading-5 text-white">
              {o.unreadMessages}
              <span className="sr-only"> mensajes sin leer</span>
            </span>
          )}
        </Link>
      </div>
    </li>
  );
}

function StateBadge({
  option: o,
  chosen,
  lowest,
}: {
  option: ComparisonOptionDTO;
  chosen: boolean;
  lowest: boolean;
}) {
  if (chosen) return <Badge colorClasses="bg-trust-50 text-trust-700">Tu elegido</Badge>;
  if (o.notChosen) return <Badge colorClasses="bg-ink-100 text-ink-600">No elegido</Badge>;
  if (o.status === "CANCELADA") return <Badge colorClasses="bg-ink-100 text-ink-600">Cancelado</Badge>;
  if (o.quote?.status === "RECHAZADA") return <Badge colorClasses="bg-ink-100 text-ink-600">Lo rechazaste</Badge>;
  if (o.quote?.status === "VENCIDA") return <Badge colorClasses="bg-ink-100 text-ink-600">Vencido</Badge>;
  if (lowest) return <Badge colorClasses="bg-trust-50 text-trust-700">El precio más bajo</Badge>;
  return null;
}
