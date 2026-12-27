import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Award, Clock, Lock, MapPin, Phone, Zap, type LucideIcon } from "lucide-react";
import { Cartel } from "@/components/feature/cartel/cartel";
import { CategoryIcon } from "@/components/ui/category-icon";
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

const H2 = "font-display text-[1.7rem] leading-[1.12] text-balance sm:text-3xl";
const listFormat = new Intl.ListFormat("es-AR", { type: "conjunction" });

const STEPS = [
  { title: "Le contás qué necesitás", text: "Con tus palabras. Si querés, sumás a otros dos para comparar." },
  { title: "Te pasa precio y día", text: "Ves cuánto sale, cuándo puede ir y qué incluye." },
  { title: "Decidís vos", text: "Pedir es gratis. Si no te cierra, no pasa nada." },
];

function Fact({ icon: Icon, children }: { icon: LucideIcon; children: ReactNode }) {
  return (
    <li className="flex items-center gap-2.5">
      <Icon aria-hidden className="size-5 shrink-0 text-[#e9b79f]" />
      <span>{children}</span>
    </li>
  );
}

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

  const sign = {
    slug: profile.slug,
    businessName: profile.businessName,
    verified: profile.verified,
    categories: profile.categories,
    phrase: profile.signPhrase,
  };

  return (
    <div className={canRequest ? "pb-24 sm:pb-0" : undefined}>
      <section className="porton sobre-color text-cal">
        <div className="mx-auto grid max-w-6xl items-center gap-x-14 gap-y-5 px-4 pb-8 pt-6 sm:px-6 lg:grid-cols-2 lg:pb-10 lg:pt-12">
          <h1 className="cuelga mx-auto w-full max-w-xl">
            <Cartel pro={sign} />
          </h1>
          <div className="space-y-4">
            {profile.bio && <p className="whitespace-pre-wrap text-lg leading-relaxed sm:text-xl">{profile.bio}</p>}
            <ul className="space-y-2 font-semibold">
              {profile.yearsExperience > 0 && (
                <Fact icon={Award}>
                  {profile.yearsExperience} {profile.yearsExperience === 1 ? "año" : "años"} de experiencia
                </Fact>
              )}
              {profile.respondsFast && <Fact icon={Clock}>Suele responder en el día</Fact>}
              {profile.acceptsUrgent && <Fact icon={Zap}>Atiende urgencias en 24 horas</Fact>}
              {profile.cities.length > 0 && <Fact icon={MapPin}>Trabaja en {listFormat.format(profile.cities)}</Fact>}
              {profile.phone && (
                <Fact icon={Phone}>
                  <a href={`tel:${profile.phone.replace(/[^+\d]/g, "")}`} className="underline underline-offset-4">
                    {profile.phone}
                  </a>
                </Fact>
              )}
            </ul>
            <div className="flex flex-wrap items-center gap-3">
              {canRequest ? (
                <Link
                  href={ctaHref}
                  className={buttonStyles({ size: "lg", className: "max-sm:hidden" })}
                  data-testid="cta-pedir-presupuesto"
                >
                  Pedir presupuesto
                </Link>
              ) : (
                <p>Solo los clientes pueden pedir presupuesto.</p>
              )}
              {session?.role === "CLIENTE" && <FavoriteButton proSlug={profile.slug} initial={fav} />}
            </div>
          </div>
        </div>
      </section>
      <div aria-hidden className="vereda" />

      <div className="mx-auto grid max-w-6xl gap-x-16 gap-y-10 px-4 py-10 sm:px-6 lg:grid-cols-[1.15fr_1fr] lg:py-14">
        <section id="resenas" className="min-w-0 scroll-mt-20" aria-labelledby="resenas-titulo">
          <h2 id="resenas-titulo" className={H2}>
            Lo que dicen los vecinos
          </h2>
          {reviews.length === 0 ? (
            <p className="mt-3 max-w-[48ch] text-[17px] text-ink-600">
              Todavía no tiene reseñas. Puede ser un gran descubrimiento: pedile presupuesto y contanos cómo te
              fue.
            </p>
          ) : (
            <div className="mt-5 space-y-3">
              <RatingSummary avg={profile.ratingAvg} count={profile.ratingCount} ratings={ratingValues} />
              <div>
                {reviews.map((review) => (
                  <ReviewCard key={review.id} review={review} canReport={canReport} />
                ))}
              </div>
            </div>
          )}
        </section>

        <div className="min-w-0 space-y-10">
          {profile.portfolio.length > 0 && (
            <section aria-labelledby="trabajos">
              <h2 id="trabajos" className={H2}>
                Trabajos hechos
              </h2>
              <ul className="mt-4 grid grid-cols-2 gap-4">
                {profile.portfolio.map((item) => (
                  <li key={item.imageUrl}>
                    {/* eslint-disable-next-line @next/next/no-img-element -- SVGs locales */}
                    <img src={item.imageUrl} alt="" className="aspect-[4/3] w-full rounded-md object-cover" />
                    <p className="mt-1.5 text-[15px]">{item.title}</p>
                  </li>
                ))}
              </ul>
            </section>
          )}

          <section aria-labelledby="pasos">
            <h2 id="pasos" className={H2}>
              Cómo sigue si le pedís precio
            </h2>
            <ol className="mt-4">
              {STEPS.map((step) => (
                <li key={step.title} className="border-t-2 border-ink-200 py-3.5">
                  <p className="text-lg font-semibold">{step.title}</p>
                  <p className="text-ink-600">{step.text}</p>
                </li>
              ))}
            </ol>
            <div className="mt-2 flex gap-3.5 rounded-md bg-crema p-5">
              <Lock aria-hidden className="mt-0.5 size-6 shrink-0 text-porton-600" />
              <p>
                <strong className="block">Tus datos quedan entre ustedes</strong>
                Tu dirección la ven solamente los profesionales a los que les pedís precio.
              </p>
            </div>
          </section>

          <section aria-labelledby="oficios">
            <h2 id="oficios" className="text-lg font-semibold">
              Buscar otros de
            </h2>
            <ul className="mt-2 flex flex-wrap gap-2">
              {profile.categories.map((c) => (
                <li key={c.slug}>
                  <Link
                    href={`/buscar?categoria=${c.slug}`}
                    className={buttonStyles({ variant: "secondary" })}
                  >
                    <CategoryIcon name={c.icon} className="size-4" />
                    {c.name}
                  </Link>
                </li>
              ))}
            </ul>
          </section>

          {canReport && !own ? (
            <ReportDialog targetType="PROFESIONAL" target={profile.slug} label="Reportar este perfil" />
          ) : (
            !session && (
              <Link
                href={withCallback("/auth/login", `/profesionales/${profile.slug}`)}
                className="inline-flex min-h-11 items-center text-[15px] text-ink-600 underline hover:text-ink-900"
              >
                ¿Hay un problema con este perfil? Ingresá para avisarnos
              </Link>
            )
          )}
        </div>
      </div>

      {/* CTA fijo en el celular */}
      {canRequest && (
        <div className="fixed inset-x-0 bottom-0 z-30 border-t-2 border-ink-200 bg-cal p-3 sm:hidden">
          <Link
            href={ctaHref}
            className={buttonStyles({ size: "lg", fullWidth: true })}
            data-testid="cta-pedir-presupuesto-mobile"
          >
            Pedir presupuesto gratis
          </Link>
        </div>
      )}
    </div>
  );
}
