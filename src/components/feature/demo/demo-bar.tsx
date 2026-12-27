import { entrarDemo } from "@/server/actions/demo";
import { DEMO_ACCOUNTS, isDemo } from "@/lib/demo";

/** Franja de la demo: avisa que es de mentira y deja cambiar de rol con un toque. */
export function DemoBar({ role }: { role?: string }) {
  if (!isDemo()) return null;
  return (
    <section aria-label="Demo" className="print:hidden bg-crema text-ink-900" data-testid="demo-bar">
      <form
        action={entrarDemo}
        className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-x-4 px-4 py-1 sm:px-6"
      >
        <p className="py-1 text-sm">
          <strong>Demo:</strong> la gente, los precios y las reseñas son inventados.
        </p>
        <div className="flex items-center gap-1 text-sm">
          <span className="mr-1 text-ink-600">Ver como</span>
          {Object.entries(DEMO_ACCOUNTS).map(([key, account]) => (
            <button
              key={key}
              name="cuenta"
              value={key}
              aria-pressed={account.role === role}
              className="min-h-11 rounded-md px-2 font-semibold underline underline-offset-4 hover:bg-white aria-pressed:text-brand-700 aria-pressed:no-underline"
            >
              {account.label}
            </button>
          ))}
        </div>
      </form>
    </section>
  );
}
