import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList, Search } from "lucide-react";
import { requireRoleOrRedirect } from "@/server/auth/guards";
import { getClientRequests } from "@/server/data/job-requests";
import { getPendingReviews } from "@/server/data/reviews";
import { ClientRequestEntryCard } from "@/components/feature/requests/client-request-entry-card";
import { groupClientRequests } from "@/lib/job-request-group";
import { PendingReviewItem } from "@/components/feature/reviews/pending-review-item";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";

export const metadata: Metadata = { title: "Mi panel" };

export default async function ClienteDashboard() {
  const user = await requireRoleOrRedirect("CLIENTE");
  const [requests, pendingReviews] = await Promise.all([
    getClientRequests(user.id),
    getPendingReviews(user.id),
  ]);
  const recent = groupClientRequests(requests).slice(0, 3);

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

      {/* Trabajos terminados que todavía no tienen reseña */}
      {pendingReviews.length > 0 && (
        <section aria-labelledby="pendientes">
          <h2 id="pendientes" className="text-lg font-bold text-ink-900">
            ¿Cómo te fue?
          </h2>
          <p className="mt-0.5 text-sm text-ink-500">
            Tu opinión ayuda a otros vecinos a elegir bien.
          </p>
          <ul className="mt-3 space-y-2">
            {pendingReviews.map((p) => (
              <li key={p.requestId}>
                <PendingReviewItem item={p} />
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
            {recent.map((entry) => (
              <li key={entry.kind === "group" ? entry.groupId : entry.request.id}>
                <ClientRequestEntryCard entry={entry} />
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
