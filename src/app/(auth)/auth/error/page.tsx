import type { Metadata } from "next";
import Link from "next/link";
import { AlertCircle } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";

export const metadata: Metadata = { title: "Error de acceso" };

const MESSAGES: Record<string, string> = {
  CredentialsSignin: "Email o contraseña incorrectos. Revisá los datos e intentá de nuevo.",
  AccessDenied: "No tenés permiso para acceder con esta cuenta.",
  Configuration: "Hay un problema de configuración. Probá de nuevo en unos minutos.",
  Default: "No pudimos completar el ingreso. Probá de nuevo en un momento.",
};

export default async function AuthErrorPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const code = typeof params.error === "string" ? params.error : "Default";
  const message = MESSAGES[code] ?? MESSAGES.Default;

  return (
    <div className="rounded-xl border border-danger-border bg-danger-soft p-6 text-center">
      <AlertCircle aria-hidden className="mx-auto size-8 text-danger" />
      <h1 className="mt-2 font-semibold text-ink-900">No pudimos completar el ingreso</h1>
      <p className="mt-1 text-sm text-ink-600">{message}</p>
      <Link href="/auth/login" className={buttonStyles({ variant: "secondary", className: "mt-4" })}>
        Volver a intentar
      </Link>
    </div>
  );
}
