import type { Metadata } from "next";
import Link from "next/link";
import { Flag } from "lucide-react";
import { requireRoleOrRedirect } from "@/server/auth/guards";
import { ADMIN_PAGE_SIZE, getReports, type ReportItem } from "@/server/data/admin";
import { ViewTabs } from "@/components/feature/admin/view-tabs";
import { ResolveReportForm } from "@/components/feature/admin/resolve-report-form";
import { Badge } from "@/components/ui/badge";
import { Card } from "@/components/ui/card";
import { EmptyState } from "@/components/ui/empty-state";
import { FormAlert } from "@/components/ui/form-alert";
import { Stars } from "@/components/ui/stars";
import { REPORT_REASON, REPORT_STATUS } from "@/lib/constants";
import { formatRelativeDate } from "@/lib/format";

export const metadata: Metadata = { title: "Reportes" };

const ROLE: Record<ReportItem["reporterRole"], string> = {
  CLIENTE: "cliente",
  PROFESIONAL: "profesional",
  ADMIN: "equipo",
};

export default async function ReportesPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  await requireRoleOrRedirect("ADMIN");
  const sp = await searchParams;
  const ver = sp.ver === "cerrados" ? "cerrados" : "abiertos";
  const items = await getReports(ver);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Reportes</h1>
        <p className="mt-1 text-sm text-ink-600">
          Lo que clientes y profesionales piden revisar. Nadie ve quién hizo el reporte, salvo el equipo.
        </p>
      </div>
      {sp.hecho === "resuelto" && (
        <FormAlert kind="success">Listo: el reporte quedó cerrado con tu nota.</FormAlert>
      )}
      <ViewTabs
        basePath="/admin/reportes"
        active={ver}
        tabs={[
          { value: "abiertos", label: "Sin revisar" },
          { value: "cerrados", label: "Cerrados" },
        ]}
      />
      {items.length === 0 ? (
        <EmptyState
          icon={Flag}
          title={ver === "abiertos" ? "No hay reportes sin revisar." : "Todavía no cerraste ninguno."}
          description={
            ver === "abiertos"
              ? "Si alguien avisa de un perfil o una reseña con problemas, aparece acá."
              : "Acá quedan los reportes que resuelvas o descartes, con tu nota."
          }
        />
      ) : (
        <ul className="space-y-3">
          {items.map((r) => (
            <li key={r.id} id={r.id} className="scroll-mt-20">
              <ReportCard r={r} />
            </li>
          ))}
        </ul>
      )}
      {items.length === ADMIN_PAGE_SIZE && (
        <p className="text-sm text-ink-600">Se muestran los primeros {ADMIN_PAGE_SIZE}.</p>
      )}
    </div>
  );
}

function ReportCard({ r }: { r: ReportItem }) {
  return (
    <Card className="p-4" data-testid="reporte">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h2 className="font-semibold text-ink-900">{REPORT_REASON[r.reason]}</h2>
        {r.status === "ABIERTO" ? (
          <span className="text-xs text-ink-600">Avisó {formatRelativeDate(r.createdAt)}</span>
        ) : (
          <Badge
            colorClasses={r.status === "RESUELTO" ? "bg-trust-50 text-trust-700" : "bg-ink-100 text-ink-600"}
          >
            {REPORT_STATUS[r.status]}
          </Badge>
        )}
      </div>
      <p className="mt-0.5 text-sm text-ink-600">
        {r.review ? "Sobre una reseña de " : "Sobre el perfil de "}
        <Link href={`/profesionales/${r.professional.slug}`} className="font-semibold text-brand-600">
          {r.professional.businessName}
        </Link>
        {!r.review && r.professional.verified && " (verificado)"}
      </p>
      {r.detail && <p className="mt-3 whitespace-pre-wrap text-sm leading-relaxed text-ink-800">{r.detail}</p>}
      <p className="mt-1 text-xs text-ink-600">
        Lo reportó {r.reporterName}, {ROLE[r.reporterRole]}
      </p>
      {r.review && (
        <div className="mt-3 rounded-lg bg-ink-100 p-3">
          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-600">
            <Stars rating={r.review.rating} className="size-3.5" />
            {r.review.authorName} por “{r.review.jobTitle}”{r.review.hidden && " · Oculta"}
          </div>
          <p className="mt-1 whitespace-pre-wrap text-sm text-ink-800">{r.review.comment}</p>
        </div>
      )}
      {r.status === "ABIERTO" ? (
        <div className="mt-4">
          <ResolveReportForm
            reportId={r.id}
            decisions={[
              ...(r.review && !r.review.hidden ? (["OCULTAR_RESENA"] as const) : []),
              ...(!r.review && r.professional.verified ? (["QUITAR_VERIFICACION"] as const) : []),
              "SIN_CAMBIOS",
              "DESCARTAR",
            ]}
          />
        </div>
      ) : (
        <p className="mt-3 text-sm text-ink-600">
          {r.resolvedAt && <>Cerrado {formatRelativeDate(r.resolvedAt)}. </>}
          {r.resolutionNote}
        </p>
      )}
    </Card>
  );
}
