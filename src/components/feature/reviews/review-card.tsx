import { Star } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { formatRelativeDate } from "@/lib/format";
import type { PublicReviewDTO } from "@/types/dto";

export function ReviewCard({ review }: { review: PublicReviewDTO }) {
  return (
    <article className="border-b border-ink-200 py-4 last:border-b-0">
      <div className="flex items-center gap-2.5">
        <Avatar name={review.authorName} size="sm" />
        <div>
          <p className="text-sm font-semibold text-ink-800">{review.authorName}</p>
          <div className="flex items-center gap-2">
            <span aria-label={`${review.rating} de 5 estrellas`} className="inline-flex">
              {[1, 2, 3, 4, 5].map((i) => (
                <Star
                  key={i}
                  aria-hidden
                  className={`size-3.5 ${i <= review.rating ? "fill-warning text-warning" : "text-ink-300"}`}
                />
              ))}
            </span>
            <span className="text-xs text-ink-500">{formatRelativeDate(review.createdAt)}</span>
          </div>
        </div>
      </div>
      <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink-600">{review.comment}</p>
    </article>
  );
}
