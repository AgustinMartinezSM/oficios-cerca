import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ChevronLeft, Lock, MapPin, Tag } from "lucide-react";
import { requireProProfile } from "@/server/auth/guards";
import { getRequestDetailForPro } from "@/server/data/job-requests";
import { getConversationForParticipant } from "@/server/data/messages";
import { MessagesSection } from "@/components/feature/messages/messages-section";
import { cambiarEstadoTrabajo } from "@/server/actions/quotes";
import { PortonHeader } from "@/components/layout/porton-header";
import { RequestSteps } from "@/components/feature/requests/request-steps";
import { UrgencyBadge } from "@/components/feature/requests/status-badge";
import { QuoteCard } from "@/components/feature/quotes/quote-card";
import { QuoteFormDialog } from "@/components/feature/quotes/quote-form-dialog";
import { RequestReview } from "@/components/feature/reviews/request-review";
import { ConfirmForm } from "@/components/ui/confirm-form";
import { Card } from "@/components/ui/card";
import { NOT_CHOSEN_STATUS, TIME_WINDOW, URGENCY } from "@/lib/constants";
import { formatMoney, formatRelativeDate } from "@/lib/format";

export const metadata: Metadata = { title: "Detalle del pedido" };

export default async function ProSolicitudDetallePage({ params }: { params: Promise<{ id: string }> }) {
  const ctx = await requireProProfile();
  if (!ctx.onboardingCompleted) redirect("/pro/onboarding");
  const { id } = await params;

  const request = await getRequestDetailForPro(id, ctx.profileId);
  if (!request) notFound();
  const conversation = await getConversationForParticipant(id, ctx.user.id);

  const quote = request.quote;
  const canQuoteFresh = request.status === "ABIERTA" && (!quote || quote.status === "RECHAZADA");
  const canRequote = request.status === "COTIZADA" && quote?.status === "VENCIDA";

  const comparing =
    !request.notChosen &&
    request.otherPros > 0 &&
    (request.status === "ABIERTA" || request.status === "COTIZADA");

  return (
    <div className="space-y-8">
      <PortonHeader>
        <Link href="/pro/solicitudes" className="-ml-1 inline-flex min-h-11 items-center gap-1 font-semibold">
          <ChevronLeft aria-hidden className="size-5" /> Pedidos recibidos
        </Link>
        <h1 className="mt-1 font-display text-3xl leading-[1.1] text-balance">{request.title}</h1>
        {/* Del cliente, solo el nombre: jamás email ni teléfono */}
        <p className="mt-2 text-lg">
          Lo pide <strong>{request.clientName}</strong>, {formatRelativeDate(request.createdAt)}.
          {request.notChosen && ` ${NOT_CHOSEN_STATUS.help}`}
        </p>
        {comparing && (
          <p className="mt-1">
            El cliente está comparando: también le pidió presupuesto a{" "}
            {request.otherPros === 1 ? "otro profesional" : `otros ${request.otherPros} profesionales`}.
          </p>
        )}
        {request.urgency === "URGENTE_24H" && (
          <p className="mt-3">
            <UrgencyBadge urgency={request.urgency} />
          </p>
        )}
        {request.status !== "CANCELADA" && (
          <div className="mt-5">
            <RequestSteps status={request.status} reviewed={request.review !== null} viewer="pro" />
          </div>
        )}
      </PortonHeader>

      <div className="max-w-2xl space-y-8">
        {/* Pedido */}
        <section aria-labelledby="pedido-titulo">
          <h2 id="pedido-titulo" className="font-display text-2xl text-ink-900">
            El pedido
          </h2>
          <p className="mt-2 whitespace-pre-wrap text-[17px] leading-relaxed text-ink-800">
            {request.description}
          </p>
          <dl className="mt-3 grid gap-2 sm:grid-cols-2">
            <div className="flex items-center gap-1.5 text-ink-800">
              <Tag aria-hidden className="size-4 text-brand-600" />
              <dd>{request.categoryName}</dd>
            </div>
            <div className="flex items-center gap-1.5 text-ink-800">
              <MapPin aria-hidden className="size-4 text-brand-600" />
              <dd>{request.cityName}</dd>
            </div>
            <div className="text-ink-800">
              <dt className="inline text-ink-600">Urgencia: </dt>
              <dd className="inline">{URGENCY[request.urgency].label}</dd>
            </div>
            <div className="text-ink-800">
              <dt className="inline text-ink-600">Horario preferido: </dt>
              <dd className="inline">{TIME_WINDOW[request.timeWindow]}</dd>
            </div>
            {request.estimatedBudget !== null && (
              <div className="text-ink-800">
                <dt className="inline text-ink-600">Presupuesto estimado del cliente: </dt>
                <dd className="tabular inline">{formatMoney(request.estimatedBudget)}</dd>
              </div>
            )}
          </dl>
          {request.approxAddress && (
            <p className="mt-3 flex items-start gap-1.5 rounded-md bg-crema p-4 text-ink-800">
              <Lock aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-600" />
              <span>
                <strong>Dirección aproximada:</strong> {request.approxAddress}
                <span className="mt-0.5 block text-sm text-ink-600">
                  El cliente compartió esta dirección solo con vos. No la difundas.
                </span>
              </span>
            </p>
          )}
        </section>

        {/* Mi cotización / acciones */}
        <section aria-labelledby="mi-cotizacion" className="space-y-3">
          <h2 id="mi-cotizacion" className="font-display text-2xl text-ink-900">
            Tu presupuesto
          </h2>

          {quote && <QuoteCard quote={quote} viewer="pro" />}

          {(canQuoteFresh || canRequote) && <QuoteFormDialog jobRequestId={request.id} requote={!!quote} />}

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
            <p className="rounded-lg bg-trust-50 p-4 text-trust-700">
              Trabajo finalizado. Si el cliente deja una reseña, va a aparecer en tu perfil.
            </p>
          )}
        </section>

        {/* Mensajes con el cliente */}
        {conversation && !(request.notChosen && conversation.messages.length === 0) && (
          <MessagesSection jobRequestId={request.id} conversation={conversation} />
        )}
      </div>
    </div>
  );
}
