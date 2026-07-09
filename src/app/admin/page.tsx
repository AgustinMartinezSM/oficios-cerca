import type { Metadata } from "next";
import { requireRoleOrRedirect } from "@/server/auth/guards";

export const metadata: Metadata = { title: "Administración" };

// Dashboard mínimo del Hito 4; métricas y moderación llegan en el Hito 10.
export default async function AdminDashboard() {
  await requireRoleOrRedirect("ADMIN");
  return (
    <div>
      <h1 className="text-2xl font-bold text-ink-900">Administración</h1>
      <p className="mt-1 text-sm text-ink-500">
        Desde acá vas a gestionar categorías, usuarios, verificaciones y reportes.
      </p>
    </div>
  );
}
