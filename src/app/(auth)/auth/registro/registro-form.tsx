"use client";

import { useState } from "react";
import { AlertCircle, Check, HardHat, House } from "lucide-react";
import { registrarUsuario } from "@/server/actions/auth";
import { useFormAction } from "@/hooks/use-form-action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { clsx } from "clsx";

const ROLES = [
  {
    value: "CLIENTE",
    icon: House,
    title: "Necesito contratar",
    subtitle: "Soy cliente: busco profesionales para mi casa o negocio.",
  },
  {
    value: "PROFESIONAL",
    icon: HardHat,
    title: "Ofrezco mis servicios",
    subtitle: "Soy profesional: quiero recibir solicitudes de clientes.",
  },
] as const;

/** Checklist en vivo de la política de contraseña (se tilda al escribir). */
function PasswordChecklist({ password }: { password: string }) {
  const rules = [
    { ok: password.length >= 8, text: "Al menos 8 caracteres" },
    { ok: /[a-zA-Z]/.test(password), text: "Una letra" },
    { ok: /[0-9]/.test(password), text: "Un número" },
  ];
  return (
    <ul className="mt-1.5 space-y-1" aria-label="Requisitos de la contraseña">
      {rules.map((rule) => (
        <li
          key={rule.text}
          className={clsx("flex items-center gap-1.5 text-xs", rule.ok ? "text-trust-700" : "text-ink-500")}
        >
          <Check aria-hidden className={clsx("size-3.5", rule.ok ? "opacity-100" : "opacity-30")} />
          {rule.text}
        </li>
      ))}
    </ul>
  );
}

export function RegistroForm({
  defaultRole,
  callbackUrl,
}: {
  defaultRole: "CLIENTE" | "PROFESIONAL";
  callbackUrl: string;
}) {
  const { state, pending, formProps } = useFormAction(registrarUsuario);
  const [password, setPassword] = useState("");
  const fieldErrors = state && !state.ok ? state.fieldErrors : undefined;

  return (
    <form {...formProps} className="mt-5 space-y-4" noValidate>
      {state && !state.ok && (
        <p
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-danger-border bg-danger-soft p-3 text-sm text-ink-800"
        >
          <AlertCircle aria-hidden className="mt-0.5 size-4 shrink-0 text-danger" />
          {state.error}
        </p>
      )}
      {callbackUrl && <input type="hidden" name="callbackUrl" value={callbackUrl} />}

      <fieldset>
        <legend className="mb-2 text-sm font-medium text-ink-800">¿Cómo querés usar OficiosCerca?</legend>
        <div className="grid gap-2 sm:grid-cols-2">
          {ROLES.map((role) => (
            <label
              key={role.value}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-ink-300 bg-white p-3 transition-colors has-checked:border-brand-600 has-checked:bg-brand-50"
            >
              <input
                type="radio"
                name="role"
                value={role.value}
                defaultChecked={defaultRole === role.value}
                className="mt-1 size-4 accent-brand-600"
                data-testid={`registro-rol-${role.value.toLowerCase()}`}
              />
              <span>
                <span className="flex items-center gap-1.5 text-sm font-semibold text-ink-900">
                  <role.icon aria-hidden className="size-4 text-brand-600" />
                  {role.title}
                </span>
                <span className="mt-0.5 block text-xs leading-snug text-ink-500">{role.subtitle}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <Input
        id="registro-nombre"
        label="Nombre y apellido"
        name="name"
        autoComplete="name"
        required
        placeholder="Ej.: Carla Gómez"
        error={fieldErrors?.name?.[0]}
        data-testid="registro-nombre"
      />
      <Input
        id="registro-email"
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        placeholder="tu@email.com"
        error={fieldErrors?.email?.[0]}
        data-testid="registro-email"
      />
      <div>
        <Input
          id="registro-password"
          label="Contraseña"
          name="password"
          type="password"
          autoComplete="new-password"
          required
          error={fieldErrors?.password?.[0]}
          onChange={(e) => setPassword(e.target.value)}
          data-testid="registro-password"
        />
        <PasswordChecklist password={password} />
      </div>

      <Button
        type="submit"
        fullWidth
        size="lg"
        loading={pending}
        loadingText="Creando cuenta…"
        data-testid="registro-submit"
      >
        Crear cuenta
      </Button>
      <p className="text-center text-xs text-ink-500">
        Tus datos están protegidos: tu email nunca se muestra en público.
      </p>
    </form>
  );
}
