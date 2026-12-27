import Link from "next/link";
import { CalendarDays, Timer } from "lucide-react";
import { clsx } from "clsx";
import { Cartel } from "@/components/feature/cartel/cartel";
import { buttonStyles } from "@/components/ui/button";
import { RatingStars } from "@/components/ui/rating-stars";
import { formatMoney } from "@/lib/format";
import type { ComparisonOptionDTO } from "@/types/dto";
import { AcceptQuoteForm } from "./accept-quote-form";

interface CompareCardProps {
  option: ComparisonOptionDTO;
  chosen: boolean;
  canAccept: boolean;
  lowest: boolean;
  closesOthers: boolean;
}

/** Cuatro filas fijas (quién, precio, cuándo, qué incluye) más las acciones. */
export function CompareCard({ option: o, chosen, canAccept, lowest, closesOthers }: CompareCardProps) {
  const { professional: p, quote } = o;
  const waiting = o.status === "ABIERTA" && !quote;
  const closed = !chosen && !canAccept && !waiting;
  const note = stateNote(o, chosen, lowest);
  return (
    <li
      id={o.requestId}
      data-testid="comparar-opcion"
      className="grid scroll-mt-20 gap-3.5 lg:row-span-5 lg:grid-rows-subgrid"
    >
      <div>
        <h2>
          <Link href={`/profesionales/${p.slug}`} className="block rounded-md">
            <Cartel
              pro={p.sign}
              className={clsx(
                "cuelga-al-pasar mx-auto block h-auto w-full max-w-sm lg:max-w-none",
                closed && "opacity-45 grayscale"
              )}
            />
          </Link>
        </h2>
        <RatingStars avg={p.ratingAvg} count={p.ratingCount} />
      </div>

      <div>
        {quote ? (
          <p className={clsx("font-display text-3xl", closed ? "text-ink-500" : "text-ink-900")}>
            {formatMoney(quote.price)}
          </p>
        ) : (
          <p className="text-ink-600">{waiting ? "Todavía no respondió." : "No llegó a responder."}</p>
        )}
        {note && (
          <p className={clsx("font-semibold", chosen || lowest ? "text-trust-700" : "text-ink-600")}>{note}</p>
        )}
      </div>

      <div className="space-y-1.5 font-medium text-ink-800">
        {quote && (
          <>
            <p className="flex items-start gap-2">
              <CalendarDays aria-hidden className="mt-0.5 size-5 shrink-0 text-brand-600" /> {quote.availability}
            </p>
            {quote.estimatedTime && (
              <p className="flex items-start gap-2">
                <Timer aria-hidden className="mt-0.5 size-5 shrink-0 text-brand-600" /> {quote.estimatedTime}
              </p>
            )}
          </>
        )}
      </div>

      <p className="whitespace-pre-wrap leading-relaxed text-ink-600">{quote?.description}</p>

      <div className="flex flex-col gap-2.5 self-end">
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

function stateNote(o: ComparisonOptionDTO, chosen: boolean, lowest: boolean): string | null {
  if (chosen) return "Tu elegido";
  if (o.notChosen) return "No elegido";
  if (o.status === "CANCELADA") return "Cancelado";
  if (o.quote?.status === "RECHAZADA") return "Lo rechazaste";
  if (o.quote?.status === "VENCIDA") return "Vencido";
  return lowest ? "El precio más bajo" : null;
}
