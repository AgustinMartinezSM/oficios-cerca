import type { ReactNode } from "react";
import { clsx } from "clsx";
import { CartelLibre } from "@/components/feature/cartel/cartel";

/** Página sin contenido (no existe, falló): el cartel libre sobre el portón, y qué hacer. */
export function AvisoCartel({
  detail,
  title,
  children,
  action,
  className,
}: {
  detail: string;
  title: string;
  children: ReactNode;
  action: ReactNode;
  className?: string;
}) {
  return (
    <div className={clsx("porton sobre-color flex items-center text-cal", className)}>
      <div className="mx-auto w-full max-w-md space-y-5 px-4 py-10 text-center">
        <CartelLibre detail={detail} className="cuelga mx-auto block h-auto w-full" />
        <h1 className="font-display text-3xl leading-[1.1] text-balance">{title}</h1>
        <p className="text-lg">{children}</p>
        {action}
      </div>
    </div>
  );
}
