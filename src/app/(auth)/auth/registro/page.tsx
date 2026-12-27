import type { Metadata } from "next";
import Link from "next/link";
import { RegistroForm } from "./registro-form";
import { DemoEntry } from "@/components/feature/demo/demo-entry";
import { isDemo } from "@/lib/demo";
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

  if (isDemo()) {
    const surname = typeof params.apellido === "string" ? params.apellido : "";
    return <DemoEntry callbackUrl={callbackUrl} surname={rol === "PROFESIONAL" ? surname : undefined} />;
  }

  return (
    <div className="rounded-md bg-cal p-6 shadow-raised sm:p-8">
      <h1 className="font-display text-2xl text-ink-900">Creá tu cuenta gratis</h1>
      <p className="mt-1 text-ink-600">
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
