import Link from "next/link";
import { buttonStyles } from "@/components/ui/button";

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={className}>
      <span className="font-extrabold tracking-tight text-ink-900">Oficios</span>
      <span className="font-extrabold tracking-tight text-brand-600">Cerca</span>
    </span>
  );
}

/** Header público. El menú de usuario logueado se agrega con auth (Hito 4). */
export function Navbar() {
  return (
    <header className="sticky top-0 z-40 border-b border-ink-200 bg-ink-50/95 backdrop-blur-sm">
      <nav
        aria-label="Principal"
        className="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6"
      >
        <Link href="/" className="rounded text-lg" aria-label="OficiosCerca, ir al inicio">
          <Wordmark />
        </Link>
        <div className="flex items-center gap-2">
          <Link href="/buscar" className="hidden text-sm font-medium text-ink-600 hover:text-ink-900 sm:block">
            Buscar profesionales
          </Link>
          <Link href="/auth/login" className={buttonStyles({ variant: "ghost", size: "sm" })}>
            Ingresar
          </Link>
          <Link href="/auth/registro" className={buttonStyles({ variant: "primary", size: "sm" })}>
            Registrate
          </Link>
        </div>
      </nav>
    </header>
  );
}
