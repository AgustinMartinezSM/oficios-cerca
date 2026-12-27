// Schemas del onboarding/edición de perfil profesional. Todos strict.
// Campos que el pro NO controla (verificationStatus, ratingAvg, isFeatured,
// onboardingCompleted, userId) NO existen en ningún schema (anti mass-assignment).
import { z } from "zod";
import { SIGN_PHRASE_MAX } from "@/lib/cartel";

export const DAYS = ["lun", "mar", "mie", "jue", "vie", "sab", "dom"] as const;
export const WINDOWS = ["MANANA", "TARDE", "NOCHE"] as const;

export const pasoOficioSchema = z.strictObject({
  businessName: z.string().trim().min(2, "Contanos el nombre de tu negocio.").max(80),
  categorySlugs: z
    .array(z.string().min(1))
    .min(1, "Elegí al menos un oficio.")
    .max(3, "Podés elegir hasta 3 oficios."),
  yearsExperience: z.coerce
    .number()
    .int()
    .min(0, "Ingresá tus años de experiencia.")
    .max(60, "¿Seguro? El máximo es 60 años."),
});

export const pasoZonasSchema = z.strictObject({
  baseCitySlug: z.string("Elegí tu ciudad principal.").min(1, "Elegí tu ciudad principal."),
  // Adicionales: la ciudad principal siempre se guarda como zona de trabajo
  citySlugs: z.array(z.string().min(1)),
  acceptsUrgent: z.boolean(),
  availabilityDays: z.array(z.enum(DAYS)).min(1, "Elegí al menos un día."),
  availabilityWindows: z.array(z.enum(WINDOWS)).min(1, "Elegí al menos una franja horaria."),
}).refine((d) => d.citySlugs.filter((slug) => slug !== d.baseCitySlug).length <= 5, {
  message: "Podés sumar hasta 5 ciudades además de la principal.",
  path: ["citySlugs"],
});

export const pasoPresentacionSchema = z.strictObject({
  bio: z
    .string()
    .trim()
    .min(50, "Contanos un poco más: mínimo 50 caracteres.")
    .max(600, "Máximo 600 caracteres."),
  signPhrase: z
    .string()
    .trim()
    .max(SIGN_PHRASE_MAX, `Máximo ${SIGN_PHRASE_MAX} caracteres: tiene que entrar en el cartel.`)
    .transform((v) => (v === "" ? null : v)),
  phone: z
    .string()
    .trim()
    .regex(/^[+\d][\d\s\-()]{6,20}$/, "Ingresá un teléfono válido, solo números.")
    .or(z.literal(""))
    .transform((v) => (v === "" ? null : v)),
  phoneVisible: z.boolean(),
});

export type PasoOficioInput = z.infer<typeof pasoOficioSchema>;
export type PasoZonasInput = z.infer<typeof pasoZonasSchema>;
export type PasoPresentacionInput = z.infer<typeof pasoPresentacionSchema>;
