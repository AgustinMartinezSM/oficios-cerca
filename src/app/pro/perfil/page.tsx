import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { QrCode, ExternalLink, LogOut } from "lucide-react";
import { requireProProfile } from "@/server/auth/guards";
import { getOwnProfile } from "@/server/data/pro-profile";
import { getCategoryRefs } from "@/server/data/categories";
import { getCities } from "@/server/data/cities";
import { cerrarSesion } from "@/server/actions/auth";
import { VERIFICATION_STATUS } from "@/lib/constants";
import { Cartel } from "@/components/feature/cartel/cartel";
import { PortonHeader } from "@/components/layout/porton-header";
import { Card } from "@/components/ui/card";
import { buttonStyles } from "@/components/ui/button";
import {
  PasoOficioForm,
  PasoPresentacionForm,
  PasoZonasForm,
} from "@/components/feature/pro/onboarding-forms";
import { ReenviarVerificacionForm } from "@/components/feature/pro/reenviar-verificacion-form";

export const metadata: Metadata = { title: "Mi perfil profesional" };

function Seccion({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <details className="group rounded-xl border border-ink-200 bg-white shadow-card">
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 py-3 text-lg font-semibold text-ink-900 [&::-webkit-details-marker]:hidden">
        {title}
        <span aria-hidden className="text-xl text-brand-600 transition-transform group-open:rotate-45">
          +
        </span>
      </summary>
      <div className="border-t border-ink-100 p-4">{children}</div>
    </details>
  );
}

export default async function ProPerfilPage() {
  const ctx = await requireProProfile();
  if (!ctx.onboardingCompleted) redirect("/pro/onboarding");

  const [profile, categories, cities] = await Promise.all([
    getOwnProfile(ctx.profileId),
    getCategoryRefs(),
    getCities(),
  ]);
  const verif = VERIFICATION_STATUS[profile.verificationStatus];

  return (
    <div className="space-y-6">
      <PortonHeader>
        <div className="grid items-center gap-x-8 gap-y-4 sm:grid-cols-[1fr_17rem]">
          <div>
            <h1 className="mt-1 font-display text-3xl leading-[1.1] sm:text-4xl">Mi perfil</h1>
            <p className="mt-2 text-lg">
              Lo que cambies acá se ve al instante en tu cartel y en tu perfil público.
            </p>
            <Link
              href={`/profesionales/${profile.slug}`}
              className="mt-2 inline-flex min-h-11 items-center gap-1.5 font-semibold underline underline-offset-4"
            >
              <ExternalLink aria-hidden className="size-4" /> Verlo como un cliente
            </Link>
            <Link
              href="/pro/cartel"
              className={buttonStyles({ variant: "light", className: "mt-2 flex w-fit" })}
              data-testid="ir-a-cartel"
            >
              <QrCode aria-hidden className="size-5" /> Imprimir mi cartel con QR
            </Link>
          </div>
          <Cartel pro={profile.sign} className="block h-auto w-56 sm:w-full" />
        </div>
      </PortonHeader>

      <div className="max-w-2xl space-y-4">
        {/* Estado de verificación */}
        <Card className={`p-4 ${verif.bg}`}>
          <p className={`font-semibold ${verif.text}`}>Verificación: {verif.label}</p>
          <p className="mt-0.5 text-ink-600">{verif.help}</p>
          {profile.verificationStatus === "RECHAZADO" && (
            <div className="mt-3 space-y-2">
              {profile.lastVerification?.reviewNotes && (
                <p className="rounded-lg bg-white/70 p-3 text-sm text-ink-800">
                  <strong>Motivo:</strong> {profile.lastVerification.reviewNotes}
                </p>
              )}
              <ReenviarVerificacionForm />
            </div>
          )}
        </Card>

        {/* Secciones editables (mismos forms del onboarding, con retorno a /pro/perfil) */}
        <Seccion title="Tu oficio">
          <PasoOficioForm
            next="perfil"
            sign={profile.sign}
            categories={categories}
            defaults={{
              businessName: profile.businessName,
              categorySlugs: profile.categorySlugs,
              yearsExperience: profile.yearsExperience,
            }}
          />
        </Seccion>
        <Seccion title="Dónde trabajás y disponibilidad">
          <PasoZonasForm
            next="perfil"
            cities={cities}
            defaults={{
              baseCitySlug: profile.baseCitySlug,
              citySlugs: profile.citySlugs,
              acceptsUrgent: profile.acceptsUrgent,
              availabilityDays: profile.availabilityDays,
              availabilityWindows: profile.availabilityWindows,
            }}
          />
        </Seccion>
        <Seccion title="Tu presentación y teléfono">
          <PasoPresentacionForm
            next="perfil"
            sign={profile.sign}
            defaults={{
              bio: profile.bio ?? "",
              signPhrase: profile.signPhrase ?? "",
              phone: profile.phone ?? "",
              phoneVisible: profile.phoneVisible,
            }}
          />
        </Seccion>

        <form action={cerrarSesion} className="pt-2">
          <button type="submit" className={buttonStyles({ variant: "danger-ghost", fullWidth: true })}>
            <LogOut aria-hidden className="size-4" /> Cerrar sesión
          </button>
        </form>
      </div>
    </div>
  );
}
