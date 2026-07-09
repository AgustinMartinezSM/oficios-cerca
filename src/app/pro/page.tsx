import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { ExternalLink, FileText, Inbox, Star, UserRound } from "lucide-react";
import { requireProProfile } from "@/server/auth/guards";
import { db } from "@/server/db";
import { getOwnProfile, completenessOf } from "@/server/data/pro-profile";
import { getProRequests } from "@/server/data/job-requests";
import { VERIFICATION_STATUS } from "@/lib/constants";
import { formatRating } from "@/lib/format";
import { JobRequestCard } from "@/components/feature/requests/job-request-card";
import { Card } from "@/components/ui/card";
import { FormAlert } from "@/components/ui/form-alert";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = { title: "Mi panel profesional" };

export default async function ProDashboard({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireProProfile();
  if (!ctx.onboardingCompleted) redirect("/pro/onboarding");

  const [profile, allRequests, quotesSent, params] = await Promise.all([
    getOwnProfile(ctx.profileId),
    getProRequests(ctx.profileId, ctx.user.id),
    db.quote.count({ where: { professionalId: ctx.profileId } }),
    searchParams,
  ]);
  const completeness = completenessOf(profile);
  const verif = VERIFICATION_STATUS[profile.verificationStatus];
  const newLeads = allRequests.filter((r) => r.status === "ABIERTA");
  const recentLeads = allRequests.slice(0, 3);

  return (
    <div className="space-y-6">
      {params.publicado === "1" && (
        <FormAlert kind="success">
          ¡Tu perfil está publicado! Ya aparece en las búsquedas de tu zona. La insignia
          Verificado la revisa nuestro equipo — te avisamos acá.
        </FormAlert>
      )}

      <div>
        <h1 className="text-2xl font-bold text-ink-900">Hola, {ctx.user.name.split(" ")[0]}</h1>
        <p className="mt-1 text-sm text-ink-500">
          Tu resumen: solicitudes nuevas, cotizaciones y cómo está tu perfil.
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

      {/* Stat-cards */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Card className="p-4">
          <p className="flex items-center gap-1.5 text-xs font-medium text-ink-500">
            <Inbox aria-hidden className="size-3.5" /> Solicitudes nuevas
          </p>
          <p className="tabular mt-1 text-3xl font-extrabold text-ink-900" data-testid="stat-nuevas">
            {newLeads.length}
          </p>
          {newLeads.length > 0 && (
            <Link href="/pro/solicitudes" className="text-xs font-semibold text-brand-600">
              Responder ahora →
            </Link>
          )}
        </Card>
        <Card className="p-4">
          <p className="flex items-center gap-1.5 text-xs font-medium text-ink-500">
            <FileText aria-hidden className="size-3.5" /> Cotizaciones enviadas
          </p>
          <p className="tabular mt-1 text-3xl font-extrabold text-ink-900">{quotesSent}</p>
        </Card>
        <Card className="p-4">
          <p className="flex items-center gap-1.5 text-xs font-medium text-ink-500">
            <Star aria-hidden className="size-3.5" /> Tu puntuación
          </p>
          <p className="tabular mt-1 text-3xl font-extrabold text-ink-900">
            {profile.ratingAvg === null ? "—" : formatRating(profile.ratingAvg)}
          </p>
          <p className="text-xs text-ink-500">
            {profile.ratingCount === 0
              ? "Todavía sin reseñas"
              : `${profile.ratingCount} ${profile.ratingCount === 1 ? "reseña" : "reseñas"}`}
          </p>
        </Card>
        <Card className="p-4">
          <p className="flex items-center gap-1.5 text-xs font-medium text-ink-500">
            <UserRound aria-hidden className="size-3.5" /> Perfil completo
          </p>
          <p className="tabular mt-1 text-3xl font-extrabold text-ink-900">{completeness.pct}%</p>
          {completeness.pct < 100 && (
            <Link href="/pro/perfil" className="text-xs font-semibold text-brand-600">
              Completar mi perfil →
            </Link>
          )}
        </Card>
      </div>

      {/* Leads recientes */}
      <section aria-labelledby="leads">
        <div className="flex items-center justify-between">
          <h2 id="leads" className="text-lg font-bold text-ink-900">
            Últimas solicitudes
          </h2>
          {allRequests.length > 0 && (
            <Link href="/pro/solicitudes" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
              Ver todas →
            </Link>
          )}
        </div>
        {recentLeads.length === 0 ? (
          <EmptyState
            icon={Inbox}
            title="Todavía no recibiste solicitudes."
            description="Cuando un cliente te contacte, las vas a ver acá. Un perfil completo y verificado aparece mejor en las búsquedas."
            action={
              <Link href="/pro/perfil" className={buttonStyles({ variant: "secondary" })}>
                Mejorar mi perfil
              </Link>
            }
          />
        ) : (
          <ul className="mt-3 space-y-3">
            {recentLeads.map((r) => (
              <li key={r.id}>
                <JobRequestCard request={r} href={`/pro/solicitudes/${r.id}`} viewer="pro" />
              </li>
            ))}
          </ul>
        )}
      </section>

      <Link
        href={`/profesionales/${profile.slug}`}
        className={buttonStyles({ variant: "secondary", size: "sm" })}
      >
        <ExternalLink aria-hidden className="size-4" /> Ver mi perfil como lo ve un cliente
      </Link>
    </div>
  );
}
