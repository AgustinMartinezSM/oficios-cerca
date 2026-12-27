import type { ReactNode } from "react";

/** Encabezado de una página del panel: el portón verde con su vereda. En el celular va de borde a borde. */
export function PortonHeader({ children }: { children: ReactNode }) {
  return (
    <header className="-mx-4 -mt-6 sm:-mx-6 md:mx-0 md:mt-0">
      <div className="porton sobre-color px-4 pb-6 pt-4 text-cal sm:px-6 md:rounded-t-md md:px-8 md:pb-8 md:pt-6">
        {children}
      </div>
      <div aria-hidden className="vereda" />
    </header>
  );
}
