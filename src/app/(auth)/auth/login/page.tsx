import type { Metadata } from "next";
import Link from "next/link";
import { LoginForm } from "./login-form";
import { DemoEntry } from "@/components/feature/demo/demo-entry";
import { isDemo } from "@/lib/demo";
import { isQuoteRequestPath, safeCallbackPath, withCallback } from "@/lib/routes";

export const metadata: Metadata = { title: "Ingresar" };

export default async function LoginPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const raw = Array.isArray(params.callbackUrl) ? params.callbackUrl[0] : params.callbackUrl;
  const callbackUrl = safeCallbackPath(raw, "");

  if (isDemo()) return <DemoEntry callbackUrl={callbackUrl} wait={params.espera === "1"} />;

  return (
    <div className="rounded-md bg-cal p-6 shadow-raised sm:p-8">
      <h1 className="font-display text-2xl text-ink-900">Ingresá a tu cuenta</h1>
      <p className="mt-1 text-ink-600">
        {isQuoteRequestPath(callbackUrl)
          ? "Ingresá y seguís con el pedido de presupuesto donde lo dejaste."
          : "Seguí tus pedidos, mensajes y presupuestos desde tu panel."}
      </p>
      <LoginForm callbackUrl={callbackUrl} />
      <p className="mt-4 text-center text-sm text-ink-600">
        ¿No tenés cuenta?{" "}
        <Link
          href={withCallback("/auth/registro", callbackUrl)}
          className="font-semibold text-brand-600 hover:text-brand-700"
        >
          Registrate
        </Link>
      </p>
    </div>
  );
}
