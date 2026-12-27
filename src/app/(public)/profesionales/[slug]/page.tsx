import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import {
  Award,
  BadgeCheck,
  Clock,
  Image as ImageIcon,
  MapPin,
  MessageSquareText,
  Phone,
  Zap,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { CategoryIcon } from "@/components/ui/category-icon";
import { RatingStars } from "@/components/ui/rating-stars";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonStyles } from "@/components/ui/button";
import { ReviewCard } from "@/components/feature/reviews/review-card";
import { ReportDialog } from "@/components/feature/reports/report-dialog";
import { RatingSummary } from "@/components/feature/reviews/rating-summary";
import {
  getPublicProfile,
  getPublicReviews,
  getRatingValues,
  isOwnProfile,
} from "@/server/data/professionals";
import { withCallback } from "@/lib/routes";
import { getSessionUser } from "@/server/auth/guards";
import { isFavorite } from "@/server/data/favorites";
import { FavoriteButton } from "@/components/feature/professionals/favorite-button";

export const dynamic = "force-dynamic";

interface Props {
  params: Promise<{ slug: string }>;
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const profile = await getPublicProfile(slug);
  return { title: profile ? profile.businessName : "Perfil no encontrado" };
}

export default async function PerfilProfesionalPage({ params }: Props) {
  const { slug } = await params;
  const profile = await getPublicProfile(slug);
  if (!profile) notFound();

  const [reviews, ratingValues, session] = await Promise.all([
    getPublicReviews(slug),
    getRatingValues(slug),
    getSessionUser(),
  ]);
  const fav = session?.role === "CLIENTE" ? await isFavorite(session.id, slug) : false;

  const ctaHref = `/cliente/solicitudes/nueva?pro=${profile.slug}`;
  // Solo los clientes piden presupuesto; anónimos pasan por login con retorno.
  const canRequest = !session || session.role === "CLIENTE";

  const canReport = session?.role === "CLIENTE" || session?.role === "PROFESIONAL";
  const own = session?.role === "PROFESIONAL" && (await isOwnProfile(session.id, slug));

  return (
    <div className="mx-auto max-w-3xl px-4 py-6 pb-28 sm:px-6 sm:pb-10">
      {/* Encabezado */}
      <header className="flex items-start gap-4">
        <Avatar name={profile.businessName} imageUrl={profile.avatarUrl} size="lg" />
        <div className="min-w-0 flex-1">
          <h1 className="text-2xl font-bold leading-tight text-ink-900">{profile.businessName}</h1>
          <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
            {profile.verified && (
              <Badge colorClasses="bg-trust-50 text-trust-700">
                <BadgeCheck aria-hidden className="size-3.5" /> Verificado
              </Badge>
            )}
            {profile.respondsFast && (
              <Badge colorClasses="bg-info-soft text-info">
                <Clock aria-hidden className="size-3.5" /> Responde rápido
              </Badge>
            )}
            {profile.acceptsUrgent && (
              <Badge colorClasses="bg-danger-soft text-danger">
                <Zap aria-hidden className="size-3.5" /> Urgencias 24 h
              </Badge>
            )}
          </div>
          <div className="mt-2">
            <a href="#resenas" className="hover:underline">
              <RatingStars avg={profile.ratingAvg} count={profile.ratingCount} size="md" />
            </a>
          </div>
          {profile.baseCity && (
            <p className="mt-1 flex items-center gap-1 text-sm text-ink-500">
              <MapPin aria-hidden className="size-4" /> {profile.baseCity}
            </p>
          )}
        </div>
        {session?.role === "CLIENTE" && <FavoriteButton proSlug={profile.slug} initial={fav} />}
      </header>

      {/* CTA desktop + explicación de qué pasa después */}
      <Card className="mt-6 hidden items-center justify-between gap-4 p-4 sm:flex">
        <p className="text-sm text-ink-600">
          Le contás qué necesitás, te responde con un presupuesto y lo charlan por mensajes.{" "}
          <strong className="text-ink-800">Gratis y sin compromiso.</strong>
        </p>
        {canRequest ? (
          <Link href={ctaHref} className={buttonStyles({ size: "lg" })} data-testid="cta-pedir-presupuesto">
            Pedir presupuesto
          </Link>
        ) : (
          <p className="text-sm text-ink-500">Solo los clientes pueden pedir presupuesto.</p>
        )}
      </Card>

      {/* Sobre mí */}
      <section className="mt-6" aria-labelledby="sobre">
        <h2 id="sobre" className="text-lg font-bold text-ink-900">
          Sobre {profile.businessName}
        </h2>
        {profile.bio && (
          <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed text-ink-600">{profile.bio}</p>
        )}
        <div className="mt-3 flex flex-wrap gap-x-5 gap-y-1.5 text-sm text-ink-600">
          <span className="flex items-center gap-1.5">
            <Award aria-hidden className="size-4 text-brand-600" />
            {profile.yearsExperience} años de experiencia
          </span>
          {profile.phone && (
            <span className="flex items-center gap-1.5">
              <Phone aria-hidden className="size-4 text-brand-600" />
              {profile.phone}
            </span>
          )}
        </div>
      </section>

      {/* Categorías y zonas */}
      <section className="mt-6 grid gap-4 sm:grid-cols-2">
        <div>
          <h2 className="text-sm font-semibold text-ink-800">Oficios</h2>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {profile.categories.map((c) => (
              <li key={c.slug}>
                <Link
                  href={`/buscar?categoria=${c.slug}`}
                  className="inline-flex items-center gap-1.5 rounded-full border border-ink-200 bg-white px-3 py-1.5 text-sm text-ink-600 hover:border-brand-600 hover:text-brand-600"
                >
                  <CategoryIcon name={c.icon} className="size-4" />
                  {c.name}
                </Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2 className="text-sm font-semibold text-ink-800">Zonas de trabajo</h2>
          <ul className="mt-2 flex flex-wrap gap-1.5">
            {profile.cities.map((city) => (
              <li
                key={city}
                className="inline-flex items-center gap-1.5 rounded-full border border-ink-200 bg-white px-3 py-1.5 text-sm text-ink-600"
              >
                <MapPin aria-hidden className="size-4 text-ink-400" />
                {city}
              </li>
            ))}
          </ul>
        </div>
      </section>

      {/* Portfolio */}
      <section className="mt-8" aria-labelledby="trabajos">
        <h2 id="trabajos" className="text-lg font-bold text-ink-900">
          Trabajos realizados
        </h2>
        {profile.portfolio.length === 0 ? (
          <p className="mt-2 text-sm text-ink-500">
            Este profesional todavía no cargó fotos de sus trabajos.
          </p>
        ) : (
          <ul className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
            {profile.portfolio.map((item, i) => (
              <li key={i} className="overflow-hidden rounded-xl border border-ink-200 bg-white">
                {/* eslint-disable-next-line @next/next/no-img-element -- SVGs locales */}
                <img src={item.imageUrl} alt={item.title} className="aspect-[4/3] w-full object-cover" />
                <p className="flex items-center gap-1.5 px-3 py-2 text-xs text-ink-600">
                  <ImageIcon aria-hidden className="size-3.5 text-ink-400" />
                  {item.title}
                </p>
              </li>
            ))}
          </ul>
        )}
      </section>

      {/* Reseñas */}
      <section id="resenas" className="mt-8 scroll-mt-20" aria-labelledby="resenas-titulo">
        <h2 id="resenas-titulo" className="text-lg font-bold text-ink-900">
          Reseñas
        </h2>
        {reviews.length === 0 ? (
          <EmptyState
            icon={MessageSquareText}
            title="Todavía no tiene reseñas."
            description="Puede ser un gran descubrimiento: pedile presupuesto y contanos cómo te fue."
          />
        ) : (
          <div className="mt-4 space-y-4">
            <RatingSummary avg={profile.ratingAvg} count={profile.ratingCount} ratings={ratingValues} />
            <div>
              {reviews.map((review) => (
                <ReviewCard key={review.id} review={review} canReport={canReport} />
              ))}
            </div>
          </div>
        )}
      </section>

      <div className="mt-8 border-t border-ink-200 pt-4">
        {canReport && !own ? (
          <ReportDialog targetType="PROFESIONAL" target={profile.slug} label="Reportar este perfil" />
        ) : (
          !session && (
            <Link
              href={withCallback("/auth/login", `/profesionales/${profile.slug}`)}
              className="text-sm text-ink-600 underline hover:text-ink-900"
            >
              ¿Hay un problema con este perfil? Ingresá para avisarnos
            </Link>
          )
        )}
      </div>

      {/* CTA sticky mobile */}
      {canRequest && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t border-ink-200 bg-white/95 p-3 backdrop-blur-sm sm:hidden">
          <Link href={ctaHref} className={buttonStyles({ size: "lg", fullWidth: true })} data-testid="cta-pedir-presupuesto-mobile">
            Pedir presupuesto
          </Link>
          <p className="mt-1.5 text-center text-xs text-ink-500">Gratis y sin compromiso</p>
        </div>
      )}
    </div>
  );
}
