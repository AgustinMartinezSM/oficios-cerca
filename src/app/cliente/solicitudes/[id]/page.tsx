import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronLeft, Lock, MapPin, Scale, Tag } from "lucide-react";
import { requireRoleOrRedirect } from "@/server/auth/guards";
import { getRequestDetailForClient } from "@/server/data/job-requests";
import { getConversationForParticipant } from "@/server/data/messages";
import { MessagesSection } from "@/components/feature/messages/messages-section";
import { cancelarSolicitud } from "@/server/actions/job-requests";
import { Cartel } from "@/components/feature/cartel/cartel";
import { PortonHeader } from "@/components/layout/porton-header";
import { RequestSteps } from "@/components/feature/requests/request-steps";
import { QuoteCard } from "@/components/feature/quotes/quote-card";
import { ReviewForm } from "@/components/feature/reviews/review-form";
import { RequestReview } from "@/components/feature/reviews/request-review";
import { ConfirmForm } from "@/components/ui/confirm-form";
import { Card } from "@/components/ui/card";
import { Flash } from "@/components/ui/flash";
import { JOB_REQUEST_STATUS, TIME_WINDOW, URGENCY } from "@/lib/constants";
import { CANCELABLE_STATES } from "@/lib/job-request-status";
import { formatMoney, formatRelativeDate, semiAnonymousName } from "@/lib/format";

const H2 = "font-display text-2xl text-ink-900";

