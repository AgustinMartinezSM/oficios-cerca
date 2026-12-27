import "server-only";
import type { Prisma } from "@prisma/client";

/** Toda acción del equipo queda registrada, en la misma transacción que el cambio. */
export async function logAdminAction(
  tx: Prisma.TransactionClient,
  entry: {
    adminId: string;
    action:
      | "VERIFICAR_PROFESIONAL"
      | "RECHAZAR_VERIFICACION"
      | "QUITAR_VERIFICACION"
      | "OCULTAR_RESENA"
      | "RESTAURAR_RESENA"
      | "RESOLVER_REPORTE"
      | "DESCARTAR_REPORTE";
    entityType: "ProfessionalProfile" | "Review" | "Report";
    entityId: string;
    detail?: Prisma.InputJsonObject;
  }
) {
  await tx.adminActionLog.create({ data: entry });
}
