import Link from "next/link";
import { BadgeCheck, MapPin, Zap } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { RatingStars } from "@/components/ui/rating-stars";
import type { ProfessionalCardDTO } from "@/types/dto";

/** Card de profesional para resultados, destacados y favoritos. Toda la card es clickeable. */
export function ProfessionalCard({ pro }: { pro: ProfessionalCardDTO }) {
  return (
    <Card className="relative p-4 transition-shadow hover:shadow-raised">
      <div className="flex items-start gap-3">
        <Avatar name={pro.businessName} imageUrl={pro.avatarUrl} size="md" />
        <div className="min-w-0 flex-1 space-y-1">
          <h3 className="font-semibold leading-snug text-ink-900">
            <Link
              href={`/profesionales/${pro.slug}`}
              className="after:absolute after:inset-0 after:content-['']"
              data-testid="pro-card-link"
            >
              {pro.businessName}
            </Link>
          </h3>
          <div className="flex flex-wrap items-center gap-1.5">
            {pro.verified && (
              <Badge colorClasses="bg-trust-50 text-trust-700">
                <BadgeCheck aria-hidden className="size-3.5" /> Verificado
              </Badge>
            )}
            {pro.acceptsUrgent && (
              <Badge colorClasses="bg-danger-soft text-danger">
                <Zap aria-hidden className="size-3.5" /> Urgencias 24 h
              </Badge>
            )}
          </div>
          <p className="truncate text-sm text-ink-600">
            {pro.categories.map((c) => c.name).join(" · ")}
          </p>
          <RatingStars avg={pro.ratingAvg} count={pro.ratingCount} />
          <p className="flex items-center gap-1 text-sm text-ink-500">
            <MapPin aria-hidden className="size-3.5 shrink-0" />
            <span className="truncate">{pro.cities.join(", ")}</span>
          </p>
          {pro.bioExcerpt && <p className="line-clamp-2 text-sm text-ink-600">{pro.bioExcerpt}</p>}
        </div>
      </div>
    </Card>
  );
}
