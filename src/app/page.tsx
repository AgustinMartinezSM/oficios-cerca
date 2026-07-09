// Página provisional del Hito 1. La landing comercial completa llega en el Hito 3.
export default function Home() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-2xl flex-col items-center justify-center gap-4 px-4 text-center">
      <p className="text-2xl font-extrabold tracking-tight">
        <span className="text-ink-900">Oficios</span>
        <span className="text-brand-600">Cerca</span>
      </p>
      <h1 className="text-3xl font-extrabold leading-tight text-ink-900">
        Encontrá un profesional de confianza cerca tuyo
      </h1>
      <p className="text-ink-600">
        Electricistas, plomeros, gasistas y más. Pedí presupuesto gratis y sin compromiso.
      </p>
      <p className="rounded-lg bg-brand-50 px-4 py-2 text-sm text-brand-800">
        Estamos preparando todo. Muy pronto vas a poder buscar profesionales en tu ciudad.
      </p>
    </main>
  );
}
