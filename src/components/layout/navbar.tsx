import Link from "next/link";
import { LayoutDashboard, LogOut } from "lucide-react";
import { buttonStyles } from "@/components/ui/button";
import { Avatar } from "@/components/ui/avatar";
import { getSessionUser } from "@/server/auth/guards";
import { cerrarSesion } from "@/server/actions/auth";
import { HOME_BY_ROLE } from "@/lib/routes";

export function Wordmark({ className }: { className?: string }) {
  return (
    <span className={className}>
      <span className="font-extrabold tracking-tight text-ink-900">Oficios</span>
      <span className="font-extrabold tracking-tight text-brand-600">Cerca</span>
    </span>
  );
}

/** Header público, consciente de sesión (menú nativo <details>, cero JS). */
export async function Navbar() {
  const user = await getSessionUser();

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
          {user ? (
            <details className="group relative">
              <summary
                className="flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-lg px-2 hover:bg-ink-100 [&::-webkit-details-marker]:hidden"
                aria-label={`Menú de ${user.name}`}
                data-testid="user-menu"
              >
                <Avatar name={user.name} size="sm" />
                <span className="hidden max-w-32 truncate text-sm font-medium text-ink-800 sm:block">
                  {user.name.split(" ")[0]}
                </span>
              </summary>
              <div className="absolute right-0 top-full z-50 mt-1 w-52 rounded-xl border border-ink-200 bg-white p-1.5 shadow-raised">
                <Link
                  href={HOME_BY_ROLE[user.role] ?? "/"}
                  className="flex min-h-11 items-center gap-2 rounded-lg px-3 text-sm text-ink-800 hover:bg-ink-100"
                  data-testid="menu-mi-panel"
                >
                  <LayoutDashboard aria-hidden className="size-4 text-ink-500" />
                  Mi panel
                </Link>
                <form action={cerrarSesion}>
                  <button
                    type="submit"
                    className="flex min-h-11 w-full items-center gap-2 rounded-lg px-3 text-left text-sm text-danger hover:bg-danger-soft"
                    data-testid="menu-cerrar-sesion"
                  >
                    <LogOut aria-hidden className="size-4" />
                    Cerrar sesión
                  </button>
                </form>
              </div>
            </details>
          ) : (
            <>
              <Link href="/auth/login" className={buttonStyles({ variant: "ghost", size: "sm" })}>
                Ingresar
              </Link>
              <Link href="/auth/registro" className={buttonStyles({ variant: "primary", size: "sm" })}>
                Registrate
              </Link>
            </>
          )}
        </div>
      </nav>
    </header>
  );
}
