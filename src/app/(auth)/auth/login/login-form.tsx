"use client";

import { useState } from "react";
import { AlertCircle, Eye, EyeOff } from "lucide-react";
import { iniciarSesion } from "@/server/actions/auth";
import { useFormAction } from "@/hooks/use-form-action";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

export function LoginForm({ callbackUrl }: { callbackUrl: string }) {
  const { state, pending, formProps } = useFormAction(iniciarSesion);
  const [showPassword, setShowPassword] = useState(false);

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
      <Input
        id="login-email"
        label="Email"
        name="email"
        type="email"
        autoComplete="email"
        required
        placeholder="tu@email.com"
        data-testid="login-email"
      />
      <div className="relative">
        <Input
          id="login-password"
          label="Contraseña"
          name="password"
          type={showPassword ? "text" : "password"}
          autoComplete="current-password"
          required
          data-testid="login-password"
        />
        <button
          type="button"
          onClick={() => setShowPassword((v) => !v)}
          aria-label={showPassword ? "Ocultar contraseña" : "Mostrar contraseña"}
          className="absolute right-3 top-[34px] text-ink-600 hover:text-ink-800"
        >
          {showPassword ? <EyeOff className="size-5" /> : <Eye className="size-5" />}
        </button>
      </div>
      <Button
        type="submit"
        fullWidth
        size="lg"
        loading={pending}
        loadingText="Ingresando…"
        data-testid="login-submit"
      >
        Ingresar
      </Button>
    </form>
  );
}
