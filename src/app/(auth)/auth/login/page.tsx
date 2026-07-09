import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "./login-form";
import { safeCallbackPath } from "@/lib/routes";

export const metadata: Metadata = { title: "Ingresar" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const raw = Array.isArray(params.callbackUrl) ? params.callbackUrl[0] : params.callbackUrl;
  const callbackUrl = safeCallbackPath(raw, "");

  return (
    <div className="rounded-xl border border-ink-200 bg-white p-6 shadow-card">
      <h1 className="text-xl font-bold text-ink-900">Ingresá a tu cuenta</h1>
      <p className="mt-1 text-sm text-ink-500">
        Seguí tus solicitudes, mensajes y presupuestos desde tu panel.
      </p>
      <LoginForm callbackUrl={callbackUrl} />
      <p className="mt-4 text-center text-sm text-ink-600">
        ¿No tenés cuenta?{" "}
        <Link href="/auth/registro" className="font-semibold text-brand-600 hover:text-brand-700">
          Registrate
        </Link>
      </p>
    </div>
  );
}
