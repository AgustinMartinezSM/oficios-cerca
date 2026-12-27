import { Avatar } from "@/components/ui/avatar";
import { Stars } from "@/components/ui/stars";
import { ReportDialog } from "@/components/feature/reports/report-dialog";
import { formatRelativeDate } from "@/lib/format";
import type { PublicReviewDTO } from "@/types/dto";

export function ReviewCard({ review, canReport }: { review: PublicReviewDTO; canReport: boolean }) {
  return (
    <article className="border-t-2 border-ink-200 py-4">
      <div className="flex items-center gap-2.5">
        <Avatar name={review.authorName} size="sm" />
        <div>
          <p className="font-semibold">{review.authorName}</p>
          <div className="flex items-center gap-2">
            <Stars rating={review.rating} className="size-3.5" />
            <span className="text-sm text-ink-600">{formatRelativeDate(review.createdAt)}</span>
          </div>
        </div>
      </div>
      <p className="mt-2 whitespace-pre-wrap text-[17px] leading-relaxed">{review.comment}</p>
      {canReport && (
        <div className="-ml-3 mt-1">
          <ReportDialog targetType="RESENA" target={review.id} label="Reportar" />
        </div>
      )}
    </article>
  );
}
