import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck, ChevronRight, CircleCheckBig, Flag, Hourglass } from "lucide-react";
import { requireRoleOrRedirect } from "@/server/auth/guards";
import {
  getAdminCounts,
  getReports,
  getUnansweredRequests,
  getVerifications,
  getWeekActivity,
} from "@/server/data/admin";
import { PortonHeader } from "@/components/layout/porton-header";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { REPORT_REASON } from "@/lib/constants";
import { formatRelativeDate } from "@/lib/format";

export const metadata: Metadata = { title: "Hoy" };

export default async function AdminHoyPage() {
  const user = await requireRoleOrRedirect("ADMIN");
  const [counts, verificaciones, reportes, sinRespuesta, semana] = await Promise.all([
    getAdminCounts(),
    getVerifications("pendientes", 5),
    getReports("abiertos", 5),
    getUnansweredRequests(),
    getWeekActivity(),
  ]);

  // Una sola lista: arriba, lo que más tiempo lleva esperando.
  const pendientes = [
    ...verificaciones.map((v) => ({
      key: v.id,
      href: `/admin/verificaciones#${v.id}`,
      icon: BadgeCheck,
      title: `${v.businessName} pide la verificación`,
      detail: [v.categories.join(", "), v.cities[0]].filter(Boolean).join(" · "),
      since: v.createdAt,
    })),
    ...reportes.map((r) => ({
      key: r.id,
      href: `/admin/reportes#${r.id}`,
      icon: Flag,
      title: r.review
        ? `Reportaron una reseña de ${r.professional.businessName}`
        : `Reportaron a ${r.professional.businessName}`,
      detail: REPORT_REASON[r.reason],
      since: r.createdAt,
    })),
  ].sort((a, b) => a.since.localeCompare(b.since));
  const total = counts.verificaciones + counts.reportes;

  return (
    <div className="space-y-8">
      <PortonHeader>
        <h1 className="mt-1 font-display text-3xl leading-[1.1] sm:text-4xl">Hola, {user.name.split(" ")[0]}</h1>
        <p className="mt-2 text-lg" data-testid="hoy-resumen">
          {total === 0
            ? "Hoy no hay nada esperándote."
            : total === 1
              ? "Hay una cosa esperándote."
              : `Hay ${total} cosas esperándote.`}
        </p>
      </PortonHeader>

      <section aria-labelledby="hoy-pendientes">
        <h2 id="hoy-pendientes" className="font-display text-2xl text-ink-900">
          Para resolver
        </h2>
        {pendientes.length === 0 ? (
          <EmptyState
            icon={CircleCheckBig}
            title="Está todo al día."
            description="Cuando alguien pida la verificación o reporte algo, aparece acá."
          />
        ) : (
          <>
            <Card className="mt-3 divide-y divide-ink-200">
              {pendientes.map((p) => (
                <Link
                  key={p.key}
                  href={p.href}
                  className="flex min-h-14 items-center gap-3 px-4 py-3 first:rounded-t-xl last:rounded-b-xl hover:bg-ink-50"
                  data-testid="hoy-pendiente"
                >
                  <p.icon aria-hidden className="size-5 shrink-0 text-brand-600" />
                  <span className="min-w-0 flex-1">
                    <span className="block font-semibold text-ink-900">{p.title}</span>
                    <span className="block text-sm text-ink-600">
                      {p.detail} · {formatRelativeDate(p.since)}
                    </span>
                  </span>
                  <ChevronRight aria-hidden className="size-4 shrink-0 text-ink-400" />
                </Link>
              ))}
            </Card>
            {total > pendientes.length && (
              <p className="mt-2 text-sm text-ink-600">
                Hay más en{" "}
                <Link href="/admin/verificaciones" className="font-semibold text-brand-600">
                  Verificar
                </Link>{" "}
                y{" "}
                <Link href="/admin/reportes" className="font-semibold text-brand-600">
                  Reportes
                </Link>
                .
              </p>
            )}
          </>
        )}
      </section>

      {sinRespuesta.total > 0 && (
        <section aria-labelledby="hoy-sin-respuesta">
          <h2 id="hoy-sin-respuesta" className="font-display text-2xl text-ink-900">
            Clientes sin respuesta
          </h2>
          <p className="mt-0.5 text-ink-600">
            {sinRespuesta.total === 1 ? "Un pedido lleva" : `${sinRespuesta.total} pedidos llevan`} más de
            dos días sin presupuesto.
          </p>
          <Card className="mt-3 divide-y divide-ink-200">
            {sinRespuesta.items.map((r) => (
              <div key={r.id} className="flex items-center gap-3 px-4 py-3" data-testid="hoy-sin-respuesta">
                <Hourglass aria-hidden className="size-5 shrink-0 text-warning" />
                <div className="min-w-0 flex-1">
                  <p className="font-semibold text-ink-900">{r.title}</p>
                  <p className="text-sm text-ink-600">
                    Le toca a{" "}
                    <Link href={`/profesionales/${r.professionalSlug}`} className="font-semibold text-brand-600">
                      {r.professionalName}
                    </Link>{" "}
                    · {r.cityName} · {formatRelativeDate(r.createdAt)}
                  </p>
                </div>
              </div>
            ))}
          </Card>
        </section>
      )}

      <section aria-labelledby="hoy-semana">
        <h2 id="hoy-semana" className="font-display text-2xl text-ink-900">
          Los últimos 7 días
        </h2>
        <dl className="mt-3 grid grid-cols-2 gap-x-6 gap-y-4 sm:grid-cols-4">
          {[
            ["Pedidos nuevos", semana.pedidos],
            ["Presupuestos enviados", semana.presupuestos],
            ["Trabajos terminados", semana.terminados],
            ["Reseñas nuevas", semana.resenas],
          ].map(([label, value]) => (
            <div key={label} className="flex flex-col-reverse justify-end border-t-2 border-ink-200 pt-2">
              <dt className="text-sm text-ink-600">{label}</dt>
              <dd className="font-display text-3xl text-ink-900">{value}</dd>
            </div>
          ))}
        </dl>
      </section>
    </div>
  );
}
