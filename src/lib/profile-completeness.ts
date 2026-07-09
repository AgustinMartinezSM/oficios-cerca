// Completitud del perfil profesional (puro): alimenta la barra del dashboard,
// el paso inicial del onboarding (derivado de los datos, sin puntero persistido)
// y la validación de "publicar".

export interface ProfileCompletenessInput {
  businessName: string;
  categoriesCount: number;
  baseCityId: string | null;
  serviceAreasCount: number;
  bio: string | null;
  yearsExperience: number;
  availability: unknown | null;
  phone: string | null;
}

export interface CompletenessResult {
  pct: number;
  missing: string[]; // en lenguaje humano, para mostrar directo
  /** 1=oficio, 2=zonas, 3=presentación, 4=revisión (primer paso con faltantes) */
  firstIncompleteStep: 1 | 2 | 3 | 4;
  readyToPublish: boolean;
}

const MIN_BIO = 50;

export function profileCompleteness(p: ProfileCompletenessInput): CompletenessResult {
  const checks: Array<{ ok: boolean; label: string; step: 1 | 2 | 3; required: boolean }> = [
    { ok: p.businessName.trim().length >= 2, label: "Nombre de tu negocio", step: 1, required: true },
    { ok: p.categoriesCount >= 1, label: "Al menos un oficio", step: 1, required: true },
    { ok: p.yearsExperience > 0, label: "Años de experiencia", step: 1, required: false },
    { ok: p.baseCityId !== null, label: "Tu ciudad principal", step: 2, required: true },
    { ok: p.serviceAreasCount >= 1, label: "Zonas donde trabajás", step: 2, required: true },
    { ok: p.availability !== null, label: "Tu disponibilidad", step: 2, required: false },
    { ok: (p.bio?.trim().length ?? 0) >= MIN_BIO, label: "Tu presentación (mínimo 50 caracteres)", step: 3, required: true },
    { ok: !!p.phone?.trim(), label: "Un teléfono de contacto", step: 3, required: false },
  ];

  const done = checks.filter((c) => c.ok).length;
  const pct = Math.round((done / checks.length) * 100);
  const missing = checks.filter((c) => !c.ok).map((c) => c.label);
  const firstIncomplete = checks.find((c) => !c.ok && c.required);
  const readyToPublish = checks.every((c) => c.ok || !c.required);

  return {
    pct,
    missing,
    firstIncompleteStep: firstIncomplete ? firstIncomplete.step : 4,
    readyToPublish,
  };
}
