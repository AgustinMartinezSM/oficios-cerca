// La demo en línea: se entra con un toque y los datos se renuevan solos.

export const isDemo = () => process.env.DEMO_MODE === "1";

/** Las cuentas de ejemplo de la demo. `nuevo` crea un profesional que todavía no armó su perfil. */
export const DEMO_ACCOUNTS = {
  cliente: { role: "CLIENTE", label: "Cliente", email: "cliente@oficios.local" },
  profesional: { role: "PROFESIONAL", label: "Profesional", email: "profesional@oficios.local" },
  dueno: { role: "ADMIN", label: "Dueño", email: "admin@oficios.local" },
} as const;

export type DemoAccount = keyof typeof DEMO_ACCOUNTS;

export const isDemoAccount = (value: unknown): value is DemoAccount =>
  typeof value === "string" && Object.hasOwn(DEMO_ACCOUNTS, value);

/** ¿La página a la que quería ir es del panel de este rol? Si es de otro, se va al inicio del suyo. */
export function demoDestination(role: string, callbackUrl: string, home: string): string {
  const owner = [
    ["/cliente", "CLIENTE"],
    ["/pro", "PROFESIONAL"],
    ["/admin", "ADMIN"],
  ].find(([path]) => callbackUrl === path || callbackUrl.startsWith(`${path}/`))?.[1];
  return callbackUrl && (!owner || owner === role) ? callbackUrl : home;
}
