import {
  BadgeCheck,
  CheckCircle,
  Clock,
  FileText,
  Handshake,
  HardHat,
  MailOpen,
  Send,
  XCircle,
  Zap,
  type LucideIcon,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { JOB_REQUEST_STATUS, NOT_CHOSEN_STATUS, QUOTE_STATUS } from "@/lib/constants";
import type { JobRequestStatusValue, QuoteStatusValue } from "@/types/dto";

// El estado nunca depende solo del color: color + texto + icono (BRAND.md §11).
const ICONS: Record<string, LucideIcon> = {
  "mail-open": MailOpen,
  "file-text": FileText,
  handshake: Handshake,
  "hard-hat": HardHat,
  "check-circle": CheckCircle,
  "x-circle": XCircle,
  send: Send,
  clock: Clock,
  "badge-check": BadgeCheck,
  zap: Zap,
};

export function RequestStatusBadge({
  status,
  notChosen = false,
  viewer = "pro",
}: {
  status: JobRequestStatusValue;
  /** Se cerró porque el cliente eligió a otro del mismo pedido */
  notChosen?: boolean;
  viewer?: "cliente" | "pro";
}) {
  const s = notChosen ? NOT_CHOSEN_STATUS : JOB_REQUEST_STATUS[status];
  const Icon = ICONS[s.icon] ?? Clock;
  return (
    <Badge colorClasses={`${s.bg} ${s.text}`}>
      <Icon aria-hidden className="size-3.5" />
      {(viewer === "cliente" && s.clientLabel) || s.label}
    </Badge>
  );
}

export function QuoteStatusBadge({ status }: { status: QuoteStatusValue }) {
  const s = QUOTE_STATUS[status];
  const Icon = ICONS[s.icon] ?? Clock;
  return (
    <Badge colorClasses={`${s.bg} ${s.text}`}>
      <Icon aria-hidden className="size-3.5" />
      Presupuesto {s.label.toLowerCase()}
    </Badge>
  );
}

export function UrgencyBadge({ urgency }: { urgency: "NORMAL" | "URGENTE_24H" }) {
  if (urgency !== "URGENTE_24H") return null;
  return (
    <Badge colorClasses="bg-danger-soft text-danger">
      <Zap aria-hidden className="size-3.5" /> Urgente 24 h
    </Badge>
  );
}