export const metadata: Metadata = { title: "Detalle del pedido" };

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

  const cancelled = request.status === "CANCELADA";

  return (
    <div className="space-y-8">
      <PortonHeader>
        <div className="grid items-center gap-x-8 gap-y-4 sm:grid-cols-[1fr_15rem]">
          <div>
            <div className="flex flex-wrap gap-x-5">
              <Link
                href="/cliente/solicitudes"
                className="-ml-1 inline-flex min-h-11 items-center gap-1 font-semibold"
              >
                <ChevronLeft aria-hidden className="size-5" /> Mis pedidos
              </Link>
              {request.groupId && (
                <Link
                  href={`/cliente/solicitudes/comparar/${request.groupId}`}
                  className="inline-flex min-h-11 items-center gap-1.5 font-semibold underline underline-offset-4"
                  data-testid="volver-a-comparar"
                >
                  <Scale aria-hidden className="size-4" /> Comparar los presupuestos
                </Link>
              )}
            </div>
            <h1 className="mt-1 font-display text-3xl leading-[1.1] text-balance">{request.title}</h1>
            <p className="mt-2 text-lg" data-testid="estado">
              {cancelled && <strong>{request.notChosen ? "" : "Cancelado. "}</strong>}
              {request.notChosen
                ? "Elegiste otro presupuesto para este trabajo. Ya le avisamos."
                : request.review
                  ? "El trabajo terminó y ya dejaste tu reseña."
                  : request.status === "COTIZADA" && request.quote?.status === "VENCIDA"
                    ? "El presupuesto venció. Pedile por mensajes que te lo actualice."
                    : JOB_REQUEST_STATUS[request.status].help}
            </p>
            {cancelled && !request.notChosen && request.cancelReason && (
              <p className="mt-1">Motivo: {request.cancelReason}</p>
            )}
          </div>
          {request.professional && (
            <Link
              href={`/profesionales/${request.professional.slug}`}
              className="block w-52 rounded-md sm:w-full"
            >
              <Cartel pro={request.professional.sign} className="cuelga-al-pasar block h-auto w-full" />
            </Link>
          )}
        </div>
        {!cancelled && (
          <div className="mt-5">
            <RequestSteps status={request.status} reviewed={request.review !== null} viewer="cliente" />
          </div>
        )}
      </PortonHeader>

      <div className="max-w-2xl space-y-8">
        {sp.creada === "1" && (
          <Flash>
            ¡Listo! Tu pedido le llegó a {request.professional?.businessName}. Te avisamos cuando responda.
            También podés escribirle por mensajes.
          </Flash>
        )}

        {sp.resena === "1" && request.review && (
          <Flash>¡Gracias! Tu reseña ya se ve en el perfil de {request.professional?.businessName}.</Flash>
        )}

        {/* Reseña: lo primero que importa cuando el trabajo terminó */}
        {request.status === "FINALIZADA" && (
          <section id="resena" aria-labelledby="resena-titulo" className="scroll-mt-20">
            <Card className="p-4">
              <h2 id="resena-titulo" className={H2}>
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

        <section aria-labelledby="cotizacion-titulo">
          <h2 id="cotizacion-titulo" className={H2}>
            Presupuesto
          </h2>
          <div className="mt-3">
            {request.quote ? (
              <QuoteCard
                quote={request.quote}
                viewer="cliente"
                professionalName={request.professional?.businessName}
                closesOthers={request.otherPros > 0}
              />
            ) : (
              <p className="rounded-md bg-crema p-5 text-ink-800">
                {cancelled ? (
                  "No llegó a pasarte un precio."
                ) : (
                  <>
                    <strong className="block">Todavía no te pasó precio</strong>
                    Mientras tanto, si te olvidaste de contarle algo, escribile acá abajo.
                  </>
                )}
              </p>
            )}
          </div>
        </section>

        {/* Mensajes con el profesional */}
        {conversation && <MessagesSection jobRequestId={request.id} conversation={conversation} />}

        {/* Detalle */}
        <section aria-labelledby="detalle-titulo">
          <h2 id="detalle-titulo" className={H2}>
            Lo que pediste
          </h2>
          <p className="mt-2 whitespace-pre-wrap text-[17px] leading-relaxed text-ink-800">
            {request.description}
          </p>
          <dl className="mt-3 grid gap-2 sm:grid-cols-2">
            <div className="flex items-center gap-1.5 text-ink-800">
              <Tag aria-hidden className="size-4 text-brand-600" />
              <dt className="sr-only">Oficio</dt>
              <dd>{request.categoryName}</dd>
            </div>
            <div className="flex items-center gap-1.5 text-ink-800">
              <MapPin aria-hidden className="size-4 text-brand-600" />
              <dt className="sr-only">Ciudad</dt>
              <dd>{request.cityName}</dd>
            </div>
            <div className="text-ink-800">
              <dt className="inline text-ink-600">Urgencia: </dt>
              <dd className="inline">{URGENCY[request.urgency].label}</dd>
            </div>
            <div className="text-ink-800">
              <dt className="inline text-ink-600">Horario: </dt>
              <dd className="inline">{TIME_WINDOW[request.timeWindow]}</dd>
            </div>
            {request.estimatedBudget !== null && (
              <div className="text-ink-800">
                <dt className="inline text-ink-600">Tu presupuesto estimado: </dt>
                <dd className="tabular inline">{formatMoney(request.estimatedBudget)}</dd>
              </div>
            )}
            <div className="text-ink-800">
              <dt className="inline text-ink-600">Pedido: </dt>
              <dd className="inline">{formatRelativeDate(request.createdAt)}</dd>
            </div>
          </dl>
          {request.approxAddress && (
            <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-crema p-3 text-ink-800">
              <Lock aria-hidden className="mt-0.5 size-4 shrink-0 text-brand-600" />
              Dirección que compartiste (solo la ve este profesional): {request.approxAddress}
            </p>
          )}
        </section>

        {/* Cancelar (solo mientras se puede) */}
        {CANCELABLE_STATES.includes(request.status) && (
          <div className="border-t border-ink-200 pt-4">
            <ConfirmForm
              action={cancelarSolicitud}
              hidden={{ jobRequestId: request.id }}
              trigger={{
                label: "Cancelar este pedido",
                variant: "danger-ghost",
                testid: "cancelar-solicitud",
              }}
              title="¿Cancelás este pedido?"
              description="El profesional va a dejar de verlo y el presupuesto queda sin efecto. Esto no se puede deshacer."
              confirmLabel="Sí, cancelar"
              confirmVariant="danger"
              loadingLabel="Cancelando…"
              field={{
                name: "cancelReason",
                label: "¿Por qué? (opcional)",
                placeholder: "Ej.: Ya lo resolví de otra forma.",
              }}
            />
          </div>
        )}
      </div>
    </div>
  );
}
