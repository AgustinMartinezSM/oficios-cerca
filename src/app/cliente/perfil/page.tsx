import type { Metadata } from "next";
import { LogOut } from "lucide-react";
import { requireRoleOrRedirect } from "@/server/auth/guards";
import { db } from "@/server/db";
import { cerrarSesion } from "@/server/actions/auth";
import { Card } from "@/components/ui/card";
import { Avatar } from "@/components/ui/avatar";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = { title: "Mi cuenta" };

export default async function ClientePerfilPage() {
  const user = await requireRoleOrRedirect("CLIENTE");
  // Solo datos PROPIOS de la cuenta (el email jamás se muestra a terceros).
  const account = await db.user.findUniqueOrThrow({
    where: { id: user.id },
    select: { name: true, email: true, createdAt: true },
  });

  return (
    <div className="mx-auto max-w-md space-y-4">
      <div>
        <h1 className="font-display text-3xl text-ink-900">Mi cuenta</h1>
        <p className="mt-1 text-ink-600">Tus datos, visibles solo para vos.</p>
      </div>

      <Card className="space-y-4 p-5">
        <div className="flex items-center gap-3">
          <Avatar name={account.name} size="lg" />
          <div>
            <p className="text-lg font-semibold text-ink-900">{account.name}</p>
            <p className="text-sm text-ink-600">Cliente</p>
          </div>
        </div>
        <dl className="space-y-2 border-t border-ink-100 pt-4 text-sm">
          <div>
            <dt className="text-ink-600">Email</dt>
            <dd className="font-medium text-ink-800">{account.email}</dd>
          </div>
          <div>
            <dt className="text-ink-600">Miembro desde</dt>
            <dd className="font-medium text-ink-800">
              {new Intl.DateTimeFormat("es-AR", { month: "long", year: "numeric" }).format(account.createdAt)}
            </dd>
          </div>
        </dl>
        <p className="rounded-lg bg-ink-100 p-3 text-xs text-ink-600">
          Tu email nunca se muestra en público ni se comparte con los profesionales.
        </p>
      </Card>

      <form action={cerrarSesion}>
        <button type="submit" className={buttonStyles({ variant: "danger-ghost", fullWidth: true })}>
          <LogOut aria-hidden className="size-4" /> Cerrar sesión
        </button>
      </form>
    </div>
  );
}
