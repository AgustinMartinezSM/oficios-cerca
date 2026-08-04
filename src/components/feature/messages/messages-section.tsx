// Sección de mensajes del detalle de solicitud (presentacional: recibe DTOs).
// La página obtiene la conversación con getConversationForParticipant (solo participantes).
import { MessageCircle } from "lucide-react";
import { clsx } from "clsx";
import type { ConversationViewDTO } from "@/types/dto";
import { formatRelativeDate } from "@/lib/format";
import {
  MarkReadOnMount,
  MessageComposer,
  RefreshMessages,
} from "./message-composer";

export function MessagesSection({
  jobRequestId,
  conversation,
}: {
  jobRequestId: string;
  conversation: ConversationViewDTO;
}) {
  return (
    <section aria-labelledby="mensajes-titulo" id="mensajes">
      <div className="flex items-center justify-between">
        <h2 id="mensajes-titulo" className="text-lg font-bold text-ink-900">
          Mensajes
        </h2>
        <RefreshMessages />
      </div>

      <div className="mt-3 space-y-3 rounded-xl border border-ink-200 bg-white p-4 shadow-card">
        {conversation.messages.length === 0 ? (
          <p className="flex items-center gap-2 py-4 text-sm text-ink-500">
            <MessageCircle aria-hidden className="size-4 text-ink-400" />
            Todavía no hay mensajes. Escribí para coordinar detalles.
          </p>
        ) : (
          <ol className="space-y-2.5" aria-label="Historial de mensajes">
            {conversation.messages.map((m) => (
              <li key={m.id} className={clsx("flex", m.mine ? "justify-end" : "justify-start")}>
                <div
                  className={clsx(
                    "max-w-[85%] rounded-2xl px-3.5 py-2 sm:max-w-[70%]",
                    m.mine ? "rounded-br-md bg-brand-600 text-white" : "rounded-bl-md bg-ink-100 text-ink-800"
                  )}
                >
                  <p className="whitespace-pre-wrap text-sm leading-relaxed">{m.body}</p>
                  <p className={clsx("mt-0.5 text-[11px]", m.mine ? "text-brand-100" : "text-ink-500")}>
                    {m.mine ? "Vos" : m.senderName} · {formatRelativeDate(m.createdAt)}
                  </p>
                </div>
              </li>
            ))}
          </ol>
        )}

        {conversation.open ? (
          <MessageComposer jobRequestId={jobRequestId} />
        ) : (
          <p className="rounded-lg bg-ink-100 p-3 text-sm text-ink-500">
            Esta conversación está cerrada porque la solicitud fue cancelada.
          </p>
        )}
      </div>
      <MarkReadOnMount jobRequestId={jobRequestId} />
    </section>
  );
}
