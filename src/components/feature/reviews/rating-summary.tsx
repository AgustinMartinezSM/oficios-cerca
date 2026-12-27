import { Star } from "lucide-react";
import { formatRating } from "@/lib/format";
import { ratingDistribution } from "@/lib/rating";

export interface RatingSummaryProps {
  avg: number | null;
  count: number;
  ratings: number[];
}

/** Promedio grande + distribución por estrellas (perfil profesional). */
export function RatingSummary({ avg, count, ratings }: RatingSummaryProps) {
  if (avg === null || count === 0) return null;
  const dist = ratingDistribution(ratings);
  return (
    <div className="flex items-start gap-6">
      <div className="text-center">
        <p className="font-display text-5xl text-brand-600">{formatRating(avg)}</p>
        <div aria-hidden className="mt-1 flex justify-center">
          {[1, 2, 3, 4, 5].map((i) => (
            <Star
              key={i}
              className={`size-4 ${i <= Math.round(avg) ? "fill-warning text-warning" : "text-ink-300"}`}
            />
          ))}
        </div>
        <p className="mt-1 text-sm text-ink-600">
          {count} {count === 1 ? "reseña" : "reseñas"}
        </p>
      </div>
      <dl className="flex-1 space-y-1.5" aria-label="Distribución de puntuaciones">
        {dist.map((d) => (
          <div key={d.stars} className="flex items-center gap-2 text-sm text-ink-600">
            <dt className="w-3 text-right tabular">{d.stars}</dt>
            <Star aria-hidden className="size-3 fill-warning text-warning" />
            <dd className="flex-1">
              <div className="h-2 overflow-hidden rounded-full bg-ink-100">
                <div className="h-full rounded-full bg-warning" style={{ width: `${d.pct}%` }} />
              </div>
            </dd>
            <span className="w-6 tabular">{d.count}</span>
          </div>
        ))}
      </dl>
    </div>
  );
}
