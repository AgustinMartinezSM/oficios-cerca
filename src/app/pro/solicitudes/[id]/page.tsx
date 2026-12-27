import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChevronLeft, Lock, MapPin, Tag, User } from "lucide-react";
import { requireProProfile } from "@/server/auth/guards";
import { getRequestDetailForPro } from "@/server/data/job-requests";
import { getConversationForParticipant } from "@/server/data/messages";
import { MessagesSection } from "@/components/feature/messages/messages-section";
import { cambiarEstadoTrabajo } from "@/server/actions/quotes";
import { RequestStatusBadge, UrgencyBadge } from "@/components/feature/requests/status-badge";
import { QuoteCard } from "@/components/feature/quotes/quote-card";
import { QuoteFormDialog } from "@/components/feature/quotes/quote-form-dialog";
import { RequestReview } from "@/components/feature/reviews/request-review";
import { ConfirmForm } from "@/components/ui/confirm-form";
import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { NOT_CHOSEN_STATUS, TIME_WINDOW, URGENCY } from "@/lib/constants";
import { formatMoney, formatRelativeDate } from "@/lib/format";

export const metadata: Metadata = { title: "Detalle de solicitud" };

export default async function ProSolicitudDetallePage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const ctx = await requireProProfile();
  if (!ctx.onboardingCompleted) redirect("/pro/onboarding");
  const { id } = await params;

  const request = await getRequestDetailForPro(id, ctx.profileId);
  if (!request) notFound();
  const conversation = await getConversationForParticipant(id, ctx.user.id);

  const quote = request.quote;
  const canQuoteFresh = request.status === "ABIERTA" && (!quote || quote.status === "RECHAZADA");
  const canRequote = request.status === "COTIZADA" && quote?.status === "VENCIDA";

  return (
    <div className="mx-auto max-w-2xl space-y-5">
      <Link
        href="/pro/solicitudes"
        className="inline-flex items-center gap-1 text-sm font-medium text-ink-500 hover:text-ink-800"
      >
        <ChevronLeft aria-hidden className="size-4" /> Solicitudes recibidas
      </Link>

      <div>
        <div className="flex flex-wrap items-center gap-2">
          <RequestStatusBadge status={request.status} notChosen={request.notChosen} />
          <UrgencyBadge urgency={request.urgency} />
        </div>
        <h1 className="mt-2 text-2xl font-bold leading-tight text-ink-900">{request.title}</h1>
        {request.notChosen ? (
          <p className="mt-1 text-sm text-ink-600">{NOT_CHOSEN_STATUS.help}</p>
        ) : (
          request.otherPros > 0 &&
          (request.status === "ABIERTA" || request.status === "COTIZADA") && (
            <p className="mt-1 text-sm text-ink-600">
              El cliente está comparando: también le pidió presupuesto a{" "}
              {request.otherPros === 1 ? "otro profesional" : `otros ${request.otherPros} profesionales`}.
            </p>
          )
        )}
      </div>

      {/* Cliente (solo nombre — jamás email/teléfono) */}
      <Card className="flex items-center gap-3 p-3.5">
        <Avatar name={request.clientName ?? "Cliente"} size="md" />
        <div>
          <p className="flex items-center gap-1 text-sm text-ink-500">
            <User aria-hidden className="size-3.5" /> Cliente
          </p>
          <p className="font-semibold text-ink-900">{request.clientName}</p>
        </div>
      </Card>

      {/* Pedido */}
      <section aria-labelledby="pedido-titulo">
        <h2 id="pedido-titulo" className="text-lg font-bold text-ink-900">
          El pedido
        </h2>
        <p className="mt-2 whitespace-pre-wrap text-[15px] leading-relaxed text-ink-600">
          {request.description}
        </p>
        <dl className="mt-3 grid gap-2 text-sm sm:grid-cols-2">
          <div className="flex items-center gap-1.5 text-ink-600">
            <Tag aria-hidden className="size-4 text-ink-400" />
            <dd>{request.categoryName}</dd>
          </div>
          <div className="flex items-center gap-1.5 text-ink-600">
            <MapPin aria-hidden className="size-4 text-ink-400" />
            <dd>{request.cityName}</dd>
          </div>
          <div className="text-ink-600">
            <dt className="inline text-ink-500">Urgencia: </dt>
            <dd className="inline">{URGENCY[request.urgency].label}</dd>
          </div>
          <div className="text-ink-600">
            <dt className="inline text-ink-500">Horario preferido: </dt>
            <dd className="inline">{TIME_WINDOW[request.timeWindow]}</dd>
          </div>
          {request.estimatedBudget !== null && (
            <div className="text-ink-600">
              <dt className="inline text-ink-500">Presupuesto estimado del cliente: </dt>
              <dd className="tabular inline">{formatMoney(request.estimatedBudget)}</dd>
            </div>
          )}
          <div className="text-ink-600">
            <dt className="inline text-ink-500">Recibida: </dt>
            <dd className="inline">{formatRelativeDate(request.createdAt)}</dd>
          </div>
        </dl>
        {request.approxAddress && (
          <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-trust-50 p-3 text-sm text-ink-800">
            <Lock aria-hidden className="mt-0.5 size-4 shrink-0 text-trust-600" />
            <span>
              <strong>Dirección aproximada:</strong> {request.approxAddress}
              <span className="mt-0.5 block text-xs text-ink-500">
                El cliente compartió esta dirección solo con vos. No la difundas.
              </span>
            </span>
          </p>
        )}
      </section>

      {/* Mi cotización / acciones */}
      <section aria-labelledby="mi-cotizacion" className="space-y-3">
        <h2 id="mi-cotizacion" className="text-lg font-bold text-ink-900">
          Tu presupuesto
        </h2>

        {quote && <QuoteCard quote={quote} viewer="pro" />}

        {(canQuoteFresh || canRequote) && (
          <QuoteFormDialog jobRequestId={request.id} requote={!!quote} />
        )}

        {request.status === "ACEPTADA" && (
          <ConfirmForm
            action={cambiarEstadoTrabajo}
            hidden={{ jobRequestId: request.id, nuevoEstado: "EN_PROGRESO" }}
            trigger={{ label: "Empezar trabajo", fullWidth: true, testid: "empezar-trabajo" }}
            title="¿Empezás el trabajo?"
            description="El cliente va a ver que el trabajo está en marcha."
            confirmLabel="Sí, empiezo"
            loadingLabel="Guardando…"
          />
        )}
        {request.status === "EN_PROGRESO" && (
          <ConfirmForm
            action={cambiarEstadoTrabajo}
            hidden={{ jobRequestId: request.id, nuevoEstado: "FINALIZADA" }}
            trigger={{ label: "Marcar como finalizado", fullWidth: true, testid: "finalizar-trabajo" }}
            title="¿Terminaste el trabajo?"
            description="El cliente va a poder dejarte una reseña con su experiencia."
            confirmLabel="Marcar finalizado"
            loadingLabel="Guardando…"
          />
        )}
        {request.status === "FINALIZADA" && request.review && (
          <Card className="p-4">
            <h3 className="mb-2 font-semibold text-ink-900">La reseña de tu cliente</h3>
            <RequestReview review={request.review} />
          </Card>
        )}
        {request.status === "FINALIZADA" && !request.review && (
          <p className="rounded-lg bg-trust-50 p-3 text-sm text-trust-700">
            Trabajo finalizado. Si el cliente deja una reseña, va a aparecer en tu perfil.
          </p>
        )}
      </section>

      {/* Mensajes con el cliente */}
      {conversation && !(request.notChosen && conversation.messages.length === 0) && (
        <MessagesSection jobRequestId={request.id} conversation={conversation} />
      )}
    </div>
  );
}
