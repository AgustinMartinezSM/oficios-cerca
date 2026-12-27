import { Star } from "lucide-react";
import { clsx } from "clsx";

/** Estrellas de una reseña puntual, con su texto para lectores de pantalla. */
export function Stars({ rating, className = "size-4" }: { rating: number; className?: string }) {
  return (
    <span role="img" aria-label={`${rating} de 5 estrellas`} className="inline-flex shrink-0">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star
          key={i}
          aria-hidden
          className={clsx(className, i <= rating ? "fill-warning text-warning" : "text-ink-300")}
        />
      ))}
    </span>
  );
}
