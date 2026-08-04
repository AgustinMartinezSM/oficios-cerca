import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList, Clock, Search } from "lucide-react";
import { requireRoleOrRedirect } from "@/server/auth/guards";
import { getClientRequests } from "@/server/data/job-requests";
import { getPendingReviews } from "@/server/data/reviews";
import { JobRequestCard } from "@/components/feature/requests/job-request-card";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Mi panel" };

export default async function ClienteDashboard() {
  const user = await requireRoleOrRedirect("CLIENTE");
  const [requests, pendingReviews] = await Promise.all([
    getClientRequests(user.id),
    getPendingReviews(user.id),
  ]);
  const recent = requests.slice(0, 3);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Hola, {user.name.split(" ")[0]}</h1>
        <p className="mt-1 text-sm text-ink-500">
          Desde acá seguís tus solicitudes, mensajes y presupuestos.
        </p>
      </div>

      {/* CTA principal */}
      <Card className="flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-semibold text-ink-900">¿Necesitás resolver algo en tu casa?</h2>
          <p className="mt-0.5 text-sm text-ink-500">
            Buscá por oficio y ciudad, y pedí presupuesto gratis y sin compromiso.
          </p>
        </div>
        <Link href="/buscar" className={buttonStyles()}>
          <Search aria-hidden className="size-4" /> Buscar profesionales
        </Link>
      </Card>

      {/* Trabajos terminados que todavía no tienen reseña. Dejar reseñas aún no está
          disponible, así que el CTA solo lleva al detalle de la solicitud. */}
      {pendingReviews.length > 0 && (
        <section aria-labelledby="pendientes">
          <h2 id="pendientes" className="text-lg font-bold text-ink-900">
            ¿Cómo te fue?
          </h2>
          <p className="mt-0.5 text-sm text-ink-500">
            Estos trabajos ya terminaron y todavía no tienen tu reseña.
          </p>
          <p className="mt-2 flex items-start gap-1.5 rounded-lg bg-brand-50 px-2.5 py-2 text-xs text-ink-600">
            <Clock aria-hidden className="mt-px size-3.5 shrink-0 text-ink-400" />
            <span>
              Las reseñas están en camino: muy pronto vas a poder contar acá cómo te fue.
            </span>
          </p>
          <ul className="mt-3 space-y-2">
            {pendingReviews.map((p) => (
              <li key={p.requestId}>
                <Card className="flex items-center justify-between gap-3 p-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={p.professionalName} imageUrl={p.professionalAvatarUrl} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink-900">{p.title}</p>
                      <p className="truncate text-xs text-ink-500">con {p.professionalName}</p>
                    </div>
                  </div>
                  <Link
                    href={`/cliente/solicitudes/${p.requestId}`}
                    className={buttonStyles({ size: "sm", variant: "secondary" })}
                    data-testid="ver-solicitud-link"
                  >
                    Ver solicitud
                  </Link>
                </Card>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Últimas solicitudes */}
      <section aria-labelledby="ultimas">
        <div className="flex items-center justify-between">
          <h2 id="ultimas" className="text-lg font-bold text-ink-900">
            Tus últimas solicitudes
          </h2>
          {requests.length > 0 && (
            <Link href="/cliente/solicitudes" className="text-sm font-semibold text-brand-600 hover:text-brand-700">
              Ver todas →
            </Link>
          )}
        </div>
        {recent.length === 0 ? (
          <EmptyState
            icon={ClipboardList}
            title="Todavía no pediste ningún presupuesto."
            description="Cuando pidas uno, acá vas a ver su estado y las respuestas del profesional."
            action={
              <Link href="/buscar" className={buttonStyles({ variant: "secondary" })}>
                Explorar profesionales
              </Link>
            }
          />
        ) : (
          <ul className="mt-3 space-y-3">
            {recent.map((r) => (
              <li key={r.id}>
                <JobRequestCard request={r} href={`/cliente/solicitudes/${r.id}`} viewer="cliente" />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
