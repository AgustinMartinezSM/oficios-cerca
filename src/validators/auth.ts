// Schemas de autenticación. TODOS strict: campos extra = rechazo (anti mass-assignment).
import { z } from "zod";

// Política de contraseñas (SPEC §2.9): 8-72 chars (límite de bytes de bcrypt), 1 letra y 1 número.
export const passwordSchema = z
  .string()
  .min(8, "La contraseña necesita al menos 8 caracteres.")
  .max(72, "La contraseña puede tener hasta 72 caracteres.")
  .regex(/[a-zA-Z]/, "Agregale al menos una letra.")
  .regex(/[0-9]/, "Agregale al menos un número.");

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .email("Ingresá un email válido.")
  .max(254);

// El rol ADMIN JAMÁS es registrable (amenaza A2): no existe como valor posible del schema.
export const registerSchema = z
  .strictObject({
    name: z.string().trim().min(2, "Contanos tu nombre.").max(80),
    email: emailSchema,
    password: passwordSchema,
    role: z.enum(["CLIENTE", "PROFESIONAL"], { error: "Elegí cómo querés usar OficiosCerca." }),
  })
  .refine((data) => data.password.toLowerCase() !== data.email.toLowerCase(), {
    message: "La contraseña no puede ser igual a tu email.",
    path: ["password"],
  });

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.strictObject({
  email: emailSchema,
  password: z.string().min(1, "Ingresá tu contraseña.").max(72),
  callbackUrl: z.string().optional(),
});

export type LoginInput = z.infer<typeof loginSchema>;
