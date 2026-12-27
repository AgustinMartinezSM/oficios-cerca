import type { Metadata } from "next";
import Link from "next/link";
import { Star } from "lucide-react";
import { requireRoleOrRedirect } from "@/server/auth/guards";
import { ADMIN_PAGE_SIZE, getAdminReviews } from "@/server/data/admin";
import { ocultarResena, restaurarResena } from "@/server/actions/admin";
import { ViewTabs } from "@/components/feature/admin/view-tabs";
import { ConfirmForm } from "@/components/ui/confirm-form";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormAlert } from "@/components/ui/form-alert";
import { Stars } from "@/components/ui/stars";
import { formatRelativeDate } from "@/lib/format";

export const metadata: Metadata = { title: "Moderar reseñas" };

const HECHO: Record<string, string> = {
  oculta: "Listo: la reseña ya no se ve y el promedio se recalculó.",
  restaurada: "Listo: la reseña volvió al perfil y cuenta otra vez para el promedio.",
};

export default async function AdminResenasPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRoleOrRedirect("ADMIN");
  const sp = await searchParams;
  const ver = sp.ver === "ocultas" ? "ocultas" : "publicadas";
  const items = await getAdminReviews(ver);
  const hecho = HECHO[String(sp.hecho)];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Reseñas</h1>
        <p className="mt-1 text-sm text-ink-600">
          Ocultá solo las que tengan insultos, datos privados o no hablen del trabajo. Una mala
          puntuación no alcanza.
        </p>
      </div>
      {hecho && <FormAlert kind="success">{hecho}</FormAlert>}
      <ViewTabs
        basePath="/admin/resenas"
        active={ver}
        tabs={[
          { value: "publicadas", label: "Publicadas" },
          { value: "ocultas", label: "Ocultas" },
        ]}
      />
      {items.length === 0 ? (
        <EmptyState
          icon={Star}
          title={ver === "publicadas" ? "Todavía no hay reseñas." : "No hay reseñas ocultas."}
          description={
            ver === "publicadas"
              ? "Aparecen cuando un cliente cuenta cómo le fue con un trabajo terminado."
              : "Si ocultás una, la podés volver a publicar desde acá."
          }
        />
      ) : (
        <ul className="space-y-3">
          {items.map((r) => (
            <li key={r.id}>
              <Card className="p-4" data-testid="resena-admin">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <Link
                    href={`/profesionales/${r.professionalSlug}`}
                    className="font-semibold text-ink-900 hover:text-brand-600"
                  >
                    {r.professionalName}
                  </Link>
                  <Stars rating={r.rating} />
                </div>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-ink-800">{r.comment}</p>
                <p className="mt-1.5 text-xs text-ink-600">
                  {r.authorName} por “{r.jobTitle}” · {formatRelativeDate(r.createdAt)}
                </p>
                {r.hiddenReason && (
                  <p className="mt-3 rounded-lg bg-ink-100 p-3 text-sm text-ink-800">
                    <strong>Por qué se ocultó:</strong> {r.hiddenReason}
                  </p>
                )}
                <div className="mt-3">
                  {ver === "publicadas" ? (
                    <ConfirmForm
                      action={ocultarResena}
                      hidden={{ reviewId: r.id }}
                      trigger={{ label: "Ocultar", variant: "danger-ghost", size: "sm", testid: "ocultar-resena" }}
                      title="¿Ocultás esta reseña?"
                      description="Sale del perfil y deja de contar para el promedio. La podés volver a publicar."
                      confirmLabel="Ocultar"
                      confirmVariant="danger"
                      loadingLabel="Guardando…"
                      field={{ name: "motivo", label: "Motivo", placeholder: "Ej.: Tiene insultos.", required: true }}
                    />
                  ) : (
                    <ConfirmForm
                      action={restaurarResena}
                      hidden={{ reviewId: r.id }}
                      trigger={{ label: "Volver a publicar", variant: "secondary", size: "sm", testid: "restaurar-resena" }}
                      title="¿Volvés a publicar esta reseña?"
                      description="Aparece otra vez en el perfil y cuenta para el promedio."
                      confirmLabel="Sí, publicar"
                      loadingLabel="Guardando…"
                    />
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
      {items.length === ADMIN_PAGE_SIZE && (
        <p className="text-sm text-ink-600">Se muestran las últimas {ADMIN_PAGE_SIZE}.</p>
      )}
    </div>
  );
}
