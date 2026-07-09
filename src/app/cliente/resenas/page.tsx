import type { Metadata } from "next";
import Link from "next/link";
import { Star } from "lucide-react";
import { requireRoleOrRedirect } from "@/server/auth/guards";
import { getMyReviews, getPendingReviews } from "@/server/data/reviews";
import { Avatar } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { buttonStyles } from "@/components/ui/button";
import { formatRelativeDate } from "@/lib/format";

export const metadata: Metadata = { title: "Mis reseñas" };

export default async function ResenasPage() {
  const user = await requireRoleOrRedirect("CLIENTE");
  const [pending, mine] = await Promise.all([getPendingReviews(user.id), getMyReviews(user.id)]);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Mis reseñas</h1>
        <p className="mt-1 text-sm text-ink-500">
          Contá cómo te fue: tu opinión ayuda a otros vecinos a elegir bien.
        </p>
      </div>

      <section aria-labelledby="res-pendientes">
        <h2 id="res-pendientes" className="text-lg font-bold text-ink-900">
          Pendientes
        </h2>
        {pending.length === 0 ? (
          <p className="mt-2 text-sm text-ink-500">
            No tenés reseñas pendientes. Cuando termines un trabajo vas a poder contar tu experiencia acá.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {pending.map((p) => (
              <li key={p.requestId}>
                <Card className="flex items-center justify-between gap-3 p-3.5">
                  <div className="flex min-w-0 items-center gap-3">
                    <Avatar name={p.professionalName} imageUrl={p.professionalAvatarUrl} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-ink-900">{p.title}</p>
                      <p className="truncate text-xs text-ink-500">
                        con {p.professionalName} · terminado {formatRelativeDate(p.finishedAt)}
                      </p>
                    </div>
                  </div>
                  <Link href={`/cliente/solicitudes/${p.requestId}`} className={buttonStyles({ size: "sm" })}>
                    Dejá tu reseña
                  </Link>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="res-publicadas">
        <h2 id="res-publicadas" className="text-lg font-bold text-ink-900">
          Publicadas
        </h2>
        {mine.length === 0 ? (
          <EmptyState
            icon={Star}
            title="Todavía no publicaste reseñas."
            description="Después de un trabajo finalizado, tu reseña aparece en el perfil del profesional."
          />
        ) : (
          <ul className="mt-3 space-y-2">
            {mine.map((r) => (
              <li key={r.id}>
                <Card className="p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <Link
                      href={`/profesionales/${r.professionalSlug}`}
                      className="text-sm font-semibold text-ink-900 hover:text-brand-600"
                    >
                      {r.professionalName}
                    </Link>
                    <span aria-label={`${r.rating} de 5 estrellas`} className="inline-flex shrink-0">
                      {[1, 2, 3, 4, 5].map((i) => (
                        <Star
                          key={i}
                          aria-hidden
                          className={`size-4 ${i <= r.rating ? "fill-warning text-warning" : "text-ink-300"}`}
                        />
                      ))}
                    </span>
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap text-sm text-ink-600">{r.comment}</p>
                  <p className="mt-1.5 text-xs text-ink-400">
                    {formatRelativeDate(r.createdAt)}
                    {r.hidden && " · Oculta por moderación: no se muestra en el perfil."}
                  </p>
                </Card>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
