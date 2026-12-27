import "server-only";
import type { Prisma } from "@prisma/client";

/**
 * Bloquea una solicitud y las del mismo pedido hasta el final de la transacción. Va ANTES de leer
 * el estado: así aceptar, cotizar y cancelar a la vez se resuelven uno detrás del otro.
 * El orden fijo por id evita que dos transacciones se esperen entre sí.
 */
export async function bloquearSolicitud(tx: Prisma.TransactionClient, requestId: string) {
  await tx.$queryRaw`
    SELECT "id" FROM "JobRequest"
    WHERE "id" = ${requestId}
       OR "groupId" = (SELECT "groupId" FROM "JobRequest" WHERE "id" = ${requestId})
    ORDER BY "id"
    FOR UPDATE`;
}
