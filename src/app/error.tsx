"use client";

import { AlertCircle } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <div className="mx-auto flex min-h-dvh max-w-md items-center px-4">
      <div className="w-full rounded-xl border border-danger-border bg-danger-soft p-6 text-center">
        <AlertCircle aria-hidden className="mx-auto size-8 text-danger" />
        <h1 className="mt-2 font-semibold text-ink-900">Algo salió mal de nuestro lado.</h1>
        <p className="mt-1 text-sm text-ink-600">
          No es culpa tuya. Probá de nuevo en un momento.
        </p>
        <Button variant="secondary" className="mt-4" onClick={reset}>
          Reintentar
        </Button>
      </div>
    </div>
  );
}
