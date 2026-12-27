"use client";

// Aviso de "listo" al volver de una acción. El formulario suele estar abajo de todo y la página
// nueva conserva el scroll: sin esto, en el celular la confirmación queda fuera de la pantalla.
import { useEffect, useRef } from "react";
import { FormAlert } from "./form-alert";

export function Flash({ children }: { children: React.ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    ref.current?.scrollIntoView({ block: "center" });
  }, []);
  return (
    <div ref={ref}>
      <FormAlert kind="success">{children}</FormAlert>
    </div>
  );
}
