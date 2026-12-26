import type { Metadata } from "next";
import Link from "next/link";
import { RegistroForm } from "./registro-form";
import { isQuoteRequestPath, safeCallbackPath, withCallback } from "@/lib/routes";

export const metadata: Metadata = { title: "Crear cuenta" };

export default async function RegistroPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const rol = params.rol === "profesional" ? "PROFESIONAL" : "CLIENTE";
  const raw = Array.isArray(params.callbackUrl) ? params.callbackUrl[0] : params.callbackUrl;
  const callbackUrl = safeCallbackPath(raw, "");

  return (
    <div className="rounded-xl border border-ink-200 bg-white p-6 shadow-card">
      <h1 className="text-xl font-bold text-ink-900">Creá tu cuenta gratis</h1>
      <p className="mt-1 text-sm text-ink-500">
        {isQuoteRequestPath(callbackUrl)
          ? "Creala en menos de un minuto y seguís con el pedido de presupuesto."
          : "En menos de un minuto. Sin tarjetas ni costos ocultos."}
      </p>
      <RegistroForm defaultRole={rol} callbackUrl={callbackUrl} />
      <p className="mt-4 text-center text-sm text-ink-600">
        ¿Ya tenés cuenta?{" "}
        <Link
          href={withCallback("/auth/login", callbackUrl)}
          className="font-semibold text-brand-600 hover:text-brand-700"
        >
          Ingresá
        </Link>
      </p>
    </div>
  );
}
