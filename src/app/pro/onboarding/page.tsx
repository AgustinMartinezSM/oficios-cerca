import type { Metadata } from "next";
import Link from "next/link";
import { clsx } from "clsx";
import { requireProProfile } from "@/server/auth/guards";
import { getOwnProfile, completenessOf } from "@/server/data/pro-profile";
import { getCategoryRefs } from "@/server/data/categories";
import { getCities } from "@/server/data/cities";
import {
  PasoOficioForm,
  PasoPresentacionForm,
  PasoZonasForm,
  PublicarForm,
} from "@/components/feature/pro/onboarding-forms";

export const metadata: Metadata = { title: "Completá tu perfil" };

const STEP_TITLES = [
  { title: "Tu oficio", subtitle: "Contanos de qué trabajás para que te encuentren los clientes correctos." },
  { title: "Dónde trabajás", subtitle: "Tu zona define en qué búsquedas aparecés." },
  { title: "Tu presentación", subtitle: "Lo primero que lee un cliente antes de pedirte presupuesto." },
  { title: "Revisá y publicá", subtitle: "Un vistazo final antes de que tu perfil salga a la calle." },
];

export default async function OnboardingPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireProProfile(); // el layout ya valida rol; esto trae el perfil propio
  const [profile, categories, cities, params] = await Promise.all([
    getOwnProfile(ctx.profileId),
    getCategoryRefs(),
    getCities(),
    searchParams,
  ]);
  const completeness = completenessOf(profile);

  // Paso pedido por URL, acotado al primer paso incompleto (no se puede saltear).
  const requested = Number(Array.isArray(params.paso) ? params.paso[0] : params.paso);
  const maxStep = completeness.firstIncompleteStep;
  const paso = (
    Number.isInteger(requested) && requested >= 1 && requested <= maxStep ? requested : maxStep
  ) as 1 | 2 | 3 | 4;

  const stepInfo = STEP_TITLES[paso - 1]!;

  const resumen = [
    { label: "Negocio", value: profile.businessName },
    {
      label: "Oficios",
      value: categories.filter((c) => profile.categorySlugs.includes(c.slug)).map((c) => c.name).join(", ") || "—",
    },
    {
      label: "Zonas",
      value: cities.filter((c) => profile.citySlugs.includes(c.slug)).map((c) => c.name).join(", ") || "—",
    },
    { label: "Experiencia", value: `${profile.yearsExperience} años` },
    { label: "Urgencias 24 h", value: profile.acceptsUrgent ? "Sí" : "No" },
    {
      label: "Teléfono",
      value: profile.phone ? `${profile.phone} (${profile.phoneVisible ? "visible" : "oculto"})` : "Sin teléfono",
    },
  ];

  return (
    <div className="mx-auto max-w-xl">
      {/* Progreso */}
      <nav aria-label="Progreso del onboarding" className="mb-6">
        <p className="text-sm font-medium text-ink-500">
          Paso {paso} de 4
        </p>
        <div className="mt-2 flex gap-1.5" aria-hidden>
          {[1, 2, 3, 4].map((s) => (
            <div
              key={s}
              className={clsx("h-1.5 flex-1 rounded-full", s <= paso ? "bg-brand-600" : "bg-ink-200")}
            />
          ))}
        </div>
      </nav>

      <h1 className="text-2xl font-bold text-ink-900">{stepInfo.title}</h1>
      <p className="mt-1 text-sm text-ink-500">{stepInfo.subtitle}</p>

      <div className="mt-6">
        {paso === 1 && (
          <PasoOficioForm
            categories={categories}
            defaults={{
              businessName: profile.businessName,
              categorySlugs: profile.categorySlugs,
              yearsExperience: profile.yearsExperience,
            }}
          />
        )}
        {paso === 2 && (
          <PasoZonasForm
            cities={cities}
            defaults={{
              baseCitySlug: profile.baseCitySlug,
              citySlugs: profile.citySlugs,
              acceptsUrgent: profile.acceptsUrgent,
              availabilityDays: profile.availabilityDays,
              availabilityWindows: profile.availabilityWindows,
            }}
          />
        )}
        {paso === 3 && (
          <PasoPresentacionForm
            defaults={{
              bio: profile.bio ?? "",
              signPhrase: profile.signPhrase ?? "",
              phone: profile.phone ?? "",
              phoneVisible: profile.phoneVisible,
            }}
          />
        )}
        {paso === 4 && (
          <PublicarForm
            resumen={resumen}
            readyToPublish={completeness.readyToPublish}
            missing={completeness.missing}
          />
        )}
      </div>

      {paso > 1 && (
        <p className="mt-4 text-center">
          <Link href={`/pro/onboarding?paso=${paso - 1}`} className="text-sm font-medium text-ink-500 hover:text-ink-800">
            ← Volver al paso anterior
          </Link>
        </p>
      )}
    </div>
  );
}
