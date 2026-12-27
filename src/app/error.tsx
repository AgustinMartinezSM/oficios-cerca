"use client";

import { AvisoCartel } from "@/components/layout/aviso-cartel";
import { Button } from "@/components/ui/button";

export default function GlobalError({ reset }: { error: Error & { digest?: string }; reset: () => void }) {
  return (
    <AvisoCartel
      className="min-h-dvh"
      detail="Algo se descolgó"
      title="Algo falló de nuestro lado"
      action={
        <Button variant="light" size="lg" onClick={reset}>
          Reintentar
        </Button>
      }
    >
      No es culpa tuya. Probá de nuevo en un momento.
    </AvisoCartel>
  );
}
