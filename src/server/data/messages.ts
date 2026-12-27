import "server-only";
import { db } from "@/server/db";
import { conversationOpen } from "@/lib/job-request-status";
import type { JobRequestStatus } from "@/lib/constants";
import type { ConversationViewDTO } from "@/types/dto";

/**
 * Participante de una solicitud = cliente dueño o user del profesional destinatario.
 * Devuelve los ids si el user ES participante; null si no (404 uniforme — SPEC §6).
 */
export async function getParticipantContext(jobRequestId: string, userId: string) {
  const request = await db.jobRequest.findUnique({
    where: { id: jobRequestId },
    select: {
      id: true,
      status: true,
      clientId: true,
      professional: { select: { userId: true } },
    },
  });
  if (!request) return null;
  const isParticipant = userId === request.clientId || userId === request.professional.userId;
  if (!isParticipant) return null;
  return {
    requestId: request.id,
    status: request.status as JobRequestStatus,
    otherUserId: userId === request.clientId ? request.professional.userId : request.clientId,
  };
}

/** Hilo de mensajes de una solicitud, SOLO para participantes (el admin, solo a través de un reporte). */
export async function getConversationForParticipant(
  jobRequestId: string,
  userId: string
): Promise<ConversationViewDTO | null> {
  const ctx = await getParticipantContext(jobRequestId, userId);
  if (!ctx) return null;

  const conversation = await db.conversation.findUnique({
    where: { jobRequestId },
    select: {
      messages: {
        orderBy: { createdAt: "asc" },
        select: {
          id: true,
          body: true,
          senderId: true,
          createdAt: true,
          sender: { select: { name: true } },
        },
      },
    },
  });

  return {
    messages: (conversation?.messages ?? []).map((m) => ({
      id: m.id,
      body: m.body,
      mine: m.senderId === userId,
      senderName: m.sender.name.split(" ")[0] ?? m.sender.name,
      createdAt: m.createdAt.toISOString(),
    })),
    open: conversationOpen(ctx.status),
  };
}
