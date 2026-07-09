import Link from "next/link";
import { Wordmark } from "./navbar";

export function Footer() {
  return (
    <footer className="mt-16 border-t border-ink-200 bg-white">
      <div className="mx-auto grid max-w-6xl gap-8 px-4 py-10 sm:grid-cols-3 sm:px-6">
        <div className="space-y-2">
          <Wordmark className="text-lg" />
          <p className="text-sm text-ink-500">
            Profesionales de oficios de confianza, cerca tuyo.
          </p>
        </div>
        <nav aria-label="Enlaces del sitio" className="text-sm">
          <p className="mb-2 font-semibold text-ink-800">Para clientes</p>
          <ul className="space-y-1.5 text-ink-600">
            <li><Link href="/buscar" className="hover:text-brand-600">Buscar profesionales</Link></li>
            <li><Link href="/auth/registro" className="hover:text-brand-600">Crear cuenta</Link></li>
            <li><Link href="/auth/login" className="hover:text-brand-600">Ingresar</Link></li>
          </ul>
        </nav>
        <nav aria-label="Enlaces para profesionales" className="text-sm">
          <p className="mb-2 font-semibold text-ink-800">Para profesionales</p>
          <ul className="space-y-1.5 text-ink-600">
            <li>
              <Link href="/auth/registro?rol=profesional" className="hover:text-brand-600">
                Sumate como profesional
              </Link>
            </li>
          </ul>
        </nav>
      </div>
      <div className="border-t border-ink-200 py-4 text-center text-xs text-ink-500">
        OficiosCerca — hecho en Argentina
      </div>
    </footer>
  );
}
