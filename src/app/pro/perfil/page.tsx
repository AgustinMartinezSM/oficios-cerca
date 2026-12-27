import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ExternalLink, LogOut } from "lucide-react";
import { requireProProfile } from "@/server/auth/guards";
import { getOwnProfile } from "@/server/data/pro-profile";
import { getCategoryRefs } from "@/server/data/categories";
import { getCities } from "@/server/data/cities";
import { cerrarSesion } from "@/server/actions/auth";
import { VERIFICATION_STATUS } from "@/lib/constants";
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
      <summary className="flex min-h-12 cursor-pointer list-none items-center justify-between px-4 py-3 font-semibold text-ink-900 [&::-webkit-details-marker]:hidden">
        {title}
        <span aria-hidden className="text-ink-400 transition-transform group-open:rotate-45">+</span>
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
    <div className="mx-auto max-w-xl space-y-4">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Mi perfil</h1>
        <p className="mt-1 text-sm text-ink-500">
          Todo lo que edites acá se actualiza en tu perfil público al instante.
        </p>
      </div>

      <Link
        href={`/profesionales/${profile.slug}`}
        className={buttonStyles({ variant: "secondary", size: "sm" })}
      >
        <ExternalLink aria-hidden className="size-4" /> Ver mi perfil como lo ve un cliente
      </Link>

      {/* Estado de verificación */}
      <Card className={`p-4 ${verif.bg}`}>
        <p className={`text-sm font-semibold ${verif.text}`}>Verificación: {verif.label}</p>
        <p className="mt-0.5 text-sm text-ink-600">{verif.help}</p>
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
          defaults={{
            bio: profile.bio ?? "",
            signPhrase: profile.signPhrase ?? "",
            phone: profile.phone ?? "",
            phoneVisible: profile.phoneVisible,
          }}
        />
      </Seccion>

      {/* Portfolio: preparado para adjuntos (fuera del MVP) */}
      <Card className="p-4">
        <h2 className="font-semibold text-ink-900">Fotos de tus trabajos</h2>
        <p className="mt-1 text-sm text-ink-500">
          Muy pronto vas a poder subir fotos de trabajos terminados para mostrar en tu perfil.
        </p>
      </Card>

      <form action={cerrarSesion} className="pt-2">
        <button
          type="submit"
          className={buttonStyles({ variant: "danger-ghost", fullWidth: true })}
        >
          <LogOut aria-hidden className="size-4" /> Cerrar sesión
        </button>
      </form>
    </div>
  );
}
