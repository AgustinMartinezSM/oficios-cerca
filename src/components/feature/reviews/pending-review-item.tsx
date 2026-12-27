import Link from "next/link";
import { Avatar } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import { formatRelativeDate } from "@/lib/format";
import type { PendingReviewDTO } from "@/types/dto";

/** Trabajo terminado sin reseña: lleva directo al formulario. */
export function PendingReviewItem({ item }: { item: PendingReviewDTO }) {
  return (
    <Card className="flex flex-col gap-3 p-3.5 sm:flex-row sm:items-center sm:justify-between">
      <div className="flex min-w-0 items-center gap-3">
        <Avatar name={item.professionalName} imageUrl={item.professionalAvatarUrl} size="sm" />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-ink-900">{item.title}</p>
          <p className="truncate text-xs text-ink-600">
            con {item.professionalName} · terminado {formatRelativeDate(item.finishedAt)}
          </p>
        </div>
      </div>
      <Link
        href={`/cliente/solicitudes/${item.requestId}#resena`}
        className={buttonStyles({ size: "sm", variant: "secondary", className: "shrink-0" })}
        data-testid="dejar-resena-link"
      >
        Contar cómo te fue
      </Link>
    </Card>
  );
}
