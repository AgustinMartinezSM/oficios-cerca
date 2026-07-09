import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { BadgeCheck, ExternalLink } from "lucide-react";
import { requireProProfile } from "@/server/auth/guards";
import { getOwnProfile, completenessOf } from "@/server/data/pro-profile";
import { VERIFICATION_STATUS } from "@/lib/constants";
import { Card } from "@/components/ui/card";
import { FormAlert } from "@/components/ui/form-alert";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = { title: "Mi panel profesional" };

// Resumen mínimo (el dashboard completo con leads llega en el Hito 7).
export default async function ProDashboard({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireProProfile();
  if (!ctx.onboardingCompleted) redirect("/pro/onboarding");

  const [profile, params] = await Promise.all([getOwnProfile(ctx.profileId), searchParams]);
  const completeness = completenessOf(profile);
  const verif = VERIFICATION_STATUS[profile.verificationStatus];

  return (
    <div className="space-y-5">
      {params.publicado === "1" && (
        <FormAlert kind="success">
          ¡Tu perfil está publicado! Ya aparece en las búsquedas de tu zona. La insignia
          Verificado la revisa nuestro equipo — te avisamos acá.
        </FormAlert>
      )}

      <div>
        <h1 className="text-2xl font-bold text-ink-900">Hola, {ctx.user.name.split(" ")[0]}</h1>
        <p className="mt-1 text-sm text-ink-500">
          Acá vas a ver tus solicitudes nuevas, tus cotizaciones y tu perfil.
        </p>
      </div>

      {profile.verificationStatus !== "VERIFICADO" && (
        <Card className={`p-4 ${verif.bg}`}>
          <p className={`text-sm font-semibold ${verif.text}`}>Verificación: {verif.label}</p>
          <p className="mt-0.5 text-sm text-ink-600">{verif.help}</p>
          {profile.verificationStatus === "RECHAZADO" && (
            <Link href="/pro/perfil" className="mt-2 inline-block text-sm font-semibold text-brand-600">
              Ver el motivo y reenviar →
            </Link>
          )}
        </Card>
      )}

      <div className="grid gap-3 sm:grid-cols-2">
        <Card className="p-4">
          <p className="text-sm text-ink-500">Perfil completo</p>
          <p className="tabular mt-1 text-3xl font-extrabold text-ink-900">{completeness.pct}%</p>
          {completeness.pct < 100 && (
            <Link href="/pro/perfil" className="mt-1 inline-block text-sm font-semibold text-brand-600">
              Completar mi perfil →
            </Link>
          )}
        </Card>
        <Card className="p-4">
          <p className="flex items-center gap-1.5 text-sm text-ink-500">
            <BadgeCheck aria-hidden className="size-4" /> Tu perfil público
          </p>
          <Link
            href={`/profesionales/${profile.slug}`}
            className={buttonStyles({ variant: "secondary", size: "sm", className: "mt-2" })}
          >
            <ExternalLink aria-hidden className="size-4" /> Ver como cliente
          </Link>
        </Card>
      </div>
    </div>
  );
}
