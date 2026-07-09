import type { Metadata } from "next";
import Link from "next/link";
import { Search } from "lucide-react";
import { requireRoleOrRedirect } from "@/server/auth/guards";
import { buttonStyles } from "@/components/ui/button";
import { Card } from "@/components/ui/card";

export const metadata: Metadata = { title: "Mi panel" };

// Dashboard mínimo del Hito 4; se completa en el Hito 7 (solicitudes, favoritos, reseñas).
export default async function ClienteDashboard() {
  const user = await requireRoleOrRedirect("CLIENTE");
  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-2xl font-bold text-ink-900">Hola, {user.name.split(" ")[0]}</h1>
        <p className="mt-1 text-sm text-ink-500">
          Desde acá vas a seguir tus solicitudes, mensajes y presupuestos.
        </p>
      </div>
      <Card className="flex flex-col items-start gap-3 p-5 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="font-semibold text-ink-900">¿Necesitás resolver algo en tu casa?</h2>
          <p className="mt-0.5 text-sm text-ink-500">
            Buscá por oficio y ciudad, y pedí presupuesto gratis.
          </p>
        </div>
        <Link href="/buscar" className={buttonStyles()}>
          <Search aria-hidden className="size-4" /> Buscar profesionales
        </Link>
      </Card>
    </div>
  );
}
