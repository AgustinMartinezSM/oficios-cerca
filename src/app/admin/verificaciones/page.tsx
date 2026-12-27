import type { Metadata } from "next";
import Link from "next/link";
import { BadgeCheck } from "lucide-react";
import { requireRoleOrRedirect } from "@/server/auth/guards";
import { ADMIN_PAGE_SIZE, getVerifications, type VerificationItem } from "@/server/data/admin";
import { rechazarVerificacion, verificarProfesional } from "@/server/actions/admin";
import { ViewTabs } from "@/components/feature/admin/view-tabs";
import { ConfirmForm } from "@/components/ui/confirm-form";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormAlert } from "@/components/ui/form-alert";
import { VERIFICATION_STATUS } from "@/lib/constants";
import { formatRelativeDate } from "@/lib/format";

export const metadata: Metadata = { title: "Verificar profesionales" };

const HECHO: Record<string, string> = {
  verificado: "Listo: el perfil ya muestra la insignia Verificado.",
  rechazado: "Listo: el profesional ve tu motivo en su panel y puede volver a pedirla.",
};

export default async function VerificacionesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRoleOrRedirect("ADMIN");
  const sp = await searchParams;
  const ver = sp.ver === "historial" ? "historial" : "pendientes";
  const items = await getVerifications(ver);
  const hecho = HECHO[String(sp.hecho)];

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Verificar profesionales</h1>
        <p className="mt-1 text-sm text-ink-600">
          Confirmá que los datos sean reales antes de dar la insignia. El perfil está publicado igual,
          con o sin ella.
        </p>
      </div>
      {hecho && <FormAlert kind="success">{hecho}</FormAlert>}
      <ViewTabs
        basePath="/admin/verificaciones"
        active={ver}
        tabs={[
          { value: "pendientes", label: "Pendientes" },
          { value: "historial", label: "Ya revisadas" },
        ]}
      />
      {items.length === 0 ? (
        <EmptyState
          icon={BadgeCheck}
          title={ver === "pendientes" ? "No hay nadie esperando." : "Todavía no revisaste ninguna."}
          description={
            ver === "pendientes"
              ? "Cuando un profesional publique su perfil, su pedido aparece acá."
              : "Acá quedan las que apruebes o rechaces, con su motivo."
          }
        />
      ) : (
        <ul className="space-y-3">
          {items.map((v) => (
            <li key={v.id} id={v.id} className="scroll-mt-20">
              <VerificationCard v={v} />
            </li>
          ))}
        </ul>
      )}
      {items.length === ADMIN_PAGE_SIZE && (
        <p className="text-sm text-ink-600">Se muestran las primeras {ADMIN_PAGE_SIZE}.</p>
      )}
    </div>
  );
}

function VerificationCard({ v }: { v: VerificationItem }) {
  const status = VERIFICATION_STATUS[v.status];
  const pendiente = v.status === "PENDIENTE";
  return (
    <Card className="p-4" data-testid="verificacion">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <div className="min-w-0">
          <h2 className="font-semibold text-ink-900">
            <Link href={`/profesionales/${v.slug}`} className="hover:text-brand-600">
              {v.businessName}
            </Link>
          </h2>
          <p className="text-sm text-ink-600">
            {v.categories.join(", ")} · {v.cities.join(", ")}
          </p>
        </div>
        {pendiente ? (
          <span className="text-xs text-ink-600">Lo pidió {formatRelativeDate(v.createdAt)}</span>
        ) : (
          <Badge colorClasses={`${status.bg} ${status.text}`}>{status.label}</Badge>
        )}
      </div>

      {pendiente && (
        <>
          <dl className="mt-3 grid gap-x-6 gap-y-2 text-sm sm:grid-cols-2">
            <Dato label="Titular" value={v.ownerName} />
            <Dato label="Experiencia" value={`${v.yearsExperience} ${v.yearsExperience === 1 ? "año" : "años"}`} />
            <Dato label="Email" value={v.email} />
            <Dato label="Teléfono" value={v.phone ?? "No cargó"} />
          </dl>
          {v.bio && <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink-600">{v.bio}</p>}
          {v.message && (
            <p className="mt-3 rounded-lg bg-ink-100 p-3 text-sm text-ink-800">
              <strong>Mensaje:</strong> {v.message}
            </p>
          )}
          {v.openReports > 0 && (
            <p className="mt-3 rounded-lg bg-warning-soft p-3 text-sm text-ink-800">
              Tiene {v.openReports} {v.openReports === 1 ? "reporte" : "reportes"} sin revisar.{" "}
              <Link href="/admin/reportes" className="font-semibold text-brand-600">
                Ver reportes
              </Link>
            </p>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            <ConfirmForm
              action={verificarProfesional}
              hidden={{ verificationId: v.id }}
              trigger={{ label: "Verificar", size: "sm", testid: "verificar" }}
              title={`¿Verificás a ${v.businessName}?`}
              description="Su perfil va a mostrar la insignia Verificado y aparece antes en las búsquedas."
              confirmLabel="Sí, verificar"
              loadingLabel="Guardando…"
            />
            <ConfirmForm
              action={rechazarVerificacion}
              hidden={{ verificationId: v.id }}
              trigger={{ label: "Rechazar", variant: "danger-ghost", size: "sm", testid: "rechazar" }}
              title={`¿Qué le falta a ${v.businessName}?`}
              description="El profesional lee este motivo en su panel y puede volver a pedir la verificación."
              confirmLabel="Rechazar"
              confirmVariant="danger"
              loadingLabel="Guardando…"
              field={{
                name: "reviewNotes",
                label: "Motivo",
                placeholder: "Ej.: Falta una foto de la matrícula de gasista.",
                required: true,
              }}
            />
          </div>
        </>
      )}

      {!pendiente && (
        <p className="mt-2 text-sm text-ink-600">
          {v.reviewedAt && <>Revisada {formatRelativeDate(v.reviewedAt)}. </>}
          {v.reviewNotes}
        </p>
      )}
    </Card>
  );
}

function Dato({ label, value }: { label: string; value: string }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-ink-600">{label}</dt>
      <dd className="break-words text-ink-900">{value}</dd>
    </div>
  );
}
