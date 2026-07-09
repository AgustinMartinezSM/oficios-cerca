import { clsx } from "clsx";

/** Bloque de carga con la silueta del contenido real (nunca spinner de página). */
export function Skeleton({ className }: { className?: string }) {
  return <div aria-hidden className={clsx("animate-pulse rounded-lg bg-ink-100", className)} />;
}
