import type { Metadata } from "next";
import { requireRoleOrRedirect } from "@/server/auth/guards";

export const metadata: Metadata = { title: "Mi panel profesional" };

// Dashboard mínimo del Hito 4; el resumen completo llega en el Hito 7
// y el onboarding en el Hito 5.
export default async function ProDashboard() {
  const user = await requireRoleOrRedirect("PROFESIONAL");
  return (
    <div>
      <h1 className="text-2xl font-bold text-ink-900">Hola, {user.name.split(" ")[0]}</h1>
      <p className="mt-1 text-sm text-ink-500">
        Acá vas a ver tus solicitudes nuevas, tus cotizaciones y tu perfil.
      </p>
    </div>
  );
}
