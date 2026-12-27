import Link from "next/link";
import { Wordmark } from "./navbar";

export function Footer() {
  return (
    <footer className="sobre-color bg-porton-800 text-cal">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6">
        <div className="space-y-2">
          <Wordmark className="text-lg" />
          <p className="text-sm text-porton-50">
            Profesionales de oficios de confianza, cerca tuyo.
          </p>
        </div>
        <nav aria-label="Enlaces del sitio" className="text-sm">
          <p className="mb-2 font-semibold">Para clientes</p>
          <ul className="space-y-0.5 text-porton-50">
            <li><Link href="/buscar" className="inline-flex min-h-9 items-center hover:underline">Buscar profesionales</Link></li>
            <li><Link href="/auth/registro" className="inline-flex min-h-9 items-center hover:underline">Crear cuenta</Link></li>
            <li><Link href="/auth/login" className="inline-flex min-h-9 items-center hover:underline">Ingresar</Link></li>
          </ul>
        </nav>
        <nav aria-label="Enlaces para profesionales" className="text-sm">
          <p className="mb-2 font-semibold">Para profesionales</p>
          <ul className="space-y-0.5 text-porton-50">
            <li>
              <Link href="/auth/registro?rol=profesional" className="inline-flex min-h-9 items-center hover:underline">
                Sumate como profesional
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-porton-600 py-4 text-center text-xs text-porton-50">
        OficiosCerca — hecho en Argentina
      </div>
    </footer>
  );
}
