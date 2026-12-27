import Link from "next/link";
import { MessageCircle } from "lucide-react";
import { Card } from "@/components/ui/card";
import { QuoteStatusBadge, RequestStatusBadge, UrgencyBadge } from "./status-badge";
import { formatRelativeDate } from "@/lib/format";
import type { JobRequestCardDTO } from "@/types/dto";

/** Un pedido en el panel del profesional. */
export function JobRequestCard({ request: r, href }: { request: JobRequestCardDTO; href: string }) {
  const open = r.status === "ABIERTA" || r.status === "COTIZADA";
  const stale = open && (r.quoteStatus === "RECHAZADA" || r.quoteStatus === "VENCIDA");
  return (
    <Card className="relative p-4 transition-shadow hover:shadow-raised">
      <div className="flex items-start justify-between gap-3">
        <h3 className="text-lg font-semibold leading-snug text-ink-900">
          <Link href={href} className="after:absolute after:inset-0 after:content-['']" data-testid="request-card-link">
            {r.title}
          </Link>
        </h3>
        {r.unreadMessages > 0 && (
          <span className="flex shrink-0 items-center gap-1 rounded-full bg-brand-600 px-2 py-1 text-xs font-semibold text-white">
            <MessageCircle aria-hidden className="size-3.5" />
            {r.unreadMessages}
            <span className="sr-only"> mensajes sin leer</span>
          </span>
        )}
      </div>
      <p className="mt-0.5 text-[15px] text-ink-600">
        Pedido por {r.counterpartName.split(" ")[0]}, {formatRelativeDate(r.createdAt)}
      </p>
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {stale ? (
          <QuoteStatusBadge status={r.quoteStatus!} />
        ) : (
          <RequestStatusBadge status={r.status} notChosen={r.notChosen} />
        )}
        <UrgencyBadge urgency={r.urgency} />
      </div>
      <p className="mt-2 text-sm text-ink-600">
        {r.categoryName} en {r.cityName}
      </p>
    </Card>
  );
}
