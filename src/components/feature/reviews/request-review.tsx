import { Stars } from "@/components/ui/stars";
import { formatRelativeDate } from "@/lib/format";
import type { RequestReviewDTO } from "@/types/dto";

/** La reseña de un trabajo, vista por el cliente que la escribió o el profesional que la recibió. */
export function RequestReview({ review }: { review: RequestReviewDTO }) {
  return (
    <div data-testid="resena-publicada">
      <div className="flex items-center gap-2">
        <Stars rating={review.rating} />
        <span className="text-xs text-ink-500">{formatRelativeDate(review.createdAt)}</span>
      </div>
      <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-ink-600">{review.comment}</p>
      {review.hidden && (
        <p className="mt-2 text-xs text-ink-500">
          Nuestro equipo la ocultó: no se muestra en el perfil ni cuenta para el promedio.
        </p>
      )}
    </div>
  );
}
