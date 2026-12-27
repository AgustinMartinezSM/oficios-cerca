import { ClipboardList, Hammer, House, Paintbrush } from "lucide-react";
import { entrarDemo } from "@/server/actions/demo";

const DOORS = [
  {
    value: "cliente",
    icon: House,
    title: "Como cliente",
    detail: "Pedí precio, compará presupuestos y dejá una reseña.",
  },
  {
    value: "profesional",
    icon: Hammer,
    title: "Como profesional",
    detail: "Respondé pedidos y pasá tu precio.",
  },
  {
    value: "dueno",
    icon: ClipboardList,
    title: "Como dueño",
    detail: "Verificá profesionales y atendé reportes.",
  },
  {
    value: "nuevo",
    icon: Paintbrush,
    title: "Como profesional nuevo",
    detail: "Armá un perfil de cero y colgá tu cartel.",
  },
];

/** El ingreso de la demo: cuatro puertas, sin contraseñas ni datos personales. */
export function DemoEntry({
  callbackUrl,
  surname,
  wait,
}: {
  callbackUrl: string;
  surname?: string;
  wait?: boolean;
}) {
  // Quien ya escribió su apellido en la portada viene a armar su cartel
  const doors = surname === undefined ? DOORS : [DOORS[3]!, ...DOORS.slice(0, 3)];
  return (
    <div className="rounded-md bg-cal p-6 shadow-raised sm:p-8">
      <h1 className="font-display text-2xl text-ink-900">Entrá a la demo</h1>
      <p className="mt-1 text-ink-600">
        Sin cuenta ni contraseña. Otras visitas pueden ver lo que escribas hasta que la demo se renueve, así
        que no pongas datos reales.
      </p>
      {wait && (
        <p role="alert" className="mt-4 rounded-md bg-warning-soft p-3 text-ink-900">
          Entraste muchas veces seguidas. Esperá unos minutos y probá de nuevo.
        </p>
      )}
      <form action={entrarDemo} className="mt-5 space-y-3">
        <input type="hidden" name="callbackUrl" value={callbackUrl} />
        {surname && <input type="hidden" name="apellido" value={surname} />}
        {doors.map((door) => (
          <button
            key={door.value}
            name="cuenta"
            value={door.value}
            data-testid={`demo-${door.value}`}
            className="flex w-full items-center gap-3.5 rounded-lg border border-ink-300 bg-white p-3.5 text-left transition-colors hover:border-brand-600 hover:bg-brand-50"
          >
            <door.icon aria-hidden className="size-6 shrink-0 text-brand-600" />
            <span>
              <span className="block font-semibold text-ink-900">{door.title}</span>
              <span className="block text-sm text-ink-600">{door.detail}</span>
            </span>
          </button>
        ))}
      </form>
    </div>
  );
}
