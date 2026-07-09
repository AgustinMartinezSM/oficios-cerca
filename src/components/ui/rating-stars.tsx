import { Star } from "lucide-react";
import { clsx } from "clsx";
import { formatRating } from "@/lib/format";

export interface RatingStarsProps {
  /** null => sin reseñas: se muestra "Nuevo" (contrato SPEC §2.8) */
  avg: number | null;
  count: number;
  size?: "sm" | "md";
  showCount?: boolean;
}

/** Rating de solo lectura. El input de estrellas (reseñar) es un componente aparte. */
export function RatingStars({ avg, count, size = "sm", showCount = true }: RatingStarsProps) {
  const starSize = size === "sm" ? "size-4" : "size-5";
  if (avg === null || count === 0) {
    return (
      <span className="inline-flex items-center gap-1 text-sm text-trust-700">
        <Star aria-hidden className={clsx(starSize)} />
        <span className="font-medium">Nuevo</span>
      </span>
    );
  }
  const rounded = Math.round(avg);
  return (
    <span
      className="inline-flex items-center gap-1"
      aria-label={`Puntuación ${formatRating(avg)} de 5, ${count} reseñas`}
    >
      <span aria-hidden className="inline-flex">
        {[1, 2, 3, 4, 5].map((i) => (
          <Star
            key={i}
            className={clsx(starSize, i <= rounded ? "fill-warning text-warning" : "text-ink-300")}
          />
        ))}
      </span>
      <span className={clsx("tabular font-semibold text-ink-800", size === "sm" ? "text-sm" : "text-base")}>
        {formatRating(avg)}
      </span>
      {showCount && <span className="text-sm text-ink-500">({count})</span>}
    </span>
  );
}
