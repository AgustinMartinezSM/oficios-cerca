import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, FileText, Lock, MapPin, Scale, Tag } from "lucide-react";
import { requireRoleOrRedirect } from "@/server/auth/guards";
import { getRequestDetailForClient } from "@/server/data/job-requests";
import { getConversationForParticipant } from "@/server/data/messages";
import { MessagesSection } from "@/components/feature/messages/messages-section";
import { cancelarSolicitud } from "@/server/actions/job-requests";
import { RequestStatusBadge, UrgencyBadge } from "@/components/feature/requests/status-badge";
import { QuoteCard } from "@/components/feature/quotes/quote-card";
import { ReviewForm } from "@/components/feature/reviews/review-form";
import { RequestReview } from "@/components/feature/reviews/request-review";
import { ConfirmForm } from "@/components/ui/confirm-form";
import { buttonStyles } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { Card } from "@/components/ui/card";
import { Flash } from "@/components/ui/flash";
import { EmptyState } from "@/components/ui/empty-state";
import { JOB_REQUEST_STATUS, TIME_WINDOW, URGENCY } from "@/lib/constants";
import { CANCELABLE_STATES } from "@/lib/job-request-status";
import { formatMoney, formatRelativeDate, semiAnonymousName } from "@/lib/format";

export const metadata: Metadata = { title: "Detalle de solicitud" };

