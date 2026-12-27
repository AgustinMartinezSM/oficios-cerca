import Link from "next/link";
import { MessageCircle, Scale } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { Cartel } from "@/components/feature/cartel/cartel";
import { formatMoney, formatRelativeDate } from "@/lib/format";
import type { ClientRequestEntry } from "@/lib/job-request-group";
import type { JobRequestCardDTO } from "@/types/dto";
import { QuoteStatusBadge, RequestStatusBadge, UrgencyBadge } from "./status-badge";

function Signs({ requests, className }: { requests: JobRequestCardDTO[]; className: string }) {
  return (
    <div aria-hidden className="flex shrink-0 gap-3">
      {requests.map((r) => r.sign && <Cartel key={r.id} pro={r.sign} className={className} />)}
    </div>
  );
}

/** Entrada de la lista del cliente: un pedido, o un pedido a varios que todavía compara. */
export function ClientRequestEntryCard({ entry }: { entry: ClientRequestEntry }) {
  const isGroup = entry.kind === "group";
  const requests = isGroup ? entry.requests : [entry.request];
  const first = requests[0]!;
  const prices = requests.flatMap((r) => (r.quoteStatus === "ENVIADA" && r.quotePrice !== null ? [r.quotePrice] : []));
  // Un presupuesto ya aceptado sigue siendo el precio del trabajo
  const agreed = !isGroup && first.quoteStatus === "ACEPTADA" ? first.quotePrice : null;
  const price = agreed ?? (prices.length > 0 ? Math.min(...prices) : null);
  const expired = !isGroup && first.status === "COTIZADA" && first.quoteStatus === "VENCIDA";
  const unread = requests.reduce((sum, r) => sum + r.unreadMessages, 0);

  return (
    <Card
      className={
        isGroup
          ? "relative space-y-3 p-4 transition-shadow hover:shadow-raised"
          : "relative flex items-start gap-4 p-4 transition-shadow hover:shadow-raised"
      }
    >
      {!isGroup && <Signs requests={requests} className="block h-auto w-24 sm:w-36" />}
      <div className="min-w-0 flex-1">
        <div className="flex items-start justify-between gap-3">
          <h3 className="text-lg font-semibold leading-snug text-ink-900">
            <Link
              href={
                isGroup ? `/cliente/solicitudes/comparar/${entry.groupId}` : `/cliente/solicitudes/${first.id}`
              }
              className="after:absolute after:inset-0 after:content-['']"
              data-testid={isGroup ? "grupo-card-link" : "request-card-link"}
            >
              {first.title}
            </Link>
          </h3>
          {unread > 0 && (
            <span className="flex shrink-0 items-center gap-1 rounded-full bg-brand-600 px-2 py-1 text-xs font-semibold text-white">
              <MessageCircle aria-hidden className="size-3.5" />
              {unread}
              <span className="sr-only"> mensajes sin leer</span>
            </span>
          )}
        </div>
        <p className="mt-0.5 text-[15px] text-ink-600">
          {requests.map((r) => r.counterpartName).join(", ")}
        </p>
        <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1.5">
          {price !== null && (
            <p className="font-display text-xl text-ink-900">
              {isGroup && prices.length > 1 && (
                <span className="font-sans text-[15px] font-medium text-ink-600">Desde </span>
              )}
              {formatMoney(price)}
            </p>
          )}
          {isGroup ? (
            <Badge colorClasses={prices.length > 0 ? "bg-brand-50 text-brand-700" : "bg-info-soft text-info"}>
              <Scale aria-hidden className="size-3.5" />
              {prices.length === 0
                ? `Esperando ${requests.length} precios`
                : `${prices.length} de ${requests.length} te pasaron precio`}
            </Badge>
          ) : expired ? (
            <QuoteStatusBadge status="VENCIDA" />
          ) : (
            <RequestStatusBadge status={first.status} viewer="cliente" />
          )}
          <UrgencyBadge urgency={first.urgency} />
        </div>
        <p className="mt-2 text-sm text-ink-600">
          {first.categoryName} en {first.cityName}, {formatRelativeDate(first.createdAt)}
        </p>
      </div>
      {isGroup && <Signs requests={requests} className="block h-auto w-full min-w-0 max-w-36" />}
    </Card>
  );
}
