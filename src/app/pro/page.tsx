import type { Metadata } from "next";
import Link from "next/link";
import { redirect } from "next/navigation";
import { Inbox } from "lucide-react";
import { requireProProfile } from "@/server/auth/guards";
import { db } from "@/server/db";
import { getOwnProfile, completenessOf } from "@/server/data/pro-profile";
import { getProRequests } from "@/server/data/job-requests";
import { VERIFICATION_STATUS } from "@/lib/constants";
import { formatRating } from "@/lib/format";
import { Cartel } from "@/components/feature/cartel/cartel";
import { JobRequestCard } from "@/components/feature/requests/job-request-card";
import { PortonHeader } from "@/components/layout/porton-header";
import { Flash } from "@/components/ui/flash";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonStyles } from "@/components/ui/button";
import type { JobRequestCardDTO } from "@/types/dto";

export const metadata: Metadata = { title: "Mi panel profesional" };

const RECENT = 4;

/** Lo que depende del profesional: pasar un precio, empezar o terminar un trabajo. */
const isMyTurn = (r: JobRequestCardDTO) =>
  (r.status === "ABIERTA" && r.quoteStatus === null) || r.status === "ACEPTADA" || r.status === "EN_PROGRESO";

function headline(waiting: number, accepted: number): string {
  if (waiting > 0)
    return waiting === 1 ? "Un vecino espera tu precio." : `${waiting} vecinos esperan tu precio.`;
  if (accepted > 0)
    return accepted === 1
      ? "Tenés un trabajo aceptado para empezar."
      : `Tenés ${accepted} trabajos aceptados para empezar.`;
  return "Estás al día: nadie espera una respuesta tuya.";
}

export default async function ProDashboard({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const ctx = await requireProProfile();
  if (!ctx.onboardingCompleted) redirect("/pro/onboarding");

  const [profile, requests, quotesSent, params] = await Promise.all([
    getOwnProfile(ctx.profileId),
    getProRequests(ctx.profileId, ctx.user.id),
    db.quote.count({ where: { professionalId: ctx.profileId } }),
    searchParams,
  ]);
  const completeness = completenessOf(profile);
  const verif = VERIFICATION_STATUS[profile.verificationStatus];
  const waiting = requests.filter((r) => r.status === "ABIERTA" && r.quoteStatus === null);
  const accepted = requests.filter((r) => r.status === "ACEPTADA");
  const myTurn = requests.filter(isMyTurn);
  const rest = requests.filter((r) => !isMyTurn(r)).slice(0, RECENT);

  return (
    <div className="space-y-8">
      <PortonHeader>
        <div className="grid items-center gap-x-8 gap-y-5 sm:grid-cols-[1fr_17rem]">
          <div>
            <h1 className="mt-1 font-display text-3xl leading-[1.1] sm:text-4xl">
              Hola, {ctx.user.name.split(" ")[0]}
            </h1>
            <p className="mt-2 text-lg" data-testid="pro-resumen">
              {headline(waiting.length, accepted.length)}
            </p>
          </div>
          <Link href={`/profesionales/${profile.slug}`} className="block w-56 rounded-md sm:w-full">
            <Cartel pro={profile.sign} className="cuelga-al-pasar block h-auto w-full" />
            <span className="mt-1 block font-semibold underline underline-offset-4">
              Ver mi perfil como un cliente
            </span>
          </Link>
        </div>
      </PortonHeader>

      {params.publicado === "1" && (
        <Flash>
          ¡Tu cartel ya está colgado! Aparecés en las búsquedas de tu zona. La chapita de Verificado la revisa
          nuestro equipo y el resultado lo ves acá.
        </Flash>
      )}

      {profile.verificationStatus !== "VERIFICADO" && (
        <div className={`rounded-md p-4 ${verif.bg}`}>
          <p className={`font-semibold ${verif.text}`}>Verificación: {verif.label}</p>
          <p className="mt-0.5 text-ink-800">{verif.help}</p>
          {profile.verificationStatus === "RECHAZADO" && (
            <Link href="/pro/perfil" className="mt-2 inline-block font-semibold text-brand-700 underline">
              Ver el motivo y reenviar
            </Link>
          )}
        </div>
      )}

      {completeness.pct < 100 && (
        <div className="flex flex-col items-start gap-3 rounded-md bg-crema p-4 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-ink-800">
            <strong className="block">Tu perfil está al {completeness.pct}%</strong>
            Te falta: {completeness.missing.join(", ").toLowerCase()}.
          </p>
          <Link href="/pro/perfil" className={buttonStyles({ variant: "secondary", className: "shrink-0" })}>
            Completar mi perfil
          </Link>
        </div>
      )}

      {requests.length === 0 ? (
        <EmptyState
          icon={Inbox}
          title="Todavía no recibiste pedidos."
          description="Cuando un cliente te pida precio, lo vas a ver acá. Un perfil completo y verificado aparece mejor en las búsquedas."
          action={
            <Link href="/pro/perfil" className={buttonStyles({ variant: "secondary" })}>
              Mejorar mi perfil
            </Link>
          }
        />
      ) : (
        <div className="max-w-3xl space-y-8">
          {myTurn.length > 0 && <RequestSection id="te-toca" title="Te toca a vos" requests={myTurn} />}
          {rest.length > 0 && <RequestSection id="otros" title="Otros pedidos" requests={rest} seeAll />}
        </div>
      )}

      <section aria-labelledby="numeros">
        <h2 id="numeros" className="font-display text-2xl text-ink-900">
          Cómo venís
        </h2>
        <dl className="mt-3 grid max-w-3xl grid-cols-3 gap-x-5">
          <Stat label="Presupuestos enviados" value={String(quotesSent)} />
          <Stat
            label="Trabajos terminados"
            value={String(requests.filter((r) => r.status === "FINALIZADA").length)}
          />
          <Stat
            label={
              profile.ratingCount === 0
                ? "Todavía sin reseñas"
                : profile.ratingCount === 1
                  ? "Puntaje, con 1 reseña"
                  : `Puntaje, con ${profile.ratingCount} reseñas`
            }
            value={profile.ratingAvg === null ? "Nuevo" : formatRating(profile.ratingAvg)}
          />
        </dl>
      </section>
    </div>
  );
}

function RequestSection({
  id,
  title,
  requests,
  seeAll,
}: {
  id: string;
  title: string;
  requests: JobRequestCardDTO[];
  seeAll?: boolean;
}) {
  return (
    <section aria-labelledby={id}>
      <div className="flex items-center justify-between gap-3">
        <h2 id={id} className="font-display text-2xl text-ink-900">
          {title}
        </h2>
        {seeAll && (
          <Link
            href="/pro/solicitudes"
            className="inline-flex min-h-11 items-center font-semibold text-brand-700 underline"
          >
            Ver todos
          </Link>
        )}
      </div>
      <ul className="mt-3 space-y-3">
        {requests.map((r) => (
          <li key={r.id}>
            <JobRequestCard request={r} href={`/pro/solicitudes/${r.id}`} />
          </li>
        ))}
      </ul>
    </section>
  );
}

function Stat({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex flex-col-reverse justify-end border-t-2 border-ink-200 pt-2">
      <dt className="text-sm text-ink-600">{label}</dt>
      <dd className="font-display text-2xl text-ink-900 sm:text-3xl">{value}</dd>
    </div>
  );
}