export default async function ClienteSolicitudDetallePage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const user = await requireRoleOrRedirect("CLIENTE");
  const { id } = await params;
  const sp = await searchParams;

  const request = await getRequestDetailForClient(id, user.id);
  if (!request) notFound(); // 404 uniforme: existe-ajena y no-existe se ven igual
  const conversation = await getConversationForParticipant(id, user.id);

  const statusInfo = JOB_REQUEST_STATUS[request.status];

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link
        href="/cliente/solicitudes"
        className="inline-flex items-center gap-1 text-sm font-medium text-ink-500 hover:text-ink-800"
      >
        <ChevronLeft aria-hidden className="size-4" /> Mis solicitudes
      </Link>

      {request.groupId && (
        <Link
          href={`/cliente/solicitudes/comparar/${request.groupId}`}
          className={buttonStyles({ variant: "secondary", size: "sm" })}
          data-testid="volver-a-comparar"
        >
          <Scale aria-hidden className="size-4" /> Ver todos los presupuestos
        </Link>
      )}

      {sp.creada === "1" && (
        <Flash>
          ¡Listo! Tu solicitud llegó a {request.professional?.businessName}. Te avisamos cuando
          responda — también podés escribirle por mensajes.
        </Flash>
      )}

      {sp.resena === "1" && request.review && (
        <Flash>
          ¡Gracias! Tu reseña ya se ve en el perfil de {request.professional?.businessName}.
        </Flash>
      )}

      {/* Encabezado con estado explicado en lenguaje humano */}
      <div>
        <div className="flex flex-wrap items-center gap-2">
          <RequestStatusBadge status={request.status} notChosen={request.notChosen} />
          <UrgencyBadge urgency={request.urgency} />
        </div>
        <h1 className="mt-2 text-2xl font-bold leading-tight text-ink-900">{request.title}</h1>
        <p className="mt-1 text-sm text-ink-600">
          {request.notChosen
            ? "Elegiste otro presupuesto para este trabajo. Ya le avisamos."
            : request.review
              ? "El trabajo terminó y ya dejaste tu reseña."
              : statusInfo.help}
        </p>
        {request.status === "CANCELADA" && !request.notChosen && request.cancelReason && (
          <p className="mt-1 text-sm text-ink-500">Motivo: {request.cancelReason}</p>
        )}
      </div>

      {/* Profesional destinatario */}
      {request.professional && (
        <Card className="flex items-center justify-between gap-3 p-3.5">
          <div className="flex items-center gap-3">
            <Avatar name={request.professional.businessName} imageUrl={request.professional.avatarUrl} size="md" />
            <div>
              <p className="text-sm text-ink-500">Profesional</p>
              <p className="font-semibold text-ink-900">{request.professional.businessName}</p>
            </div>
          </div>
          <Link
            href={`/profesionales/${request.professional.slug}`}
            className="text-sm font-semibold text-brand-600 hover:text-brand-700"
          >
            Ver perfil
          </Link>
        </Card>
      )}

      {/* Reseña: lo primero que importa cuando el trabajo terminó */}
      {request.status === "FINALIZADA" && (
        <section id="resena" aria-labelledby="resena-titulo" className="scroll-mt-20">
          <Card className="p-4">
            <h2 id="resena-titulo" className="text-lg font-bold text-ink-900">
              {request.review ? "Tu reseña" : "¿Cómo te fue?"}
            </h2>
            <div className="mt-2">
              {request.review ? (
                <RequestReview review={request.review} />
              ) : (
                <ReviewForm jobRequestId={request.id} publicName={semiAnonymousName(user.name)} />
              )}
            </div>
          </Card>
        </section>
      )}

      {/* Detalle */}
      <section aria-labelledby="detalle-titulo">
        <h2 id="detalle-titulo" className="text-lg font-bold text-ink-900">
          Lo que pediste
        </h2>
        <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed text-ink-600">
          {request.description}
        </p>
        <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          <div className="flex items-center gap-1.5 text-ink-600">
            <Tag aria-hidden className="size-4 text-ink-400" />
            <dt className="sr-only">Oficio</dt>
            <dd>{request.categoryName}</dd>
          </div>
          <div className="flex items-center gap-1.5 text-ink-600">
            <MapPin aria-hidden className="size-4 text-ink-400" />
            <dt className="sr-only">Ciudad</dt>
            <dd>{request.cityName}</dd>
          </div>
          <div className="text-ink-600">
            <dt className="inline text-ink-500">Urgencia: </dt>
            <dd className="inline">{URGENCY[request.urgency].label}</dd>
          </div>
          <div className="text-ink-600">
            <dt className="inline text-ink-500">Horario: </dt>
            <dd className="inline">{TIME_WINDOW[request.timeWindow]}</dd>
          </div>
          {request.estimatedBudget !== null && (
            <div className="text-ink-600">
              <dt className="inline text-ink-500">Tu presupuesto estimado: </dt>
              <dd className="tabular inline">{formatMoney(request.estimatedBudget)}</dd>
            </div>
          )}
          <div className="text-ink-600">
            <dt className="inline text-ink-500">Enviada: </dt>
            <dd className="inline">{formatRelativeDate(request.createdAt)}</dd>
          </div>
        </dl>
        {request.approxAddress && (
          <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-ink-100 p-3 text-sm text-ink-600">
            <Lock aria-hidden className="mt-0.5 size-4 shrink-0 text-ink-400" />
            Dirección que compartiste (solo la ve este profesional): {request.approxAddress}
          </p>
        )}
      </section>

      {/* Cotización */}
      <section aria-labelledby="cotizacion-titulo">
        <h2 id="cotizacion-titulo" className="text-lg font-bold text-ink-900">
          Presupuesto
        </h2>
        <div className="mt-2">
          {request.quote ? (
            <QuoteCard
              quote={request.quote}
              viewer="cliente"
              professionalName={request.professional?.businessName}
              closesOthers={request.otherPros > 0}
            />
          ) : (
            <EmptyState
              icon={FileText}
              title="Todavía no te cotizó."
              description="Le avisamos de tu solicitud. Si querés agregar información, escribile por mensajes."
            />
          )}
        </div>
      </section>

      {/* Mensajes con el profesional */}
      {conversation && <MessagesSection jobRequestId={request.id} conversation={conversation} />}

      {/* Cancelar (solo mientras se puede) */}
      {CANCELABLE_STATES.includes(request.status) && (
        <div className="border-t border-ink-200 pt-4">
          <ConfirmForm
            action={cancelarSolicitud}
            hidden={{ jobRequestId: request.id }}
            trigger={{ label: "Cancelar esta solicitud", variant: "danger-ghost", testid: "cancelar-solicitud" }}
            title="¿Cancelás esta solicitud?"
            description="El profesional va a dejar de verla y el presupuesto queda sin efecto. Esto no se puede deshacer."
            confirmLabel="Sí, cancelar"
            confirmVariant="danger"
            loadingLabel="Cancelando…"
            field={{ name: "cancelReason", label: "¿Por qué? (opcional)", placeholder: "Ej.: Ya lo resolví de otra forma." }}
          />
        </div>
      )}
    </div>
  );
}
