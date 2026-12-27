import Link from "next/link";
import { MapPin, MessageCircle, Scale, Tag } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { formatRelativeDate } from "@/lib/format";
import type { ClientRequestEntry } from "@/lib/job-request-group";
import { JobRequestCard } from "./job-request-card";

/** Entrada de la lista del cliente: una solicitud, o un pedido a varios que todavía compara. */
export function ClientRequestEntryCard({ entry }: { entry: ClientRequestEntry }) {
  if (entry.kind === "single") {
    const r = entry.request;
    return <JobRequestCard request={r} href={`/cliente/solicitudes/${r.id}`} viewer="cliente" />;
  }
  const { requests, groupId } = entry;
  const first = requests[0]!;
  const answered = requests.filter((r) => r.quoteStatus === "ENVIADA").length;
  const unread = requests.reduce((sum, r) => sum + r.unreadMessages, 0);

  return (
    <Card className="relative p-4 transition-shadow hover:shadow-raised">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold leading-snug text-ink-900">
            <Link
              href={`/cliente/solicitudes/comparar/${groupId}`}
              className="after:absolute after:inset-0 after:content-['']"
              data-testid="grupo-card-link"
            >
              {first.title}
            </Link>
          </h3>
          <div className="mt-1.5">
            <Badge colorClasses={answered > 0 ? "bg-brand-50 text-brand-700" : "bg-info-soft text-info"}>
              <Scale aria-hidden className="size-3.5" />
              {answered === 0
                ? `Esperando ${requests.length} presupuestos`
                : `${answered} de ${requests.length} presupuestos`}
            </Badge>
          </div>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-500">
            <span className="flex items-center gap-1">
              <Tag aria-hidden className="size-3.5" /> {first.categoryName}
            </span>
            <span className="flex items-center gap-1">
              <MapPin aria-hidden className="size-3.5" /> {first.cityName}
            </span>
            <span>{formatRelativeDate(first.createdAt)}</span>
          </p>
          <p className="mt-1.5 text-sm text-ink-600">
            {requests.map((r) => r.counterpartName).join(" · ")}
          </p>
        </div>
        {unread > 0 && (
          <span
            className="flex items-center gap-1 rounded-full bg-brand-50 px-2 py-1 text-xs font-semibold text-brand-700"
          >
            <MessageCircle aria-hidden className="size-3.5" />
            {unread}
            <span className="sr-only"> mensajes sin leer</span>
          </span>
        )}
      </div>
    </Card>
  );
}
