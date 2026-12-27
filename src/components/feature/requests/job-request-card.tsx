import Link from "next/link";
import { MapPin, MessageCircle, Tag } from "lucide-react";
import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { QuoteStatusBadge, RequestStatusBadge, UrgencyBadge } from "./status-badge";
import { formatRelativeDate } from "@/lib/format";
import type { JobRequestCardDTO } from "@/types/dto";

export function JobRequestCard({
  request,
  href,
  viewer,
}: {
  request: JobRequestCardDTO;
  href: string;
  viewer: "cliente" | "pro";
}) {
  return (
    <Card className="relative p-4 transition-shadow hover:shadow-raised">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h3 className="font-semibold leading-snug text-ink-900">
            <Link href={href} className="after:absolute after:inset-0 after:content-['']" data-testid="request-card-link">
              {request.title}
            </Link>
          </h3>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            <RequestStatusBadge status={request.status} notChosen={request.notChosen} />
            <UrgencyBadge urgency={request.urgency} />
            {viewer === "pro" && request.quoteStatus && !request.notChosen && <QuoteStatusBadge status={request.quoteStatus} />}
          </div>
          <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-sm text-ink-500">
            <span className="flex items-center gap-1">
              <Tag aria-hidden className="size-3.5" /> {request.categoryName}
            </span>
            <span className="flex items-center gap-1">
              <MapPin aria-hidden className="size-3.5" /> {request.cityName}
            </span>
            <span>{formatRelativeDate(request.createdAt)}</span>
          </p>
          <p className="mt-1.5 flex items-center gap-2 text-sm text-ink-600">
            <Avatar name={request.counterpartName} imageUrl={request.counterpartAvatarUrl} size="sm" />
            {viewer === "cliente" ? request.counterpartName : `Pedido por ${request.counterpartName.split(" ")[0]}`}
          </p>
        </div>
        {request.unreadMessages > 0 && (
          <span
            className="flex items-center gap-1 rounded-full bg-brand-50 px-2 py-1 text-xs font-semibold text-brand-700"
            aria-label={`${request.unreadMessages} mensajes sin leer`}
          >
            <MessageCircle aria-hidden className="size-3.5" />
            {request.unreadMessages}
          </span>
        )}
      </div>
    </Card>
  );
}
