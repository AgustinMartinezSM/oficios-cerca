import Link from "next/link";
import { MapPin, Zap } from "lucide-react";
import { Cartel } from "@/components/feature/cartel/cartel";
import { RatingStars } from "@/components/ui/rating-stars";
import type { ProfessionalCardDTO } from "@/types/dto";

export interface ProfessionalCardProps {
  pro: ProfessionalCardDTO;
  /** Nivel del título, según dónde esté la lista. */
  heading?: "h2" | "h3";
  /** Solo el cartel y las estrellas (portada). */
  brief?: boolean;
}

/** El cartel de un profesional en una lista (portada, resultados y favoritos). Abre su perfil. */
export function ProfessionalCard({ pro, heading: Heading = "h2", brief }: ProfessionalCardProps) {
  return (
    <div>
      <Heading>
        <Link href={`/profesionales/${pro.slug}`} className="block rounded-md" data-testid="pro-card-link">
          <Cartel pro={{ ...pro, phrase: pro.signPhrase }} className="cuelga-al-pasar block h-auto w-full" />
        </Link>
      </Heading>
      <RatingStars avg={pro.ratingAvg} count={pro.ratingCount} />
      {!brief && (
        <div className="mt-1 space-y-1.5 text-[15px] text-ink-600">
          <p className="flex flex-wrap items-center gap-x-4 gap-y-0.5">
            <span className="flex items-center gap-1.5">
              <MapPin aria-hidden className="size-4 shrink-0 text-brand-600" />
              {pro.cities.join(", ")}
            </span>
            {pro.acceptsUrgent && (
              <span className="flex items-center gap-1.5">
                <Zap aria-hidden className="size-4 shrink-0 text-brand-600" />
                Atiende urgencias
              </span>
            )}
          </p>
          {pro.bioExcerpt && <p className="line-clamp-2">{pro.bioExcerpt}</p>}
        </div>
      )}
    </div>
  );
}
